package com.cddgacha.icespear;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import android.util.Log;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Native Android APK auto-updater powered by a public Google Drive folder.
 * Lists APKs via Drive embeddedfolderview, inspects version/Last-Modified/size via Range probe,
 * streams downloads directly to storage with live progress events, validates the APK package,
 * and launches Android's package installer via FileProvider.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final String TAG = "AppUpdaterPlugin";
    private static final String PREFS_NAME = "cdd_app_updater_prefs";
    private static final String KEY_LAST_INSTALLED_TOKEN = "last_installed_token";
    private static final String KEY_LAST_INSTALLED_APK_SIZE = "last_installed_apk_size";
    private static final String KEY_PENDING_APK_PATH = "pending_apk_path";
    private static final String KEY_PENDING_TOKEN = "pending_token";

    private static final Pattern ENTRY_PATTERN = Pattern.compile(
        "id=\"entry-([^\"]+)\"[\\s\\S]{0,900}?flip-entry-title\">([^<]+)<",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern VERSION_PATTERN = Pattern.compile("v?(\\d+(?:\\.\\d+){1,4})", Pattern.CASE_INSENSITIVE);
    private static final Pattern CONTENT_RANGE_TOTAL_PATTERN = Pattern.compile("/(\\d+)$");

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean downloadCancelled = new AtomicBoolean(false);
    private final AtomicBoolean downloadInProgress = new AtomicBoolean(false);

    private static class DriveApkCandidate {
        String fileId;
        String fileName;
        String parsedVersion;
        long fileSize;
        long lastModifiedMs;
        String downloadUrl;
    }

    @Override
    public void load() {
        super.load();
        // Clean stale downloaded update APKs if the running APK itself was updated
        executor.execute(this::cleanupIfUpdated);
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    private long getInstalledApkSize() {
        try {
            String sourceDir = getContext().getApplicationInfo().sourceDir;
            if (sourceDir != null) {
                File f = new File(sourceDir);
                if (f.exists()) return f.length();
            }
        } catch (Exception ignored) {
            // Ignored
        }
        return -1L;
    }

    private String getInstalledVersionName() {
        try {
            PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            return pi.versionName != null ? pi.versionName : "0.0.0";
        } catch (Exception e) {
            return "0.0.0";
        }
    }

    private void cleanupIfUpdated() {
        try {
            SharedPreferences p = prefs();
            long currentSize = getInstalledApkSize();
            long prevSize = p.getLong(KEY_LAST_INSTALLED_APK_SIZE, -1L);
            String pendingPath = p.getString(KEY_PENDING_APK_PATH, null);
            if (prevSize > 0 && currentSize > 0 && currentSize != prevSize && pendingPath != null) {
                File f = new File(pendingPath);
                if (f.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    f.delete();
                }
                String pendingToken = p.getString(KEY_PENDING_TOKEN, null);
                SharedPreferences.Editor ed = p.edit().remove(KEY_PENDING_APK_PATH).remove(KEY_PENDING_TOKEN);
                if (pendingToken != null && !pendingToken.isEmpty()) {
                    ed.putString(KEY_LAST_INSTALLED_TOKEN, pendingToken);
                }
                ed.apply();
            }
            if (currentSize > 0 && currentSize != prevSize) {
                p.edit().putLong(KEY_LAST_INSTALLED_APK_SIZE, currentSize).apply();
            }
        } catch (Exception ignored) {
            // Ignored
        }
    }

    private File getUpdatesDir() {
        File ext = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        File base = ext != null ? ext : getContext().getCacheDir();
        File dir = new File(base, "updates");
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return dir;
    }

    private String buildDriveDownloadUrl(String fileId) {
        return "https://drive.usercontent.google.com/download?id=" + Uri.encode(fileId) + "&export=download&confirm=t";
    }

    private String fetchFolderHtml(String folderId) throws Exception {
        String urlStr = "https://drive.google.com/embeddedfolderview?id=" + Uri.encode(folderId) + "#list";
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(12000);
        conn.setReadTimeout(15000);
        conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) CDD-Gacha-Updater");
        try {
            int code = conn.getResponseCode();
            if (code != HttpURLConnection.HTTP_OK) {
                throw new Exception("Google Drive respondió HTTP " + code);
            }
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line).append('\n');
                }
            }
            return sb.toString();
        } finally {
            conn.disconnect();
        }
    }

    private boolean probeDriveApk(DriveApkCandidate cand) {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(cand.downloadUrl).openConnection();
            conn.setInstanceFollowRedirects(true);
            conn.setConnectTimeout(12000);
            conn.setReadTimeout(15000);
            conn.setRequestProperty("Range", "bytes=0-3");
            conn.setRequestProperty("User-Agent", "CDD-Gacha-2-Updater");

            int code = conn.getResponseCode();
            if (code != HttpURLConnection.HTTP_PARTIAL && code != HttpURLConnection.HTTP_OK) {
                return false;
            }

            byte[] magic = new byte[4];
            int totalRead = 0;
            try (InputStream is = conn.getInputStream()) {
                while (totalRead < 4) {
                    int r = is.read(magic, totalRead, 4 - totalRead);
                    if (r <= 0) break;
                    totalRead += r;
                }
            }
            // Verify ZIP/APK signature: PK\x03\x04
            if (totalRead < 4 || magic[0] != 0x50 || magic[1] != 0x4B || magic[2] != 0x03 || magic[3] != 0x04) {
                return false;
            }

            String contentRange = conn.getHeaderField("Content-Range");
            long totalSize = -1L;
            if (contentRange != null) {
                Matcher m = CONTENT_RANGE_TOTAL_PATTERN.matcher(contentRange.trim());
                if (m.find()) {
                    totalSize = Long.parseLong(m.group(1));
                }
            }
            if (totalSize <= 0) {
                long cl = conn.getContentLengthLong();
                if (cl > 4) totalSize = cl;
            }
            cand.fileSize = totalSize;

            long lm = conn.getLastModified();
            if (lm <= 0) {
                String lmHeader = conn.getHeaderField("Last-Modified");
                lm = parseHttpDate(lmHeader);
            }
            cand.lastModifiedMs = lm;
            return true;
        } catch (Exception e) {
            Log.w(TAG, "Probe failed for " + cand.fileName + ": " + e.getMessage());
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private long parseHttpDate(String header) {
        if (header == null || header.trim().isEmpty()) return 0L;
        try {
            SimpleDateFormat sdf = new SimpleDateFormat("EEE, dd MMM yyyy HH:mm:ss zzz", Locale.US);
            sdf.setTimeZone(TimeZone.getTimeZone("GMT"));
            Date d = sdf.parse(header.trim());
            return d != null ? d.getTime() : 0L;
        } catch (ParseException e) {
            return 0L;
        }
    }

    private String extractVersion(String fileName) {
        if (fileName == null) return "";
        Matcher m = VERSION_PATTERN.matcher(fileName);
        String best = "";
        while (m.find()) {
            String candidate = m.group(1);
            if (candidate != null && candidate.length() > best.length()) {
                best = candidate;
            }
        }
        return best;
    }

    private int compareVersions(String a, String b) {
        if (a == null) a = "";
        if (b == null) b = "";
        if (a.isEmpty() && b.isEmpty()) return 0;
        if (a.isEmpty()) return -1;
        if (b.isEmpty()) return 1;
        String[] pa = a.split("\\.");
        String[] pb = b.split("\\.");
        int len = Math.max(pa.length, pb.length);
        for (int i = 0; i < len; i++) {
            int va = i < pa.length ? safeParseInt(pa[i]) : 0;
            int vb = i < pb.length ? safeParseInt(pb[i]) : 0;
            if (va != vb) return Integer.compare(va, vb);
        }
        return 0;
    }

    private int safeParseInt(String s) {
        try {
            return Integer.parseInt(s.replaceAll("[^0-9]", ""));
        } catch (Exception e) {
            return 0;
        }
    }

    @PluginMethod
    public void checkForUpdate(PluginCall call) {
        String folderId = call.getString("folderId", BuildConfig.DRIVE_UPDATE_FOLDER_ID);
        if (folderId == null || folderId.trim().isEmpty()) {
            folderId = BuildConfig.DRIVE_UPDATE_FOLDER_ID;
        }
        final String targetFolderId = folderId.trim();

        executor.execute(() -> {
            try {
                String[] rawFolders = targetFolderId.split(",");
                List<DriveApkCandidate> candidates = new ArrayList<>();
                Set<String> seenFileIds = new HashSet<>();
                Exception lastFolderError = null;
                int foldersSucceeded = 0;

                for (String rawFolder : rawFolders) {
                    String fid = rawFolder != null ? rawFolder.trim() : "";
                    if (fid.isEmpty()) continue;
                    try {
                        String html = fetchFolderHtml(fid);
                        foldersSucceeded++;
                        Matcher matcher = ENTRY_PATTERN.matcher(html);

                        while (matcher.find()) {
                            String fileId = matcher.group(1);
                            String fileName = matcher.group(2);
                            if (fileId == null || fileName == null) continue;
                            String trimmedId = fileId.trim();
                            String trimmedName = fileName.trim();
                            if (trimmedId.isEmpty() || seenFileIds.contains(trimmedId)) continue;
                            if (!trimmedName.toLowerCase(Locale.ROOT).endsWith(".apk")) continue;
                            seenFileIds.add(trimmedId);

                            DriveApkCandidate cand = new DriveApkCandidate();
                            cand.fileId = trimmedId;
                            cand.fileName = trimmedName;
                            cand.parsedVersion = extractVersion(trimmedName);
                            cand.downloadUrl = buildDriveDownloadUrl(cand.fileId);
                            if (probeDriveApk(cand)) {
                                candidates.add(cand);
                            }
                        }
                    } catch (Exception folderErr) {
                        lastFolderError = folderErr;
                        Log.w(TAG, "Failed reading Drive folder " + fid + ": " + folderErr.getMessage());
                    }
                }

                if (foldersSucceeded == 0 && lastFolderError != null) {
                    throw lastFolderError;
                }

                String installedVersion = getInstalledVersionName();
                long installedApkSize = getInstalledApkSize();
                long buildTimeMs = BuildConfig.APK_BUILD_TIME_MS;

                if (candidates.isEmpty()) {
                    JSObject res = new JSObject();
                    res.put("updateAvailable", false);
                    res.put("foundApk", false);
                    res.put("installedVersion", installedVersion);
                    res.put("message", "No se encontró ningún APK en la carpeta de Google Drive.");
                    call.resolve(res);
                    return;
                }

                // Pick highest semantic version, breaking ties by newest Last-Modified
                DriveApkCandidate best = candidates.get(0);
                for (int i = 1; i < candidates.size(); i++) {
                    DriveApkCandidate c = candidates.get(i);
                    int cmp = compareVersions(c.parsedVersion, best.parsedVersion);
                    if (cmp > 0 || (cmp == 0 && c.lastModifiedMs > best.lastModifiedMs)) {
                        best = c;
                    }
                }

                String remoteToken = best.fileId + ":" + best.fileSize + ":" + best.lastModifiedMs;
                String lastInstalledToken = prefs().getString(KEY_LAST_INSTALLED_TOKEN, "");

                boolean updateAvailable = false;
                String reason;
                int verCmp = compareVersions(best.parsedVersion, installedVersion);

                if (best.fileSize > 0 && best.fileSize == installedApkSize) {
                    updateAvailable = false;
                    reason = "Ya tienes instalada la última versión.";
                } else if (remoteToken.equals(lastInstalledToken)) {
                    updateAvailable = false;
                    reason = "Esta actualización ya se instaló.";
                } else if (!best.parsedVersion.isEmpty() && verCmp > 0) {
                    updateAvailable = true;
                    reason = "Nueva versión disponible (" + best.parsedVersion + ").";
                } else if (!best.parsedVersion.isEmpty() && verCmp < 0) {
                    updateAvailable = false;
                    reason = "Tu versión instalada (" + installedVersion + ") es más reciente que la de Drive.";
                } else if (best.lastModifiedMs > buildTimeMs + 60_000L) {
                    updateAvailable = true;
                    reason = "Hay una compilación más reciente disponible en Google Drive.";
                } else {
                    updateAvailable = false;
                    reason = "Ya tienes la versión más reciente instalada.";
                }

                // Check if this exact APK was already downloaded and is waiting for install
                String pendingPath = prefs().getString(KEY_PENDING_APK_PATH, null);
                String pendingToken = prefs().getString(KEY_PENDING_TOKEN, null);
                boolean alreadyDownloaded =
                    pendingPath != null &&
                    remoteToken.equals(pendingToken) &&
                    new File(pendingPath).exists() &&
                    (best.fileSize <= 0 || new File(pendingPath).length() == best.fileSize);

                JSObject res = new JSObject();
                res.put("updateAvailable", updateAvailable);
                res.put("foundApk", true);
                res.put("installedVersion", installedVersion);
                res.put("installedApkSize", installedApkSize);
                res.put("fileId", best.fileId);
                res.put("fileName", best.fileName);
                res.put("remoteVersion", best.parsedVersion.isEmpty() ? installedVersion : best.parsedVersion);
                res.put("fileSize", best.fileSize);
                res.put("lastModifiedMs", best.lastModifiedMs);
                res.put("downloadUrl", best.downloadUrl);
                res.put("remoteToken", remoteToken);
                res.put("alreadyDownloaded", alreadyDownloaded);
                res.put("message", reason);
                call.resolve(res);
            } catch (Exception e) {
                Log.w(TAG, "checkForUpdate failed: " + e.getMessage());
                call.reject("No se pudo comprobar actualizaciones: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        downloadCancelled.set(true);
        JSObject res = new JSObject();
        res.put("cancelled", true);
        call.resolve(res);
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String fileId = call.getString("fileId", "");
        String downloadUrl = call.getString("downloadUrl", "");
        String remoteToken = call.getString("remoteToken", "");
        long expectedSize = call.getDouble("fileSize", -1.0).longValue();

        if ((downloadUrl == null || downloadUrl.isEmpty()) && fileId != null && !fileId.isEmpty()) {
            downloadUrl = buildDriveDownloadUrl(fileId);
        }
        if (downloadUrl == null || downloadUrl.isEmpty()) {
            call.reject("Falta la URL de descarga del APK.");
            return;
        }
        if (!downloadInProgress.compareAndSet(false, true)) {
            call.reject("Ya hay una descarga de actualización en curso.");
            return;
        }

        downloadCancelled.set(false);
        final String finalUrl = downloadUrl;
        final String finalToken = remoteToken != null ? remoteToken : "";

        executor.execute(() -> {
            File targetFile = new File(getUpdatesDir(), "cdd-gacha-update.apk");
            File tempFile = new File(getUpdatesDir(), "cdd-gacha-update.apk.part");
            try {
                // Reuse already downloaded valid APK if token and size match
                String pendingPath = prefs().getString(KEY_PENDING_APK_PATH, null);
                String pendingToken = prefs().getString(KEY_PENDING_TOKEN, null);
                boolean reuse =
                    !finalToken.isEmpty() &&
                    finalToken.equals(pendingToken) &&
                    pendingPath != null &&
                    new File(pendingPath).exists() &&
                    (expectedSize <= 0 || new File(pendingPath).length() == expectedSize);

                if (reuse) {
                    targetFile = new File(pendingPath);
                } else {
                    if (tempFile.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        tempFile.delete();
                    }
                    HttpURLConnection conn = (HttpURLConnection) new URL(finalUrl).openConnection();
                    conn.setInstanceFollowRedirects(true);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "CDD-Gacha-2-Updater");

                    try {
                        int code = conn.getResponseCode();
                        if (code != HttpURLConnection.HTTP_OK) {
                            throw new Exception("Error descargando APK (HTTP " + code + ")");
                        }
                        long totalBytes = conn.getContentLengthLong();
                        if (totalBytes <= 0 && expectedSize > 0) {
                            totalBytes = expectedSize;
                        }

                        long downloaded = 0L;
                        long lastNotifyTime = 0L;
                        byte[] buf = new byte[65536];

                        try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(tempFile)) {
                            int read;
                            while ((read = in.read(buf)) != -1) {
                                if (downloadCancelled.get()) {
                                    throw new InterruptedException("Descarga cancelada por el usuario.");
                                }
                                out.write(buf, 0, read);
                                downloaded += read;

                                long now = System.currentTimeMillis();
                                if (now - lastNotifyTime >= 250 || (totalBytes > 0 && downloaded >= totalBytes)) {
                                    lastNotifyTime = now;
                                    JSObject progress = new JSObject();
                                    progress.put("downloadedBytes", downloaded);
                                    progress.put("totalBytes", totalBytes);
                                    int pct = totalBytes > 0 ? (int) Math.min(100, Math.round((downloaded * 100.0) / totalBytes)) : -1;
                                    progress.put("percent", pct);
                                    notifyListeners("downloadProgress", progress);
                                }
                            }
                            out.flush();
                        }
                    } finally {
                        conn.disconnect();
                    }

                    // Verify downloaded binary starts with PK\x03\x04
                    byte[] magic = new byte[4];
                    try (FileInputStream fis = new FileInputStream(tempFile)) {
                        if (fis.read(magic) < 4 || magic[0] != 0x50 || magic[1] != 0x4B || magic[2] != 0x03 || magic[3] != 0x04) {
                            throw new Exception("El archivo descargado no es un APK válido.");
                        }
                    }

                    // Validate packageName matches our app
                    PackageInfo archiveInfo = getContext()
                        .getPackageManager()
                        .getPackageArchiveInfo(tempFile.getAbsolutePath(), 0);
                    if (archiveInfo == null || !getContext().getPackageName().equals(archiveInfo.packageName)) {
                        throw new Exception("El APK descargado no corresponde a CDD Gacha 2 (" + getContext().getPackageName() + ").");
                    }

                    if (targetFile.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        targetFile.delete();
                    }
                    if (!tempFile.renameTo(targetFile)) {
                        throw new Exception("No se pudo preparar el archivo APK para instalación.");
                    }

                    prefs()
                        .edit()
                        .putString(KEY_PENDING_APK_PATH, targetFile.getAbsolutePath())
                        .putString(KEY_PENDING_TOKEN, finalToken)
                        .apply();
                }

                // Check Android 8+ "Install unknown apps" permission
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
                    Intent permIntent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getContext().getPackageName())
                    );
                    permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(permIntent);

                    JSObject res = new JSObject();
                    res.put("installedLaunched", false);
                    res.put("needsInstallPermission", true);
                    res.put("apkReady", true);
                    res.put("message", "Activa 'Permitir desde esta fuente' y vuelve a pulsar Instalar.");
                    call.resolve(res);
                    return;
                }

                launchApkInstaller(targetFile, finalToken);

                JSObject res = new JSObject();
                res.put("installedLaunched", true);
                res.put("needsInstallPermission", false);
                res.put("apkReady", true);
                res.put("message", "Abriendo el instalador de Android…");
                call.resolve(res);
            } catch (InterruptedException cancelled) {
                if (tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }
                JSObject res = new JSObject();
                res.put("cancelled", true);
                res.put("message", "Descarga cancelada.");
                call.resolve(res);
            } catch (Exception e) {
                if (tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }
                Log.e(TAG, "downloadAndInstall failed: " + e.getMessage(), e);
                call.reject(e.getMessage() != null ? e.getMessage() : "Error al descargar la actualización.");
            } finally {
                downloadInProgress.set(false);
            }
        });
    }

    private void launchApkInstaller(File apkFile, String token) {
        // Store pending token only; KEY_LAST_INSTALLED_TOKEN is committed by cleanupIfUpdated()
        // ONLY after Android actually installs the new APK (never if install fails or is cancelled).
        if (token != null && !token.isEmpty()) {
            prefs().edit().putString(KEY_PENDING_TOKEN, token).apply();
        }
        Uri apkUri = FileProvider.getUriForFile(
            getContext(),
            getContext().getPackageName() + ".fileprovider",
            apkFile
        );
        Intent installIntent = new Intent(Intent.ACTION_VIEW);
        installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
        installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        getContext().startActivity(installIntent);
    }
}
