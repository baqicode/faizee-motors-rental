import { Router } from "express";
import multer from "multer";
import { mkdirSync } from "fs";
import { join } from "path";

const router = Router();

const UPLOADS_DIR = join(process.cwd(), "uploads");

mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const timestamp = Date.now();
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${timestamp}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only images (jpg, png, webp) and PDFs are allowed"));
    }
  },
});

router.post("/uploads/file", upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  const url = `/api/uploads/${req.file.filename}`;
  res.json({ url, fileName: req.file.filename });
});

router.get("/uploads/:filename", (req, res) => {
  const { filename } = req.params as { filename: string };
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = join(UPLOADS_DIR, safeName);
  res.sendFile(filePath, (err) => {
    if (err) res.status(404).json({ error: "File not found" });
  });
});

export default router;
