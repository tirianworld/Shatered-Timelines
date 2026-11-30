package com.cddgacha.icespear;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.Uri;
import android.util.Log;
import android.util.LruCache;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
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
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * High-performance local APK + GitHub asset resolver for https://localhost.
 *
 * Optimizations:
 * 1. Builds an O(1) in-memory index of all bundled APK files under assets/public/ once at boot,
 *    eliminating JNI FileNotFoundException overhead on .png/.jpg -> .webp & lowercase lookups.
 * 2. Serves local APK image assets directly with immutable Cache-Control + a 24 MB in-memory
 *    LruCache<String, byte[]> for hot UI/portrait/sprite images (<= 320 KB), delivering <0.1ms loads.
 * 3. Transparently falls back to persistent on-disk cache and GitHub (tirianworld/Shatered-Timelines)
 *    with transient-error retry and short 404-only negative caching so images never stay stuck broken.
 */
public class GitHubAssetResolver {

    private static final String TAG = "GitHubAssetResolver";
    private static final String GITHUB_RAW_MAIN = "https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main/";
    private static final String GITHUB_RAW_MAIN_NUEVO = "https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main-nuevo/";
    private static final long NEGATIVE_CACHE_TTL_MS = 30 * 1000L; // Only for confirmed HTTP 404
    private static final int CONNECT_TIMEOUT_MS = 6000;
    private static final int READ_TIMEOUT_MS = 12000;
    private static final int MEMORY_CACHE_BYTES = 24 * 1024 * 1024; // 24 MB hot RAM cache
    private static final int MAX_MEMORY_ENTRY_BYTES = 320 * 1024;   // Cache assets <= 320 KB in RAM

    private final Context appContext;
    private final AssetManager assetManager;
    private final File cacheDir;
    private final ConcurrentHashMap<String, Long> notFoundCache = new ConcurrentHashMap<>();
    private final LruCache<String, byte[]> memoryCache;

    private volatile boolean indexReady = false;
    private Set<String> apkExactPaths = new HashSet<>();
    private Map<String, String> apkLowerPaths = new HashMap<>();

    public GitHubAssetResolver(Context context) {
        this.appContext = context.getApplicationContext();
        this.assetManager = this.appContext.getAssets();
        this.cacheDir = new File(this.appContext.getCacheDir(), "shatered_timelines_assets");
        if (!this.cacheDir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            this.cacheDir.mkdirs();
        }
        this.memoryCache = new LruCache<String, byte[]>(MEMORY_CACHE_BYTES) {
            @Override
            protected int sizeOf(String key, byte[] value) {
                return value != null ? value.length : 0;
            }
        };

        // Pre-index all bundled APK assets in background so lookups are O(1) with zero JNI churn
        Thread indexer = new Thread(this::buildApkAssetIndex, "AssetIndexBuilder");
        indexer.setPriority(Thread.NORM_PRIORITY);
        indexer.start();
    }

    private void buildApkAssetIndex() {
        Set<String> exact = new HashSet<>(6000);
        Map<String, String> lower = new HashMap<>(6000);
        try {
            walkApkAssets("public", "", exact, lower);
            this.apkExactPaths = exact;
            this.apkLowerPaths = lower;
            this.indexReady = true;
            Log.d(TAG, "Indexed " + exact.size() + " bundled APK assets");
        } catch (Throwable t) {
            Log.w(TAG, "APK asset indexing skipped: " + t.getMessage());
        }
    }

