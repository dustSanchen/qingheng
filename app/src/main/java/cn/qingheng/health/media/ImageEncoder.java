package cn.qingheng.health.media;

import android.content.ContentResolver;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Downscales, EXIF-rotates, and JPEG-encodes a captured or picked photo into a bounded data URI.
 */
public final class ImageEncoder {
    /** Total-pixel ceiling so portrait screenshots keep their short side; never upscale. */
    public static final int MAX_PIXELS = 1600000;
    /** Provider-side per-edge limit: an extreme aspect ratio may hit this before the area ceiling. */
    public static final int MAX_SIDE = 8192;

    private ImageEncoder() { }

    /**
     * Scale factor for the area ceiling (maxPixels) and the per-edge ceiling (MAX_SIDE).
     * Never above 1, so a small photo is never upscaled. Kept pure so it can be verified on a JVM.
     */
    public static double fitScale(int width, int height, int maxPixels) {
        if (width <= 0 || height <= 0) return 1.0;
        return Math.min(1.0, Math.min(Math.sqrt((double) maxPixels / ((double) width * height)),
                (double) MAX_SIDE / Math.max(width, height)));
    }

    public static String readAsDataUri(ContentResolver resolver, Uri uri, int maxPixels, int quality, int maxLimit) {
        InputStream in = null;
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            in = resolver.openInputStream(uri);
            if (in == null) return null;
            BitmapFactory.decodeStream(in, null, bounds);
            in.close();
            in = null;
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null;
            int sample = 1;
            // Pre-decode downsampling by powers of two: only halve while the result still has at
            // least maxPixels; the exact area fit happens after EXIF rotation.
            while (true) {
                int next = sample * 2;
                long nextW = bounds.outWidth / next, nextH = bounds.outHeight / next;
                if (nextW <= 0 || nextH <= 0 || nextW * nextH < maxPixels) break;
                sample = next;
            }
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sample;
            in = resolver.openInputStream(uri);
            if (in == null) return null;
            Bitmap bitmap = BitmapFactory.decodeStream(in, null, opts);
            in.close();
            in = null;
            if (bitmap == null) return null;
            int orientation = ExifInterface.ORIENTATION_NORMAL;
            try (InputStream exifIn = resolver.openInputStream(uri)) {
                if (exifIn != null) orientation = new ExifInterface(exifIn).getAttributeInt(ExifInterface.TAG_ORIENTATION, orientation);
            } catch (Exception ignored) { }
            Matrix matrix = new Matrix();
            switch (orientation) {
                case 2: matrix.setScale(-1, 1); break;
                case 3: matrix.setRotate(180); break;
                case 4: matrix.setScale(1, -1); break;
                case 5: matrix.setRotate(90); matrix.postScale(-1, 1); break;
                case 6: matrix.setRotate(90); break;
                case 7: matrix.setRotate(-90); matrix.postScale(-1, 1); break;
                case 8: matrix.setRotate(-90); break;
            }
            if (!matrix.isIdentity()) {
                Bitmap rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.getWidth(), bitmap.getHeight(), matrix, true);
                if (rotated != bitmap) bitmap.recycle();
                bitmap = rotated;
            }
            int w = bitmap.getWidth(), h = bitmap.getHeight();
            // Area-based scale: 1,600,000 px total, never upscale, and keep the long edge inside 8192 px.
            double scale = fitScale(w, h, maxPixels);
            if (scale < 1.0) {
                Bitmap scaled = Bitmap.createScaledBitmap(bitmap, Math.max(1, (int) Math.floor(w * scale)),
                        Math.max(1, (int) Math.floor(h * scale)), true);
                if (scaled != bitmap) bitmap.recycle();
                bitmap = scaled;
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.JPEG, quality, out);
            bitmap.recycle();
            byte[] bytes = out.toByteArray();
            if (bytes.length == 0 || bytes.length > maxLimit - 65536) return null;
            return "data:image/jpeg;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP);
        } catch (Exception | OutOfMemoryError e) {
            return null;
        } finally {
            if (in != null) try { in.close(); } catch (Exception ignored) { }
        }
    }
}
