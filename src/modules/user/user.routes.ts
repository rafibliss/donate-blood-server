import { Router } from "express";
import { requireRole } from "../../middlewares/requireRole.js";
import { verifyJWT } from "../../middlewares/verifyJWT.js";
import {
  changeUserRole,
  changeUserStatus,
  getMe,
  getUsers,
  searchDonors,
  updateMe,
} from "./user.controller.js";

const router = Router();

// Public donor search
router.get("/search", searchDonors);

// Private current user profile
router.get("/me", verifyJWT, getMe);
router.patch("/me", verifyJWT, updateMe);

// Admin-only user management
router.get("/", verifyJWT, requireRole("admin"), getUsers);
router.patch("/:id/status", verifyJWT, requireRole("admin"), changeUserStatus);
router.patch("/:id/role", verifyJWT, requireRole("admin"), changeUserRole);

export default router;
