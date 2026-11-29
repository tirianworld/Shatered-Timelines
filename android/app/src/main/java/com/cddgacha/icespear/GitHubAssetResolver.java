package com.cddgacha.icespear;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.Uri;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Intercepts missing local game assets (/assets/*, /src/assets/*, /items/*) on https://localhost
 * and transparently fetches them from https://github.com/tirianworld/Shatered-Timelines (branch main,
 * with fallback to main-nuevo) while keeping a persistent on-disk cache.
 *
 * Serving through shouldInterceptRequest keeps all images same-origin (https://localhost),
 * preventing HTML5 <canvas> CORS taint errors.
 */
public class GitHubAssetResolver {

    private static final String TAG = "GitHubAssetResolver";
    private static final String GITHUB_RAW_MAIN = "https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main/";
    private static final String GITHUB_RAW_MAIN_NUEVO = "https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main-nuevo/";
    private static final long NEGATIVE_CACHE_TTL_MS = 5 * 60 * 1000L;
    private static final int CONNECT_TIMEOUT_MS = 10000;
    private static final int READ_TIMEOUT_MS = 20000;

    private final Context appContext;
    private final AssetManager assetManager;
    private final File cacheDir;
    private final ConcurrentHashMap<String, Long> notFoundCache = new ConcurrentHashMap<>();

    public GitHubAssetResolver(Context context) {
        this.appContext = context.getApplicationContext();
        this.assetManager = this.appContext.getAssets();
        this.cacheDir = new File(this.appContext.getCacheDir(), "shatered_timelines_assets");
        if (!this.cacheDir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            this.cacheDir.mkdirs();
        }
    }

    public boolean isLocalAssetPath(Uri uri) {
        if (uri == null) return false;
        String host = uri.getHost();
        if (host == null || !host.equalsIgnoreCase("localhost")) return false;
        String path = uri.getPath();
        if (path == null || path.isEmpty() || path.equals("/")) return false;
        if (path.startsWith("/api/")) return false;

        if (path.startsWith("/assets/") || path.startsWith("/src/assets/") || path.startsWith("/items/")) {
            return true;
        }
        String lower = path.toLowerCase(Locale.ROOT);
        return (
            lower.endsWith(".webp") ||
            lower.endsWith(".png") ||
            lower.endsWith(".jpg") ||
            lower.endsWith(".jpeg") ||
            lower.endsWith(".gif") ||
            lower.endsWith(".svg") ||
            lower.endsWith(".avif") ||
            lower.endsWith(".webm") ||
            lower.endsWith(".mp4") ||
            lower.endsWith(".mp3") ||
            lower.endsWith(".wav") ||
            lower.endsWith(".ogg")
        );
    }

    /**
     * Returns null when the bundled APK asset should be served by Capacitor's default WebViewLocalServer,
     * or returns a WebResourceResponse served from local fallback / disk cache / GitHub.
     */
    public WebResourceResponse resolveIfMissingLocally(WebResourceRequest request) {
        if (request == null || !"GET".equalsIgnoreCase(request.getMethod())) {
            return null;
        }
        Uri uri = request.getUrl();
        if (!isLocalAssetPath(uri)) {
            return null;
        }

        String decodedPath = Uri.decode(uri.getPath());
        if (decodedPath == null || decodedPath.isEmpty()) return null;
        if (!decodedPath.startsWith("/")) decodedPath = "/" + decodedPath;

        // 1. If exact file exists inside APK assets/public/, let Capacitor serve it normally.
        if (apkAssetExists("public" + decodedPath)) {
            return null;
        }

        // 2. Local case & extension fallback inside APK (e.g. Raxxar.webp -> raxxar.webp, .png -> .webp)
        String lowerNamePath = lowercaseFilename(decodedPath);
        if (!lowerNamePath.equals(decodedPath) && apkAssetExists("public" + lowerNamePath)) {
            try {
                InputStream is = assetManager.open("public" + lowerNamePath);
                return buildOkResponse(guessMimeType(lowerNamePath), is);
            } catch (IOException ignored) {
                // Fall through
            }
        }
        String lower = decodedPath.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            String webpPath = decodedPath.substring(0, decodedPath.lastIndexOf('.')) + ".webp";
            if (apkAssetExists("public" + webpPath)) {
                try {
                    InputStream is = assetManager.open("public" + webpPath);
                    return buildOkResponse("image/webp", is);
                } catch (IOException ignored) {
                    // Fall through
                }
            }
            String lowerWebpPath = lowercaseFilename(webpPath);
            if (!lowerWebpPath.equals(webpPath) && apkAssetExists("public" + lowerWebpPath)) {
                try {
                    InputStream is = assetManager.open("public" + lowerWebpPath);
                    return buildOkResponse("image/webp", is);
                } catch (IOException ignored) {
                    // Fall through to remote
                }
            }
        }

        // 3. Check persistent on-disk cache
        File cached = getCacheFile(decodedPath);
        if (cached.exists() && cached.length() > 0) {
            return buildFileResponse(cached, decodedPath, request);
        }

        // 4. Short-circuit recently confirmed 404s
        Long failedAt = notFoundCache.get(decodedPath);
        if (failedAt != null && (System.currentTimeMillis() - failedAt) < NEGATIVE_CACHE_TTL_MS) {
            return null;
        }

        // 5. Fetch from GitHub (tirianworld/Shatered-Timelines)
        List<String> candidateUrls = buildGitHubCandidateUrls(decodedPath);
        for (String candidateUrl : candidateUrls) {
            File downloaded = downloadToCache(candidateUrl, cached);
            if (downloaded != null && downloaded.exists() && downloaded.length() > 0) {
                notFoundCache.remove(decodedPath);
                return buildFileResponse(downloaded, candidateUrl, request);
            }
        }

        notFoundCache.put(decodedPath, System.currentTimeMillis());
        return null;
    }

    private boolean apkAssetExists(String assetPath) {
        try (InputStream ignored = assetManager.open(assetPath)) {
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private List<String> buildGitHubCandidateUrls(String decodedPath) {
        List<String> urls = new ArrayList<>();
        String trimmed = decodedPath.startsWith("/") ? decodedPath.substring(1) : decodedPath;

        List<String> repoPaths = new ArrayList<>();
        if (trimmed.startsWith("src/assets/")) {
            repoPaths.add(trimmed);
        } else if (trimmed.startsWith("items/")) {
            repoPaths.add("public/" + trimmed);
            repoPaths.add("public/assets/" + trimmed);
        } else {
            repoPaths.add("public/" + trimmed);
        }

        // Primary: exact path on branch main
        for (String rp : repoPaths) {
            urls.add(GITHUB_RAW_MAIN + encodeRepoPath(rp));
        }

        // Fallback 1: lowercase filename on branch main (e.g. Raxxar.webp -> raxxar.webp)
        for (String rp : repoPaths) {
            String lowerFilename = lowercaseFilename(rp);
            if (!lowerFilename.equals(rp)) {
                urls.add(GITHUB_RAW_MAIN + encodeRepoPath(lowerFilename));
            }
        }

        // Fallback 2: .png <-> .webp swaps on main and main-nuevo
        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            for (String rp : repoPaths) {
                String asWebp = rp.substring(0, rp.lastIndexOf('.')) + ".webp";
                urls.add(GITHUB_RAW_MAIN + encodeRepoPath(asWebp));
            }
        } else if (lower.endsWith(".webp")) {
            for (String rp : repoPaths) {
                String asPng = rp.substring(0, rp.lastIndexOf('.')) + ".png";
                urls.add(GITHUB_RAW_MAIN + encodeRepoPath(asPng));
                urls.add(GITHUB_RAW_MAIN_NUEVO + encodeRepoPath(asPng));
            }
        }

        // Fallback 3: exact path on main-nuevo
        for (String rp : repoPaths) {
            urls.add(GITHUB_RAW_MAIN_NUEVO + encodeRepoPath(rp));
        }

        return urls;
    }

    private String lowercaseFilename(String repoPath) {
        int slash = repoPath.lastIndexOf('/');
        if (slash < 0) return repoPath.toLowerCase(Locale.ROOT);
        return repoPath.substring(0, slash + 1) + repoPath.substring(slash + 1).toLowerCase(Locale.ROOT);
    }

    private String encodeRepoPath(String repoPath) {
        String[] segments = repoPath.split("/");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < segments.length; i++) {
            if (i > 0) sb.append('/');
            sb.append(Uri.encode(segments[i]));
        }
        return sb.toString();
    }

    private File getCacheFile(String decodedPath) {
        String ext = "";
        int dot = decodedPath.lastIndexOf('.');
        if (dot >= 0 && dot > decodedPath.lastIndexOf('/')) {
            String rawExt = decodedPath.substring(dot).toLowerCase(Locale.ROOT);
            if (rawExt.length() <= 8 && rawExt.matches("\\.[a-z0-9]+")) {
                ext = rawExt;
            }
        }
        return new File(cacheDir, sha256Hex(decodedPath) + ext);
    }

    private File downloadToCache(String urlStr, File destFile) {
        HttpURLConnection conn = null;
        File tempFile = new File(cacheDir, destFile.getName() + "." + Thread.currentThread().getId() + ".tmp");
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(true);
            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
            conn.setReadTimeout(READ_TIMEOUT_MS);
            conn.setRequestProperty("User-Agent", "CDD-Gacha-2-Android");
            int code = conn.getResponseCode();
            if (code != HttpURLConnection.HTTP_OK) {
                return null;
            }
            try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(tempFile)) {
                byte[] buf = new byte[16384];
                int read;
                while ((read = in.read(buf)) != -1) {
                    out.write(buf, 0, read);
                }
                out.flush();
            }
            if (tempFile.length() == 0) {
                //noinspection ResultOfMethodCallIgnored
                tempFile.delete();
                return null;
            }
            if (destFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                destFile.delete();
            }
            if (tempFile.renameTo(destFile)) {
                return destFile;
            }
            return tempFile;
        } catch (Exception e) {
            Log.w(TAG, "Fetch failed for " + urlStr + ": " + e.getMessage());
            if (tempFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                tempFile.delete();
            }
            return null;
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    private WebResourceResponse buildFileResponse(File file, String pathForMime, WebResourceRequest request) {
        String mime = guessMimeType(pathForMime);
        Map<String, String> headers = defaultHeaders();
        long totalLen = file.length();

        try {
            String rangeHeader = request.getRequestHeaders() != null ? request.getRequestHeaders().get("Range") : null;
            if (rangeHeader != null && rangeHeader.startsWith("bytes=") && totalLen > 0) {
                String rangeSpec = rangeHeader.substring("bytes=".length()).split(",")[0].trim();
                String[] parts = rangeSpec.split("-");
                long start = parts[0].isEmpty() ? 0 : Long.parseLong(parts[0]);
                long end = (parts.length > 1 && !parts[1].isEmpty()) ? Long.parseLong(parts[1]) : (totalLen - 1);
                if (start < 0) start = 0;
                if (end >= totalLen) end = totalLen - 1;
                if (start <= end) {
                    long sliceLen = (end - start) + 1;
                    FileInputStream fis = new FileInputStream(file);
                    long skipped = fis.skip(start);
                    if (skipped == start) {
                        headers.put("Accept-Ranges", "bytes");
                        headers.put("Content-Range", "bytes " + start + "-" + end + "/" + totalLen);
                        headers.put("Content-Length", String.valueOf(sliceLen));
                        return new WebResourceResponse(mime, null, 206, "Partial Content", headers, fis);
                    }
                    fis.close();
                }
            }
            headers.put("Accept-Ranges", "bytes");
            headers.put("Content-Length", String.valueOf(totalLen));
            return new WebResourceResponse(mime, null, 200, "OK", headers, new FileInputStream(file));
        } catch (Exception e) {
            Log.w(TAG, "Failed opening cached file " + file.getName() + ": " + e.getMessage());
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", defaultHeaders(), new ByteArrayInputStream(new byte[0]));
        }
    }

    private WebResourceResponse buildOkResponse(String mime, InputStream stream) {
        return new WebResourceResponse(mime, null, 200, "OK", defaultHeaders(), stream);
    }

    private Map<String, String> defaultHeaders() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "public, max-age=31536000");
        return headers;
    }

    private String guessMimeType(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        int q = lower.indexOf('?');
        if (q >= 0) lower = lower.substring(0, q);
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".avif")) return "image/avif";
        if (lower.endsWith(".webm")) return "video/webm";
        if (lower.endsWith(".mp4")) return "video/mp4";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".wav")) return "audio/wav";
        if (lower.endsWith(".ogg")) return "audio/ogg";
        if (lower.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            return String.valueOf(input.hashCode());
        }
    }
}
