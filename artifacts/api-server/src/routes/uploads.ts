import { Router } from "express";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { UploadFileBody } from "@workspace/api-zod";

const router = Router();

const UPLOADS_DIR = join(process.cwd(), "uploads");

try {
  mkdirSync(UPLOADS_DIR, { recursive: true });
} catch {}

router.post("/uploads/file", (req, res) => {
  const parsed = UploadFileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { fileName, fileData, fileType } = parsed.data;

  try {
    const base64Data = fileData.replace(/^data:[^;]+;base64,/, "");
    const buffer = Buffer.from(base64Data, "base64");

    const timestamp = Date.now();
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storedName = `${timestamp}-${safeName}`;
    const filePath = join(UPLOADS_DIR, storedName);

    writeFileSync(filePath, buffer);

    const url = `/api/uploads/${storedName}`;
    res.json({ url, fileName: storedName });
  } catch (err) {
    res.status(500).json({ error: "Failed to save file" });
  }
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
