import { Router } from "express";
import { checkActiveUser } from "../../middlewares/checkActiveUser.js";
import { requireRole } from "../../middlewares/requireRole.js";
import { verifyJWT } from "../../middlewares/verifyJWT.js";
import {
  changeStatus,
  create,
  donate,
  getAll,
  getById,
  getMine,
  getPublic,
  remove,
  update,
} from "./donationRequest.controller.js";

const router = Router();

// Public pending requests
router.get("/public", getPublic);

// Logged-in user's own requests
router.get("/my", verifyJWT, getMine);

// Create request (active users only)
router.post("/", verifyJWT, checkActiveUser, create);

// Admin & volunteer list all requests
router.get("/", verifyJWT, requireRole("admin", "volunteer"), getAll);

// Single request details (private)
router.get("/:id", verifyJWT, getById);

// Donate action (pending -> inprogress, active users only)
router.patch("/:id/donate", verifyJWT, checkActiveUser, donate);

// Status transition (inprogress -> done | canceled; owner, admin, or volunteer)
router.patch("/:id/status", verifyJWT, changeStatus);

// Edit / delete (admin or owner only; volunteers rejected in service)
router.patch("/:id", verifyJWT, update);
router.delete("/:id", verifyJWT, remove);

export default router;
