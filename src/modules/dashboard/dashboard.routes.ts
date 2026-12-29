import { Router } from "express";
import { requireRole } from "../../middlewares/requireRole.js";
import { verifyJWT } from "../../middlewares/verifyJWT.js";
import { getStats } from "./dashboard.controller.js";

const router = Router();

router.get("/stats", verifyJWT, requireRole("admin", "volunteer"), getStats);

export default router;
