import { supabase } from "../config/supabase.js";

export const search = async (req, res) => {
  try {
    const userId = req.user.id;
    const q = req.query.q?.trim();

    if (!q) return res.json([]);

    // 🔍 search folders
    const { data: folders, error: folderError } = await supabase
      .from("folders")
      .select("id, name")
      .eq("user_id", userId)
      .ilike("name", `%${q}%`)
      .is("deleted_at", null);

    if (folderError) throw folderError;

    // 🔍 search files
    const { data: files, error: fileError } = await supabase
      .from("files")
      .select("id, file_name, mime_type, path")
      .eq("user_id", userId)
      .ilike("file_name", `%${q}%`)
      .is("deleted_at", null);

    if (fileError) throw fileError;

    // ✅ normalize response
    const results = [
      ...folders.map((f) => ({
        ...f,
        item_type: "folder",
      })),
      ...files.map((f) => ({
        ...f,
        item_type: "file",
      })),
    ];

    res.json(results);
  } catch (err) {
    console.error("SEARCH ERROR:", err);
    res.status(500).json({ message: "Search failed" });
  }
};
