package com.snolls.sanctuarycodex;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.AsyncTask;
import androidx.core.content.FileProvider;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin()
public class ApkUpdaterPlugin extends Plugin {

    @PluginMethod()
    public void downloadAndInstallApk(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.isEmpty()) {
            call.reject("No URL provided");
            return;
        }

        new DownloadAndInstallTask(call, getActivity()).execute(url);
    }

    private static class DownloadAndInstallTask extends AsyncTask<String, Void, String> {
        private final PluginCall call;
        private final Activity activity;

        DownloadAndInstallTask(PluginCall call, Activity activity) {
            this.call = call;
            this.activity = activity;
        }

        @Override
        protected String doInBackground(String... urls) {
            try {
                URL url = new URL(urls[0]);
                HttpURLConnection connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod("GET");
                connection.connect();

                File apkFile = new File(activity.getCacheDir(), "app-debug.apk");
                FileOutputStream fos = new FileOutputStream(apkFile);
                InputStream is = connection.getInputStream();
                byte[] buffer = new byte[8192];
                int len;
                while ((len = is.read(buffer)) > 0) {
                    fos.write(buffer, 0, len);
                }
                fos.close();
                is.close();
                connection.disconnect();

                return apkFile.getAbsolutePath();
            } catch (Exception e) {
                e.printStackTrace();
                return null;
            }
        }

        @Override
        protected void onPostExecute(String filePath) {
            if (filePath == null) {
                call.reject("Failed to download APK");
                return;
            }

            File apkFile = new File(filePath);
            Uri apkUri = FileProvider.getUriForFile(
                activity,
                activity.getPackageName() + ".fileprovider",
                apkFile
            );

            Intent intent = new Intent(Intent.ACTION_INSTALL_PACKAGE);
            intent.setData(apkUri);
            intent.setFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.putExtra(Intent.EXTRA_RETURN_RESULT, true);

            activity.startActivity(intent);
            call.resolve();
        }
    }
}