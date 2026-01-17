import express from "express";
import { protect } from "../middleware/auth.middleware.js";

import {
  getFiles,
  uploadFile,
  deleteFile,

  // ⭐ Star / Unstar
  toggleStarFile,

  // 🗑️ Trash
  moveFileToTrash,

  // ✏️ Rename
  renameFile,

  // ℹ️ Info
  getFileInfo,

  // ⬇️ Download
  downloadFile,

  // ⭐ Views
  getStarredFiles,
  getTrashedFiles,
  getFileSignedUrl,
  moveFile,
} from "../controllers/files.controller.js";

const router = express.Router();

/* ===============================
   LIST / VIEWS
================================ */
router.get("/", protect, getFiles);
router.get("/starred", protect, getStarredFiles);
router.get("/trash", protect, getTrashedFiles);

/* ===============================
   FILE ACTIONS
================================ */
router.post("/upload", protect, uploadFile);
router.delete("/:id", protect, deleteFile);

router.patch("/:id/star", protect, toggleStarFile);
router.patch("/:id/trash", protect, moveFileToTrash);
router.patch("/:id/rename", protect, renameFile);

router.get("/:id", protect, getFileInfo);
router.get("/:id/download", protect, downloadFile);
router.get("/:id/signed-url", protect, getFileSignedUrl);
router.post("/move", protect, moveFile);


export default router;
