package cn.qingheng.health.store;

import org.json.JSONObject;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * In-app rotating safety backup manager for state.json.
 *
 * Keeps at most {@link #AUTO_BACKUP_KEEP} rolling copies inside the app-private "backups"
 * directory, running at most once every {@link #AUTO_BACKUP_INTERVAL_MS}. All JSON validation and
 * live state commits remain in the caller (MainActivity), so this class owns only file rotation,
 * atomic writes, undo copies, and metadata inspection.
 */
public final class BackupManager {
    public static final long AUTO_BACKUP_INTERVAL_MS = 12L * 60 * 60 * 1000;
    public static final int AUTO_BACKUP_KEEP = 3;
    private static final String DIR_NAME = "backups";
    private static final String LATEST_NAME = "auto-state-1.json";
    private static final String PRE_RESTORE_NAME = "pre-restore.json";

    private final File dir;
    private final AtomicBoolean queued = new AtomicBoolean();

    public BackupManager(File filesDir) {
        this.dir = new File(filesDir, DIR_NAME);
    }

    public File backupDir() { return dir; }

    public File latestBackupFile() { return new File(dir, LATEST_NAME); }

    /** Queues a rotating backup off-thread if the newest backup is missing or older than 12 h. */
    public void maybeAutoBackup(ExecutorService executor, JSONObject currentState) {
        if (currentState == null || executor == null) return;
        File newest = latestBackupFile();
        if (newest.isFile() && System.currentTimeMillis() - newest.lastModified() < AUTO_BACKUP_INTERVAL_MS) return;
        if (!queued.compareAndSet(false, true)) return;
        final JSONObject snapshot;
        try { snapshot = new JSONObject(currentState.toString()); }
        catch (Exception e) { queued.set(false); return; }
        try {
            executor.execute(() -> {
                try { writeAutoBackup(snapshot); }
                catch (Exception ignored) { }
                finally { queued.set(false); }
            });
        } catch (Exception e) {
            // Executor already shut down (activity teardown racing a save): nothing to back up.
            queued.set(false);
        }
    }

    /** Rotates auto-state-3 → delete, 2 → 3, 1 → 2, then atomically writes the fresh copy. */
    public void writeAutoBackup(JSONObject snapshot) throws Exception {
        if (!dir.isDirectory() && !dir.mkdirs()) return;
        File oldest = new File(dir, "auto-state-" + AUTO_BACKUP_KEEP + ".json");
        if (oldest.isFile()) oldest.delete();
        for (int i = AUTO_BACKUP_KEEP - 1; i >= 1; i--) {
            File from = new File(dir, "auto-state-" + i + ".json");
            File to = new File(dir, "auto-state-" + (i + 1) + ".json");
            if (!from.isFile()) continue;
            if (to.isFile()) to.delete();
            if (!from.renameTo(to)) return;
        }
        writeAtomically(latestBackupFile(), new File(dir, "auto-state-1.tmp"), snapshot);
    }

    /** Returns {at: <epochMs>, files: <count>} for the storage diagnostic panel. */
    public JSONObject status() throws Exception {
        JSONObject info = new JSONObject();
        try {
            File newest = latestBackupFile();
            int files = 0;
            File[] rows = dir.isDirectory() ? dir.listFiles() : null;
            if (rows != null) {
                for (File row : rows) {
                    if (row != null && row.getName().startsWith("auto-state-")) files++;
                }
            }
            info.put("at", newest.isFile() ? newest.lastModified() : 0L).put("files", files);
        } catch (Exception e) {
            info.put("at", 0L).put("files", 0);
        }
        return info;
    }

    /** Writes the current live state to backups/pre-restore.json as an undo copy before restoring. */
    public void writePreRestoreCopy(JSONObject currentState) {
        if (currentState == null) return;
        try {
            if (!dir.isDirectory() && !dir.mkdirs()) return;
            writeAtomically(new File(dir, PRE_RESTORE_NAME), new File(dir, "pre-restore.tmp"), currentState);
        } catch (Exception ignored) { }
    }

    /** Reads raw UTF-8 JSON from the newest auto backup, enforcing a byte cap. */
    public String readLatestText(int maxBytes) throws Exception {
        File newest = latestBackupFile();
        if (!newest.isFile()) return null;
        try (InputStream in = new BufferedInputStream(new FileInputStream(newest))) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int total = 0, read;
            while ((read = in.read(buf)) != -1) {
                total += read;
                if (total > maxBytes) throw new IllegalStateException("backup exceeds limit");
                out.write(buf, 0, read);
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private static void writeAtomically(File target, File temp, JSONObject data) throws Exception {
        try (FileOutputStream out = new FileOutputStream(temp)) {
            out.write(data.toString().getBytes(StandardCharsets.UTF_8));
            out.getFD().sync();
        }
        if (target.isFile()) target.delete();
        if (!temp.renameTo(target)) temp.delete();
    }
}
