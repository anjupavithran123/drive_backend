import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import {
  getFolders,
  createFolder,
  deleteFolder,
  moveFolderToTrash,
  renameFolder,
  getFolderInfo,
  downloadFolderAsZip,
  toggleStarFolder,
  getStarredItems,
  getSharedFolderFiles, 
  createFolderShareLink,
  moveFolder,// ✅ ADD THIS
} from "../controllers/folders.controller.js";

const router = express.Router();

router.get("/", protect, getFolders);
router.post("/", protect, createFolder);

// ⭐ MUST COME BEFORE :id
router.get("/starred", protect, getStarredItems);

// specific routes
router.put("/:id/trash", protect, moveFolderToTrash);
router.get("/:id/download", protect, downloadFolderAsZip);
router.patch("/:id/star", protect, toggleStarFolder);

// generic id routes (LAST)
router.patch("/:id", protect, renameFolder);
router.get("/:id", protect, getFolderInfo);
router.delete("/:id", protect, deleteFolder);
router.post("/folder/:folderId/share", protect, createFolderShareLink);
router.get("/folder/:token", getSharedFolderFiles); // public route
router.post("/move", protect, moveFolder);
export default router;
