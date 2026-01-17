import { supabase } from "../lib/supabase.js";

// GET FILES (optional folderId)
export const getFiles = async (req, res) => {
  try {
    const userId = req.user.id;
    let { folderId } = req.query;

    // 🔥 HARD GUARD (THIS FIXES EVERYTHING)
    if (!folderId || folderId === "undefined" || folderId === "null") {
      folderId = null;
    }

    let query = supabase
      .from("files")
      .select("*")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });

    if (folderId === null) {
      query = query.is("folder_id", null);
    } else {
      query = query.eq("folder_id", folderId);
    }

    const { data, error } = await query;
    if (error) throw error;

    res.json(data);
  } catch (err) {
    console.error("GET FILES ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};



// ===============================
// UPLOAD FILE (single or folder)
// ===============================
export const uploadFile = async (req, res) => {
  try {
    const userId = req.user.id;

    if (!req.files || !req.files.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const folderId = req.body?.folderId || null;

    const uploadedFiles = Array.isArray(req.files.file)
      ? req.files.file
      : [req.files.file];

    const savedFiles = [];

    for (const file of uploadedFiles) {
      const path = file.relativePath
        ? `${userId}/${file.relativePath}`
        : `${userId}/${file.name}`;

      // 🔥 FIX: ONLY BUFFER
      const fileBuffer = file.data;
      if (!fileBuffer) {
        console.error("Missing file buffer:", file.name);
        continue;
      }

      const { data: storageData, error: storageError } =
        await supabase.storage
          .from("files")
          .upload(path, fileBuffer, {
            contentType: file.mimetype,
            upsert: false,
          });

      if (storageError) {
        return res.status(400).json({ message: storageError.message });
      }

      const { data: dbData, error: dbError } = await supabase
        .from("files")
        .insert([
          {
            owner_id: userId,
            file_name: file.name,
            file_path: storageData.path,
            storage_key: storageData.path,
            folder_id: folderId,
            size_bytes: file.size,
            mime_type: file.mimetype,
          },
        ])
        .select();

      if (dbError) {
        return res.status(400).json({ message: dbError.message });
      }

      savedFiles.push(dbData[0]);
    }

    res.status(200).json({
      message: "File(s) uploaded successfully",
      files: savedFiles,
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ message: "Server error" });
  }
};


// DELETE FILE
export const deleteFile = async (req, res) => {
  try {
    const userId = req.user.id;
    const fileId = req.params.id;

    const { data: fileData, error } = await supabase
      .from("files")
      .select("*")
      .eq("id", fileId)
      .eq("owner_id", userId)
      .single();

    if (error || !fileData) return res.status(404).json({ message: "File not found" });

    const { error: storageError } = await supabase.storage
      .from("files")
      .remove([fileData.file_path]);

    if (storageError) return res.status(400).json({ message: storageError.message });

    await supabase.from("files").delete().eq("id", fileId);

    res.json({ message: "File deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
export const toggleStarFile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { is_starred } = req.body; // ✅ FIX

    if (typeof is_starred !== "boolean") {
      return res.status(400).json({ message: "is_starred is required" });
    }

    const { data, error } = await supabase
      .from("files")
      .update({ is_starred })
      .eq("id", id)
      .eq("owner_id", userId)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error("STAR ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

export const moveFileToTrash = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { error } = await supabase
      .from("files")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id)
      .eq("owner_id", userId);

    if (error) throw error;
    res.json({ message: "File moved to trash" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


export const renameFile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { file_name } = req.body; // ✅ FIXED

    if (!file_name) {
      return res.status(400).json({ message: "file_name is required" });
    }

    const { data, error } = await supabase
      .from("files")
      .update({ file_name })
      .eq("id", id)
      .eq("owner_id", userId) // ✅ KEEP owner_id
      .select()
      .single();

    if (error) throw error;

    res.json(data);
  } catch (err) {
    console.error("RENAME ERROR:", err);
    res.status(400).json({ message: err.message });
  }
};

export const getFileInfo = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { data, error } = await supabase
      .from("files")
      .select("*")
      .eq("id", id)
      .eq("owner_id", userId)
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const downloadFile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 1️⃣ Get file metadata
    const { data: file, error } = await supabase
      .from("files")
      .select("*")
      .eq("id", id)
      .eq("owner_id", userId)
      .single();

    if (error || !file) {
      return res.status(404).json({ message: "File not found" });
    }

    // 2️⃣ Download from Supabase storage
    const { data, error: downloadError } = await supabase.storage
      .from("files") // bucket name
      .download(file.file_path);

    if (downloadError) throw downloadError;

    // 3️⃣ Convert Web Stream → Buffer (CRITICAL FIX)
    const buffer = Buffer.from(await data.arrayBuffer());

    // 4️⃣ Send response (SET HEADERS ONCE)
    res.set({
      "Content-Type": file.mime_type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${file.file_name}"`
    });

    res.send(buffer);
  } catch (err) {
    console.error("DOWNLOAD ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

// files.controller.js
export const getStarredFiles = async (req, res) => {
  try {
    const userId = req.user.id;

    const { data, error } = await supabase
      .from("files")
      .select("*")
      .eq("owner_id", userId)
      .eq("is_starred", true)    // ✅ only starred
      .is("deleted_at", null)    // ✅ not trashed
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


export const getTrashedFiles = async (req, res) => {
  try {
    const userId = req.user.id;

    const { data, error } = await supabase
      .from("files")
      .select("*")
      .eq("owner_id", userId)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getFileSignedUrl = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 1️⃣ Get file metadata (ownership check)
    const { data: file, error } = await supabase
      .from("files")
      .select("file_path")
      .eq("id", id)
      .eq("owner_id", userId)
      .single();

    if (error || !file) {
      return res.status(404).json({ message: "File not found" });
    }

    // 2️⃣ Create signed URL (YOUR CODE)
    const { data, error: urlError } = await supabase.storage
      .from("files")
      .createSignedUrl(file.file_path, 60 * 60); // 1 hour

    if (urlError) throw urlError;

    // 3️⃣ SEND IT BACK (THIS WAS MISSING)
    res.json({ url: data.signedUrl });
  } catch (err) {
    console.error("SIGNED URL ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

/* ===============================
   MOVE FILE TO ANOTHER FOLDER
================================ */
export const moveFile = async (req, res) => {
  try {
    const { fileId, targetFolderId } = req.body;
    const userId = req.user.id; // assuming auth middleware

    if (!fileId || targetFolderId === undefined) {
      return res.status(400).json({ message: "fileId and targetFolderId required" });
    }

    const { data, error } = await supabase
      .from("files")
      .update({ folder_id: targetFolderId })
      .eq("id", fileId)
      .eq("owner_id", userId)
      .select();

    if (error) {
      return res.status(500).json({ message: error.message });
    }

    res.json({ message: "File moved successfully", file: data[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
