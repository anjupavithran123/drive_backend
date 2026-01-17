import express from "express";
import { signup, login, googleLogin } from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js"; // use correct export

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/google", googleLogin);

// Use requireAuth middleware
router.get("/me", protect, (req, res) => {
  res.json(req.user);
});

export default router;
