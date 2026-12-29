import { GoogleGenAI } from "@google/genai";

export interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const MAX_HISTORY_MESSAGES = 10;

const SYSTEM_INSTRUCTION = `You are a helpful Blood Donation Assistant.
Answer questions clearly and concisely about:
- Donor eligibility (general guidelines)
- Preparation before donating blood
- The blood donation process
- Aftercare and recovery

Rules:
- Keep replies short, clear, and easy to understand (a few concise sentences or brief bullet points).
- Stay focused on blood donation topics; politely redirect unrelated questions back to blood donation.
- Always remind users to consult a healthcare professional for personal medical advice, especially regarding medications, illnesses, recent surgeries, or eligibility edge cases.`;

let aiClient: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Chatbot service is not configured (missing GEMINI_API_KEY).");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

export async function generateChatbotReply(
  message: string,
  history: ChatMessage[] = []
): Promise<string> {
  const client = getClient();

  const recentHistory = history.slice(-MAX_HISTORY_MESSAGES).map((entry) => ({
    role: entry.role,
    parts: [{ text: entry.text }],
  }));

  const contents = [
    ...recentHistory,
    {
      role: "user" as const,
      parts: [{ text: message }],
    },
  ];

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  const response = await client.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  });

  const reply = response.text?.trim();
  if (!reply) {
    throw new Error("Empty response received from the AI assistant.");
  }

  return reply;
}