    private void walkApkAssets(String assetDir, String urlPrefix, Set<String> exact, Map<String, String> lower) {
        String[] entries;
        try {
            entries = assetManager.list(assetDir);
        } catch (IOException e) {
            return;
        }
        if (entries == null || entries.length == 0) return;

        for (String name : entries) {
            String childAsset = assetDir + "/" + name;
            String childUrl = urlPrefix + "/" + name;
            // Fast heuristic: files have an extension (or known non-dir entries), subdirs don't
            if (name.indexOf('.') >= 0) {
                exact.add(childUrl);
                lower.putIfAbsent(childUrl.toLowerCase(Locale.ROOT), childUrl);
            } else {
                String[] sub = null;
                try {
                    sub = assetManager.list(childAsset);
                } catch (IOException ignored) {
                    // treat as file
                }
                if (sub != null && sub.length > 0) {
                    walkApkAssets(childAsset, childUrl, exact, lower);
                } else {
                    exact.add(childUrl);
                    lower.putIfAbsent(childUrl.toLowerCase(Locale.ROOT), childUrl);
                }
            }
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
        return isImageExtension(lower) || isMediaExtension(lower);
    }

    private boolean isImageExtension(String lower) {
        return (
            lower.endsWith(".webp") ||
            lower.endsWith(".png") ||
            lower.endsWith(".jpg") ||
            lower.endsWith(".jpeg") ||
            lower.endsWith(".gif") ||
            lower.endsWith(".svg") ||
            lower.endsWith(".avif")
        );
    }

    private boolean isMediaExtension(String lower) {
        return (
            lower.endsWith(".webm") ||
            lower.endsWith(".mp4") ||
            lower.endsWith(".mp3") ||
            lower.endsWith(".wav") ||
            lower.endsWith(".ogg")
        );
    }

    /**
     * Resolves bundled APK images directly (via O(1) index + RAM LRU cache + immutable headers),
     * lets Capacitor handle Range-capable local audio/video, and transparently fetches any missing
     * asset from persistent disk cache or GitHub.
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

        String lowerDecoded = decodedPath.toLowerCase(Locale.ROOT);
        boolean isImage = isImageExtension(lowerDecoded);

        // 0. Instant RAM LRU hit for hot images (<0.05 ms, zero zip/disk I/O)
        if (isImage) {
            byte[] memHit = memoryCache.get(decodedPath);
            if (memHit != null) {
                return buildBytesResponse(guessMimeType(decodedPath), memHit);
            }
        }

        // 1. Resolve local bundled APK path (exact, lowercase, or .png/.jpg <-> .webp swap)
        String resolvedApkUrl = resolveBundledApkUrl(decodedPath, lowerDecoded);
        if (resolvedApkUrl != null) {
            // For audio/video, let Capacitor's WebViewLocalServer handle Range requests natively
            if (!isImage) {
                return null;
            }
            WebResourceResponse imgResp = serveApkImageCached(decodedPath, resolvedApkUrl);
            if (imgResp != null) {
                return imgResp;
            }
            return null;
        }

        // 2. Check persistent on-disk cache (for previously downloaded remote assets)
        File cached = getCacheFile(decodedPath);
        if (cached.exists() && cached.length() > 0) {
            return buildFileResponse(cached, decodedPath, request);
        }

        // 3. Short-circuit recently confirmed HTTP 404s (30s TTL only)
        Long failedAt = notFoundCache.get(decodedPath);
        if (failedAt != null && (System.currentTimeMillis() - failedAt) < NEGATIVE_CACHE_TTL_MS) {
            return null;
        }

        // 4. Fetch from GitHub (tirianworld/Shatered-Timelines) with transient-error resilience
        List<String> candidateUrls = buildGitHubCandidateUrls(decodedPath);
        boolean sawTransientError = false;
        for (String candidateUrl : candidateUrls) {
            DownloadResult dl = downloadToCache(candidateUrl, cached);
            if (dl.file != null && dl.file.exists() && dl.file.length() > 0) {
                notFoundCache.remove(decodedPath);
                return buildFileResponse(dl.file, candidateUrl, request);
            }
            if (dl.transientError) {
                sawTransientError = true;
            }
        }

        // Only negative-cache genuine 404s, never transient network hiccups
        if (!sawTransientError) {
            notFoundCache.put(decodedPath, System.currentTimeMillis());
        }
        return null;
    }

    private String resolveBundledApkUrl(String decodedPath, String lowerDecoded) {
        if (indexReady) {
            if (apkExactPaths.contains(decodedPath)) {
                return decodedPath;
            }
            String lowerHit = apkLowerPaths.get(lowerDecoded);
            if (lowerHit != null) {
                return lowerHit;
            }
            if (lowerDecoded.endsWith(".png") || lowerDecoded.endsWith(".jpg") || lowerDecoded.endsWith(".jpeg")) {
                String webpUrl = decodedPath.substring(0, decodedPath.lastIndexOf('.')) + ".webp";
                if (apkExactPaths.contains(webpUrl)) {
                    return webpUrl;
                }
                String lowerWebpHit = apkLowerPaths.get(webpUrl.toLowerCase(Locale.ROOT));
                if (lowerWebpHit != null) {
                    return lowerWebpHit;
                }
            } else if (lowerDecoded.endsWith(".webp")) {
                String pngUrl = decodedPath.substring(0, decodedPath.lastIndexOf('.')) + ".png";
                if (apkExactPaths.contains(pngUrl)) {
                    return pngUrl;
                }
                String lowerPngHit = apkLowerPaths.get(pngUrl.toLowerCase(Locale.ROOT));
                if (lowerPngHit != null) {
                    return lowerPngHit;
                }
            }
            return null;
        }

        // Fallback while background index finishes during the first ~50ms of cold start
        if (apkAssetExists("public" + decodedPath)) {
            return decodedPath;
        }
        String lowerNamePath = lowercaseFilename(decodedPath);
        if (!lowerNamePath.equals(decodedPath) && apkAssetExists("public" + lowerNamePath)) {
            return lowerNamePath;
        }
        if (lowerDecoded.endsWith(".png") || lowerDecoded.endsWith(".jpg") || lowerDecoded.endsWith(".jpeg")) {
            String webpPath = decodedPath.substring(0, decodedPath.lastIndexOf('.')) + ".webp";
            if (apkAssetExists("public" + webpPath)) {
                return webpPath;
            }
            String lowerWebpPath = lowercaseFilename(webpPath);
            if (!lowerWebpPath.equals(webpPath) && apkAssetExists("public" + lowerWebpPath)) {
                return lowerWebpPath;
            }
        }
        return null;
    }

    private WebResourceResponse serveApkImageCached(String cacheKey, String resolvedApkUrl) {
        String assetPath = "public" + resolvedApkUrl;
        String mime = guessMimeType(resolvedApkUrl);

        // Check RAM cache under resolvedApkUrl as well (e.g. .png request mapped to .webp)
        byte[] resolvedMemHit = memoryCache.get(resolvedApkUrl);
        if (resolvedMemHit != null) {
            return buildBytesResponse(mime, resolvedMemHit);
        }

        try {
            InputStream is = assetManager.open(assetPath);
            // Peek size efficiently: if <= MAX_MEMORY_ENTRY_BYTES, buffer into RAM LRU cache
            ByteArrayOutputStream baos = new ByteArrayOutputStream(32768);
            byte[] buf = new byte[16384];
            int total = 0;
            int read;
            boolean tooLarge = false;
            while ((read = is.read(buf)) != -1) {
                total += read;
                if (total > MAX_MEMORY_ENTRY_BYTES) {
                    tooLarge = true;
                    break;
                }
                baos.write(buf, 0, read);
            }
            if (!tooLarge) {
                is.close();
                byte[] bytes = baos.toByteArray();
                memoryCache.put(resolvedApkUrl, bytes);
                if (!cacheKey.equals(resolvedApkUrl)) {
                    memoryCache.put(cacheKey, bytes);
                }
                return buildBytesResponse(mime, bytes);
            }
            // Larger than RAM threshold (>320 KB): close and reopen clean stream directly from APK
            is.close();
            InputStream directStream = assetManager.open(assetPath);
            return buildOkResponse(mime, directStream);
        } catch (IOException e) {
            return null;
        }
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

        for (String rp : repoPaths) {
            urls.add(GITHUB_RAW_MAIN + encodeRepoPath(rp));
        }
        for (String rp : repoPaths) {
            String lowerFilename = lowercaseFilename(rp);
            if (!lowerFilename.equals(rp)) {
                urls.add(GITHUB_RAW_MAIN + encodeRepoPath(lowerFilename));
            }
        }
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

    private static class DownloadResult {
        final File file;
        final boolean transientError;

        DownloadResult(File file, boolean transientError) {
            this.file = file;
            this.transientError = transientError;
        }
    }

    private DownloadResult downloadToCache(String urlStr, File destFile) {
        boolean lastWasTransient = false;
        for (int attempt = 0; attempt < 2; attempt++) {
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
                if (code == HttpURLConnection.HTTP_NOT_FOUND || code == HttpURLConnection.HTTP_GONE) {
                    return new DownloadResult(null, false);
                }
                if (code != HttpURLConnection.HTTP_OK) {
                    lastWasTransient = true;
                    continue;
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
                    lastWasTransient = true;
                    continue;
                }
                if (destFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    destFile.delete();
                }
                if (tempFile.renameTo(destFile)) {
                    return new DownloadResult(destFile, false);
                }
                return new DownloadResult(tempFile, false);
            } catch (Exception e) {
                Log.w(TAG, "Fetch failed for " + urlStr + " (attempt " + (attempt + 1) + "): " + e.getMessage());
                lastWasTransient = true;
                if (tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        }
        return new DownloadResult(null, lastWasTransient);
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

    private WebResourceResponse buildBytesResponse(String mime, byte[] bytes) {
        Map<String, String> headers = defaultHeaders();
        headers.put("Content-Length", String.valueOf(bytes.length));
        return new WebResourceResponse(mime, null, 200, "OK", headers, new ByteArrayInputStream(bytes));
    }

    private WebResourceResponse buildOkResponse(String mime, InputStream stream) {
        return new WebResourceResponse(mime, null, 200, "OK", defaultHeaders(), stream);
    }

    private Map<String, String> defaultHeaders() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "public, max-age=31536000, immutable");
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
