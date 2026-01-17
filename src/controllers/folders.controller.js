import { supabase } from "../lib/supabase.js";
import archiver from "archiver";
import crypto from "crypto";
/* ===============================
   DOWNLOAD FOLDER AS ZIP
================================ */
export const downloadFolderAsZip = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 1️⃣ Get folder info
    const { data: folder, error: folderError } = await supabase
      .from("folders")
      .select("*")
      .eq("id", id)
      .eq("owner_id", userId)
      .single();

    if (folderError || !folder) {
      return res.status(404).json({ message: "Folder not found" });
    }

    // 2️⃣ Get all files in folder
    const { data: files, error: filesError } = await supabase
      .from("files")
      .select("*")
      .eq("folder_id", id);

    if (filesError) throw filesError;

    // 3️⃣ Set response headers for ZIP download
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=${folder.name}.zip`
    );
    res.setHeader("Content-Type", "application/zip");

    // 4️⃣ Create a ZIP archive and pipe to response
    const archive = archiver("zip", { zlib: { level: 9 } });
    archive.pipe(res);

    // 5️⃣ Add files from Supabase storage
    for (const file of files) {
      try {
        const { data: fileData, error: downloadError } = await supabase.storage
          .from("files")
          .download(file.path);

        if (downloadError || !fileData) continue;

        archive.append(fileData, { name: file.file_name });
      } catch (err) {
        console.error(`Failed to add file ${file.file_name}:`, err.message);
      }
    }

    await archive.finalize(); // finalize the ZIP
  } catch (err) {
    console.error("DOWNLOAD FOLDER ERROR:", err.message);
    res.status(500).json({ message: err.message });
  }
};

/* ===============================
   GET FOLDERS (NOT TRASH)
================================ */
export const getFolders = async (req, res) => {
  try {
    const userId = req.user.id;
    const { parentId, starred } = req.query;

    let query = supabase
      .from("folders")
      .select("*")
      .eq("owner_id", userId)
      .is("deleted_at", null);

    if (starred === "true") {
      query = query.eq("is_starred", true);
    } else {
      query = parentId
        ? query.eq("parent_id", parentId)
        : query.is("parent_id", null);
    }

    const { data, error } = await query;

    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error("GET FOLDERS ERROR:", err);
    res.status(400).json({ message: err.message });
  }
};


/* ===============================
   CREATE FOLDER
================================ */
export const createFolder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, parentId = null } = req.body;

    if (!name || typeof name !== "string") {
      return res.status(400).json({ message: "Folder name required" });
    }

    const { data, error } = await supabase
      .from("folders")
      .insert([{ name, parent_id: parentId, owner_id: userId }])
      .select();

    if (error) throw error;
    if (!data || data.length === 0)
      return res.status(500).json({ message: "Failed to create folder" });

    res.status(201).json(data[0]);
  } catch (err) {
    console.error("CREATE FOLDER ERROR:", err.message || err);
    res.status(400).json({ message: err.message });
  }
};


/* ===============================
   MOVE FOLDER TO TRASH (SAFE)
================================ */
export const moveFolderToTrash = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { error } = await supabase
      .from("folders")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id)
      .eq("owner_id", userId);

    if (error) throw error;
    res.json({ message: "Folder moved to trash" });
  } catch (err) {
    console.error("TRASH ERROR:", err.message);
    res.status(500).json({ message: err.message });
  }
};

/* ===============================
   RENAME FOLDER
================================ */
export const renameFolder = async (req, res) => {
  try {
    const folderId = req.params.id;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Folder name required" });
    }

    const { data, error } = await supabase
      .from("folders")
      .update({ name: name.trim() })
      .eq("id", folderId)
      .select()
      .single();

    if (error) throw error;

    res.json(data); // ✅ return updated folder
  } catch (err) {
    console.error("Rename folder error:", err);
    res.status(500).json({ error: "Rename failed" });
  }
};

/* ===============================
   FOLDER INFO
================================ */
export const getFolderInfo = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { data: folder, error } = await supabase
      .from("folders")
      .select("*")
      .eq("id", id)
      .eq("owner_id", userId)
      .single();

    if (error) throw error;

    const { count } = await supabase
      .from("files")
      .select("*", { count: "exact", head: true })
      .eq("folder_id", id);

    res.json({ ...folder, fileCount: count });
  } catch (err) {
    console.error("INFO ERROR:", err.message);
    res.status(400).json({ message: err.message });
  }
};

/* ===============================
   DELETE FOLDER (PERMANENT)
================================ */
export const deleteFolder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { error } = await supabase
      .from("folders")
      .delete()
      .eq("id", id)
      .eq("owner_id", userId);

    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error("DELETE ERROR:", err.message);
    res.status(400).json({ message: err.message });
  }
};
/* ===============================
   TOGGLE STAR FOLDER
================================ */
export const toggleStarFolder = async (req, res) => {
  try {
    const { id } = req.params;
    const { isStarred } = req.body;
    const userId = req.user.id;

    const { data, error } = await supabase
      .from("folders")
      .update({ is_starred: isStarred })
      .eq("id", id)
      .eq("owner_id", userId)
      .select()
      .single();

    if (error) throw error;

    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getStarredItems = async (req, res) => {
  try {
    const userId = req.user.id;

    const folders = await Folder.find({
      owner: userId,
      is_starred: true,
      is_trashed: false,
    });

    const files = await File.find({
      owner: userId,
      is_starred: true,
      is_trashed: false,
    });

    res.json({ folders, files });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};




export const createFolderShareLink = async (req, res) => {
  try {
    const userId = req.user.id;
    const { folderId } = req.params;

    const token = crypto.randomBytes(24).toString("hex");

    const { data, error } = await supabase
      .from("shares")
      .insert({
        owner_id: userId,
        resource_type: "folder",
        resource_id: folderId,
        token,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
      })
      .select()
      .single();

    if (error) throw error;

    res.json({
      url: `${process.env.FRONTEND_URL}/share/folder/${token}`,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// controllers/folders.controller.js
export const getSharedFolderFiles = async (req, res) => {
  try {
    const { token } = req.params;

    const { data: share, error } = await supabase
      .from("shares")
      .select("*")
      .eq("token", token)
      .eq("resource_type", "folder")
      .single();

    if (error || !share) return res.status(404).json({ message: "Invalid link" });

    const { data: files, error: filesError } = await supabase
      .from("files")
      .select("*")
      .eq("folder_id", share.resource_id);

    if (filesError) throw filesError;

    res.json({ files });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};


/* ===============================
   MOVE FOLDER TO ANOTHER FOLDER
================================ */
export const moveFolder = async (req, res) => {
  try {
    const { folderId, targetFolderId } = req.body;
    const userId = req.user.id;

    if (!folderId || targetFolderId === undefined) {
      return res.status(400).json({ message: "folderId and targetFolderId required" });
    }

    // Prevent moving folder into itself
    if (folderId === targetFolderId) {
      return res.status(400).json({ message: "Cannot move a folder into itself" });
    }

    const { data, error } = await supabase
      .from("folders")
      .update({ parent_id: targetFolderId })
      .eq("id", folderId)
      .eq("owner_id", userId)
      .select();

    if (error) {
      return res.status(500).json({ message: error.message });
    }

    res.json({ message: "Folder moved successfully", folder: data[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
