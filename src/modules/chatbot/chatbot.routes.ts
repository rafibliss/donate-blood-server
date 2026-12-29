import { Router } from "express";
import { handleChat } from "./chatbot.controller.js";

const router = Router();

// Public AI blood donation assistant
router.post("/", handleChat);

export default router;
