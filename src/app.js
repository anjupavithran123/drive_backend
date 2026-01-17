import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import fileUpload from "express-fileupload";

import authRoutes from "./routes/auth.routes.js";
import folderRoutes from "./routes/folders.routes.js";
import fileRoutes from "./routes/files.routes.js";
import shareRoutes from "./routes/shares.routes.js";
import searchRoutes from "./routes/search.routes.js";

const app = express();

// Enable CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Parse JSON bodies
app.use(express.json());

// Parse URL-encoded bodies (for form submissions)
app.use(express.urlencoded({ extended: true }));

// ✅ File upload middleware — must be BEFORE routes
app.use(
  fileUpload({
    createParentPath: true,
    limits: { fileSize: 50 * 1024 * 1024 },
    useTempFiles: false, // 🔥 IMPORTANT
  })
);


// Optional: cookie parser if you use cookies
app.use(cookieParser());

// ✅ ADD THIS
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});
// Routes
app.use("/api/auth", authRoutes);
app.use("/api/folders", folderRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/shares", shareRoutes);
app.use("/api/search", searchRoutes);

export default app;
