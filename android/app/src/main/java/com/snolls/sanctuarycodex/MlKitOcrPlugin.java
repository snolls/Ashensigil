package com.snolls.sanctuarycodex;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

@CapacitorPlugin(name = "MlKitOcr")
public class MlKitOcrPlugin extends Plugin {

    private TextRecognizer recognizer;

    private synchronized TextRecognizer getRecognizer() {
        if (recognizer == null) {
            recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        }
        return recognizer;
    }

    @PluginMethod
    public void recognizeImage(PluginCall call) {
        String base64 = call.getString("base64");
        if (base64 == null || base64.isEmpty()) {
            JSObject err = new JSObject();
            err.put("ok", false);
            err.put("lines", new JSArray());
            err.put("ocrMs", 0);
            err.put("width", 0);
            err.put("height", 0);
            err.put("error", "Empty base64 image");
            call.resolve(err);
            return;
        }

        long t0 = System.currentTimeMillis();
        Bitmap bitmap = null;
        try {
            byte[] decoded = Base64.decode(base64, Base64.DEFAULT);

            // Measure first to cap huge phone camera photos at <= 2200px so RAM stays tiny
            BitmapFactory.Options boundsOpts = new BitmapFactory.Options();
            boundsOpts.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(decoded, 0, decoded.length, boundsOpts);

            int sampleSize = 1;
            int maxDim = Math.max(boundsOpts.outWidth, boundsOpts.outHeight);
            while (maxDim / sampleSize > 2200) {
                sampleSize *= 2;
            }

            BitmapFactory.Options decodeOpts = new BitmapFactory.Options();
            decodeOpts.inSampleSize = sampleSize;
            bitmap = BitmapFactory.decodeByteArray(decoded, 0, decoded.length, decodeOpts);
            if (bitmap == null) {
                JSObject err = new JSObject();
                err.put("ok", false);
                err.put("lines", new JSArray());
                err.put("ocrMs", 0);
                err.put("width", 0);
                err.put("height", 0);
                err.put("error", "Could not decode image bitmap");
                call.resolve(err);
                return;
            }

            JSObject crop = call.getObject("crop");
            if (crop != null) {
                double cx = Math.max(0.0, Math.min(1.0, crop.optDouble("x", 0.0)));
                double cy = Math.max(0.0, Math.min(1.0, crop.optDouble("y", 0.0)));
                double cw = Math.max(0.02, Math.min(1.0 - cx, crop.optDouble("width", 1.0)));
                double ch = Math.max(0.02, Math.min(1.0 - cy, crop.optDouble("height", 1.0)));

                int px = (int) Math.round(cx * bitmap.getWidth());
                int py = (int) Math.round(cy * bitmap.getHeight());
                int pw = Math.max(10, Math.min(bitmap.getWidth() - px, (int) Math.round(cw * bitmap.getWidth())));
                int ph = Math.max(10, Math.min(bitmap.getHeight() - py, (int) Math.round(ch * bitmap.getHeight())));

                Bitmap cropped = Bitmap.createBitmap(bitmap, px, py, pw, ph);
                if (cropped != bitmap) {
                    bitmap.recycle();
                    bitmap = cropped;
                }
            }

            final int finalW = Math.max(1, bitmap.getWidth());
            final int finalH = Math.max(1, bitmap.getHeight());
            final Bitmap workingBmp = bitmap;
            InputImage image = InputImage.fromBitmap(workingBmp, 0);

            getRecognizer()
                .process(image)
                .addOnSuccessListener(visionText -> {
                    JSArray linesArr = new JSArray();
                    for (Text.TextBlock block : visionText.getTextBlocks()) {
                        for (Text.Line line : block.getLines()) {
                            String txt = line.getText() != null ? line.getText().trim() : "";
                            if (txt.isEmpty()) continue;
                            Rect box = line.getBoundingBox();
                            JSObject item = new JSObject();
                            item.put("text", txt);
                            if (box != null) {
                                item.put("x", Math.max(0.0, (double) box.left / finalW));
                                item.put("y", Math.max(0.0, (double) box.top / finalH));
                                item.put("width", Math.max(0.005, (double) box.width() / finalW));
                                item.put("height", Math.max(0.005, (double) box.height() / finalH));
                            } else {
                                item.put("x", 0.0);
                                item.put("y", 0.0);
                                item.put("width", 1.0);
                                item.put("height", 0.02);
                            }
                            linesArr.put(item);
                        }
                    }

                    workingBmp.recycle();
                    JSObject result = new JSObject();
                    result.put("ok", true);
                    result.put("lines", linesArr);
                    result.put("ocrMs", System.currentTimeMillis() - t0);
                    result.put("width", finalW);
                    result.put("height", finalH);
                    call.resolve(result);
                })
                .addOnFailureListener(e -> {
                    workingBmp.recycle();
                    JSObject err = new JSObject();
                    err.put("ok", false);
                    err.put("lines", new JSArray());
                    err.put("ocrMs", System.currentTimeMillis() - t0);
                    err.put("width", finalW);
                    err.put("height", finalH);
                    err.put("error", e.getMessage() != null ? e.getMessage() : "ML Kit OCR failed");
                    call.resolve(err);
                });
        } catch (Exception ex) {
            if (bitmap != null && !bitmap.isRecycled()) {
                bitmap.recycle();
            }
            JSObject err = new JSObject();
            err.put("ok", false);
            err.put("lines", new JSArray());
            err.put("ocrMs", System.currentTimeMillis() - t0);
            err.put("width", 0);
            err.put("height", 0);
            err.put("error", ex.getMessage() != null ? ex.getMessage() : "Image processing error");
            call.resolve(err);
        }
    }
}
