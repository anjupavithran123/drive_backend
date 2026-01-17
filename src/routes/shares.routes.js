import express from "express";
import { shareResource, getSharedResource, } from "../controllers/share.conroller.js";
import {protect} from "../middleware/auth.middleware.js";

const router = express.Router();

/**
 * SHARE FILE OR FOLDER (via email)
 * POST /api/shares
 */
router.post("/", protect, shareResource);

/**
 * ACCESS SHARED FILE/FOLDER (via token)
 * GET /api/shares/:token
 */
router.get("/:token", getSharedResource);



export default router;
