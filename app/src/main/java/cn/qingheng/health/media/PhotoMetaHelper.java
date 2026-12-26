package cn.qingheng.health.media;

import android.content.ContentResolver;
import android.content.res.AssetFileDescriptor;
import android.media.ExifInterface;
import android.net.Uri;
import org.json.JSONObject;
import java.io.InputStream;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * EXIF timestamp parsing and capture-flush polling helpers for camera/gallery URIs.
 */
public final class PhotoMetaHelper {
    private PhotoMetaHelper() { }

    /** EXIF DateTimeOriginal, kept with its offset when the file records one. */
    public static JSONObject exifPhotoTime(ContentResolver resolver, String uri) {
        JSONObject unknown = new JSONObject();
        try {
            unknown.put("photoTakenAt", JSONObject.NULL).put("photoTimeSource", "unknown");
            String raw;
            String offset;
            try (InputStream in = resolver.openInputStream(Uri.parse(uri))) {
                if (in == null) return unknown;
                ExifInterface exif = new ExifInterface(in);
                raw = exif.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
                offset = exif.getAttribute(ExifInterface.TAG_OFFSET_TIME_ORIGINAL);
            }
            DateTimeFormatter format = DateTimeFormatter.ofPattern("yyyy:MM:dd HH:mm:ss", Locale.ROOT);
            LocalDateTime local = LocalDateTime.parse(raw.trim(), format);
            OffsetDateTime stamp;
            String source;
            if (offset != null && offset.trim().matches("[+-]\\d{2}:?\\d{2}")) {
                String norm = offset.trim().length() == 5 ? offset.trim() : offset.trim().substring(0, 3) + ":" + offset.trim().substring(3);
                stamp = local.atOffset(ZoneOffset.of(norm));
                source = "exif";
            } else {
                stamp = local.atOffset(ZoneId.systemDefault().getRules().getOffset(local));
                source = "exif-local";
            }
            if (stamp.getYear() < 1900 || stamp.getYear() > 9999) return unknown;
            if (stamp.toInstant().isAfter(Instant.now().plus(Duration.ofDays(1)))) return unknown;
            return new JSONObject().put("photoTakenAt", stamp.toString()).put("photoTimeSource", source);
        } catch (Exception e) {
            return unknown;
        }
    }

    /** Length of a capture in bytes, or -1 when the row is missing or the provider reports no length. */
    public static long captureSize(ContentResolver resolver, Uri uri) {
        try (AssetFileDescriptor afd = resolver.openAssetFileDescriptor(uri, "r")) {
            return afd == null ? -1 : afd.getLength();
        } catch (Exception e) {
            return -1;
        }
    }

    /** Camera apps often return before the JPEG is fully flushed; wait for a stable non-zero size. */
    public static boolean awaitCaptureReady(ContentResolver resolver, Uri uri) {
        long last = -1;
        for (int i = 0; i < 12; i++) {
            long size = captureSize(resolver, uri);
            if (size < 0) return true;
            if (size > 0 && size == last) return true;
            last = size;
            try { Thread.sleep(250); } catch (InterruptedException e) { Thread.currentThread().interrupt(); break; }
        }
        return captureSize(resolver, uri) > 0;
    }
}
