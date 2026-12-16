const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

if (!ADMIN_PASSWORD) {
  console.error("Set ADMIN_PASSWORD before starting the server.");
  process.exit(1);
}

const db = new Database(path.join(DATA_DIR, "site.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK(id=1), visits INTEGER NOT NULL);
  INSERT OR IGNORE INTO state (id, visits) VALUES (1, 0);
  CREATE TABLE IF NOT EXISTS photos (id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT NOT NULL, original_name TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
const getState = db.prepare("SELECT visits FROM state WHERE id=1");
const addVisit = db.prepare("UPDATE state SET visits = visits + 1 WHERE id=1");
const listPhotos = db.prepare("SELECT id, filename, original_name FROM photos ORDER BY id DESC");
const addPhoto = db.prepare("INSERT INTO photos (filename, original_name) VALUES (?, ?)");

app.use(express.json());
app.use("/uploads", express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, "public")));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "");
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 9)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|gif|webp|avif)$/i.test(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPG, PNG, GIF, WEBP, and AVIF images are allowed."));
  }
});

function isAdmin(req) {
  const supplied = req.get("x-admin-password") || req.body?.password || req.query?.password;
  return supplied && supplied === ADMIN_PASSWORD;
}

app.get("/api/enter", (_req, res) => {
  const state = getState.get();
  if (state.visits >= 3) return res.json({ locked: true, visits: 3, photos: [] });

  // Count this visit atomically; the third visit is allowed to view the photos.
  const transaction = db.transaction(() => {
    const current = getState.get().visits;
    if (current >= 3) return { locked: true, visits: 3 };
    addVisit.run();
    return { locked: false, visits: current + 1 };
  });
  const result = transaction();
  if (result.locked) return res.json({ locked: true, visits: 3, photos: [] });

  const photos = listPhotos.all().map(p => ({
    url: `/uploads/${encodeURIComponent(p.filename)}`,
    name: p.original_name || "Image"
  }));
  res.json({ ...result, photos });
});

app.get("/api/admin/status", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  res.json({ visits: getState.get().visits, photos: listPhotos.all() });
});

app.post("/api/admin/upload", (req, res, next) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  upload.array("photos", 20)(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    const files = req.files || [];
    const insert = db.transaction(() => files.forEach(f => addPhoto.run(f.filename, f.originalname)));
    insert();
    res.json({ uploaded: files.length });
  });
});

app.post("/api/admin/reset", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  db.prepare("UPDATE state SET visits=0 WHERE id=1").run();
  res.json({ ok: true, visits: 0 });
});

app.delete("/api/admin/photos/:id", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const photo = db.prepare("SELECT filename FROM photos WHERE id=?").get(req.params.id);
  if (!photo) return res.status(404).json({ error: "Not found" });
  db.prepare("DELETE FROM photos WHERE id=?").run(req.params.id);
  try { fs.unlinkSync(path.join(UPLOAD_DIR, photo.filename)); } catch {}
  res.json({ ok: true });
});

app.get("/admin", (_req, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log(`Matrix photo site running on port ${PORT}`));
