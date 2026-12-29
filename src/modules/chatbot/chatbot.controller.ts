import type { Request, Response } from "express";
import {
  generateChatbotReply,
  type ChatMessage,
} from "./chatbot.service.js";

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_ITEMS = 10;

function sanitizeHistory(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .slice(-MAX_HISTORY_ITEMS)
    .filter(
      (item): item is { role: unknown; text: unknown } =>
        Boolean(item) && typeof item === "object"
    )
    .map((item) => {
      const role = item.role === "model" ? "model" : "user";
      const text = typeof item.text === "string" ? item.text.trim() : "";
      return { role, text };
    })
    .filter((item): item is ChatMessage => item.text.length > 0)
    .map((item) => ({
      role: item.role,
      text: item.text.slice(0, MAX_MESSAGE_LENGTH),
    }));
}

export async function handleChat(req: Request, res: Response): Promise<void> {
  try {
    const rawMessage = req.body?.message;
    if (typeof rawMessage !== "string" || !rawMessage.trim()) {
      res.status(400).json({
        success: false,
        message: "Message is required and must be a non-empty string.",
      });
      return;
    }

    const message = rawMessage.trim();
    if (message.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({
        success: false,
        message: `Message must not exceed ${MAX_MESSAGE_LENGTH} characters.`,
      });
      return;
    }

    const history = sanitizeHistory(req.body?.history);
    const reply = await generateChatbotReply(message, history);

    res.status(200).json({
      success: true,
      data: { reply },
    });
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : String(err);
    const isMissingKey = rawMessage.includes("GEMINI_API_KEY");
    const status = isMissingKey ? 503 : 500;
    const friendlyMessage = isMissingKey
      ? "The assistant is temporarily unavailable. Please try again later."
      : "Sorry, I could not respond right now. Please try again in a moment.";

    console.error("[chatbot] error:", rawMessage);
    res.status(status).json({
      success: false,
      message: friendlyMessage,
    });
  }
}
