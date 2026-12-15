package com.snolls.sanctuarycodex;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    private static final String APK_FILENAME = "sanctuary-codex-update.apk";
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        String urlStr = call.getString("url");
        if (urlStr == null || urlStr.trim().isEmpty()) {
            call.reject("No URL provided");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }

        executor.execute(() -> {
            HttpURLConnection conn = null;
            File outFile = new File(activity.getCacheDir(), APK_FILENAME);
            try {
                // Follow GitHub Releases 301/302/307/308 redirects explicitly
                String currentUrl = urlStr.trim();
                int redirects = 0;
                int code = 0;
                while (redirects < 6) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("GET");
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(30000);
                    conn.setInstanceFollowRedirects(true);
                    conn.setRequestProperty("User-Agent", "SanctuaryCodex-Android");
                    conn.connect();
                    code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM
                            || code == HttpURLConnection.HTTP_MOVED_TEMP
                            || code == HttpURLConnection.HTTP_SEE_OTHER
                            || code == 307
                            || code == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (location == null || location.isEmpty()) {
                            throw new Exception("Redirect without Location header");
                        }
                        currentUrl = new URL(url, location).toString();
                        redirects++;
                        continue;
                    }
                    break;
                }

                if (code < 200 || code >= 300) {
                    throw new Exception("HTTP " + code + " descargando APK");
                }

                long totalBytes = conn.getContentLengthLong();
                if (outFile.exists()) {
                    outFile.delete();
                }

                byte[] header = new byte[4];
                int headerRead = 0;
                long downloaded = 0;
                int lastPct = -1;

                try (InputStream is = conn.getInputStream();
                     FileOutputStream fos = new FileOutputStream(outFile)) {
                    byte[] buffer = new byte[16384];
                    int len;
                    while ((len = is.read(buffer)) != -1) {
                        if (headerRead < 4) {
                            int copy = Math.min(4 - headerRead, len);
                            System.arraycopy(buffer, 0, header, headerRead, copy);
                            headerRead += copy;
                        }
                        fos.write(buffer, 0, len);
                        downloaded += len;
                        if (totalBytes > 0) {
                            int pct = (int) Math.min(100, (downloaded * 100L) / totalBytes);
                            if (pct != lastPct && (pct == 100 || pct - lastPct >= 2)) {
                                lastPct = pct;
                                JSObject ev = new JSObject();
                                ev.put("progress", pct);
                                ev.put("bytesDownloaded", downloaded);
                                ev.put("totalBytes", totalBytes);
                                notifyListeners("downloadProgress", ev);
                            }
                        }
                    }
                    fos.flush();
                }

                // Verify APK is a valid ZIP archive ("PK\x03\x04") and not an HTML error page
                if (headerRead < 2 || header[0] != 0x50 || header[1] != 0x4B || downloaded < 500_000) {
                    outFile.delete();
                    throw new Exception("Archivo descargado inválido (no es un APK válido)");
                }

                activity.runOnUiThread(() -> launchInstaller(activity, outFile, call));
            } catch (Exception e) {
                activity.runOnUiThread(() -> call.reject(e.getMessage() != null ? e.getMessage() : "Error descargando APK"));
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    @PluginMethod
    public void installCachedApk(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        File outFile = new File(activity.getCacheDir(), APK_FILENAME);
        if (!outFile.exists() || outFile.length() < 500_000) {
            call.reject("No cached APK found");
            return;
        }
        activity.runOnUiThread(() -> launchInstaller(activity, outFile, call));
    }

    private void launchInstaller(Activity activity, File apkFile, PluginCall call) {
        try {
            // Android 8+ requires explicit "Install unknown apps" permission; if missing, open Settings directly
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    && !activity.getPackageManager().canRequestPackageInstalls()) {
                Intent permIntent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + activity.getPackageName())
                );
                permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(permIntent);

                JSObject res = new JSObject();
                res.put("started", false);
                res.put("needsPermission", true);
                res.put("filePath", apkFile.getAbsolutePath());
                call.resolve(res);
                return;
            }

            Uri apkUri = FileProvider.getUriForFile(
                    activity,
                    activity.getPackageName() + ".fileprovider",
                    apkFile
            );

            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(intent);

            JSObject res = new JSObject();
            res.put("started", true);
            res.put("needsPermission", false);
            res.put("filePath", apkFile.getAbsolutePath());
            call.resolve(res);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "No se pudo abrir el instalador de Android");
        }
    }
}
