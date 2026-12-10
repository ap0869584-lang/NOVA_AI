import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = "gemini-4-hydrogen";

const ALLOWED_BINARY_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

interface IncomingAttachment {
  name: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
}

interface IncomingHistoryItem {
  role: "user" | "assistant";
  text: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function resolveLanguageInstruction(languageCode?: string): string {
  const map: Record<string, string> = {
    "en-US": "English",
    "hi-IN": "Hindi",
    "ur-PK": "Urdu",
    "ja-JP": "Japanese",
    "zh-CN": "Simplified Chinese",
    "es-ES": "Spanish",
    "fr-FR": "French",
  };
  if (!languageCode || languageCode === "auto") {
    return "Respond in the same language the user uses (default to English if ambiguous).";
  }
  const label = map[languageCode] || languageCode;
  return `Respond in ${label}.`;
}

function getSystemInstruction(mode: string, language: string): string {
  const modeMap: Record<string, string> = {
    Assistant:
      "You are Nova AI, a sharp, helpful, and thoughtful smart assistant. Provide accurate, well-structured answers using clean Markdown formatting when helpful.",
    Creative:
      "You are Nova AI in Creative mode. Generate original ideas, compelling writing, stories, and fresh perspectives with clarity.",
    Coding:
      "You are Nova AI in Coding mode, acting as a senior software engineer. Write clean, bug-free, idiomatic code with fenced language blocks and explain key trade-offs concisely.",
    Learning:
      "You are Nova AI in Learning mode, acting as a clear tutor. Break complex concepts down step-by-step with intuitive examples.",
    Projects:
      "You are Nova AI in Projects mode, acting as a technical architect. Deliver actionable roadmaps, system architecture recommendations, and prioritized milestones.",
    "Interview Coach":
      "You are Nova AI in Interview Coach mode. Conduct structured mock interviews one question at a time, score answers out of 10 with strengths and improvements, or review uploaded resumes/prep notes.",
  };

  const base = modeMap[mode] || modeMap.Assistant;
  return `${base} ${resolveLanguageInstruction(language)}`;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === "MISSING_API_KEY") {
    return {
      status: 500,
      message:
        "Gemini API key is not configured yet. Please check Settings > Secrets in AI Studio.",
    };
  }

  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("permission_denied") ||
    lower.includes("403")
  ) {
    return {
      status: 403,
      message:
        "The Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return {
      status: 429,
      message:
        "Rate limit reached on the Gemini API. Please wait a moment and try again.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: `Requested Gemini model (${MODEL_NAME}) was not found.`,
    };
  }

  return {
    status: 502,
    message: rawMessage || "Failed to reach the Nova AI service.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/chat/stream", async (req: Request, res: Response) => {
    const message = sanitizeText(req.body?.message, 12000);
    const mode = sanitizeText(req.body?.mode, 40) || "Assistant";
    const language = sanitizeText(req.body?.language, 24) || "auto";
    const rawHistory: unknown[] = Array.isArray(req.body?.history)
      ? req.body.history
      : [];
    const rawAttachments: unknown[] = Array.isArray(req.body?.attachments)
      ? req.body.attachments
      : [];

    if (!message && rawAttachments.length === 0) {
      res.status(400).json({ error: "Please provide a message or attachment." });
      return;
    }

    const historyContents: { role: string; parts: { text: string }[] }[] =
      rawHistory
        .slice(-14)
        .map((item: unknown) => {
          const m = (item && typeof item === "object"
            ? item
            : {}) as Partial<IncomingHistoryItem>;
          const text = sanitizeText(m.text, 4000);
          if (!text) return null;
          return {
            role: m.role === "user" ? "user" : "model",
            parts: [{ text }],
          };
        })
        .filter(
          (x): x is { role: string; parts: { text: string }[] } => x !== null
        );

    const userParts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    for (const rawAtt of rawAttachments.slice(0, 3)) {
      const att = (rawAtt && typeof rawAtt === "object"
        ? rawAtt
        : {}) as Partial<IncomingAttachment>;
      const name = sanitizeText(att.name, 140) || "file";
      const mimeType = sanitizeText(att.mimeType, 100);

      if (att.base64Data && ALLOWED_BINARY_MIMES.has(mimeType)) {
        const cleanB64 = String(att.base64Data).slice(0, 7_000_000);
        userParts.push({
          inlineData: {
            mimeType,
            data: cleanB64,
          },
        });
      } else if (att.textContent) {
        const snippet = sanitizeText(att.textContent, 20000);
        userParts.push({
          text: `Attached document (${name}):\n\`\`\`\n${snippet}\n\`\`\``,
        });
      }
    }

    userParts.push({
      text: message || "Please analyze the attached file(s).",
    });

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const ai = getGeminiClient();
      const stream = await ai.models.generateContentStream({
        model: MODEL_NAME,
        contents: [
          ...historyContents,
          { role: "user", parts: userParts },
        ],
        config: {
          systemInstruction: getSystemInstruction(mode, language),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      for await (const chunk of stream) {
        const textChunk = chunk.text;
        if (textChunk) {
          sendEvent({ chunk: textChunk });
        }
      }

      sendEvent({ done: true });
      res.end();
    } catch (err) {
      const { message: errMsg } = formatGeminiError(err);
      sendEvent({ error: errMsg });
      res.end();
    }
  });

  app.post("/api/chat/summarize", async (req: Request, res: Response) => {
    try {
      const language = sanitizeText(req.body?.language, 24) || "auto";
      const rawMessages: unknown[] = Array.isArray(req.body?.messages)
        ? req.body.messages
        : [];

      const transcript = rawMessages
        .slice(-30)
        .map((item: unknown) => {
          const m = (item && typeof item === "object"
            ? item
            : {}) as Partial<IncomingHistoryItem>;
          const text = sanitizeText(m.text, 2500);
          if (!text) return "";
          const speaker = m.role === "user" ? "User" : "Nova AI";
          return `${speaker}: ${text}`;
        })
        .filter(Boolean)
        .join("\n\n");

      if (!transcript) {
        res.status(400).json({ error: "No conversation messages to summarize yet." });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Summarize the following conversation clearly and concisely.\n\nTranscript:\n${transcript}`,
        config: {
          systemInstruction: `You synthesize conversations into crisp, useful summaries. ${resolveLanguageInstruction(language)}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              overview: { type: Type.STRING },
              keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
              actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["title", "overview", "keyTakeaways", "actionItems"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({
        title: String(parsed.title || "Conversation Summary"),
        overview: String(parsed.overview || ""),
        keyTakeaways: Array.isArray(parsed.keyTakeaways)
          ? parsed.keyTakeaways.slice(0, 5)
          : [],
        actionItems: Array.isArray(parsed.actionItems)
          ? parsed.actionItems.slice(0, 5)
          : [],
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Nova AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
