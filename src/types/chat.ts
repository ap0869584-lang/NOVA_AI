export type ChatMode =
  | "Assistant"
  | "Creative"
  | "Coding"
  | "Learning"
  | "Projects"
  | "Interview Coach";

export type LanguageCode =
  | "auto"
  | "en-US"
  | "hi-IN"
  | "ur-PK"
  | "ja-JP"
  | "zh-CN"
  | "es-ES"
  | "fr-FR";

export type ThemeMode = "dark" | "light";

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: "image" | "document";
  previewUrl?: string;
  base64Data?: string;
  textContent?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  mode?: ChatMode;
  attachments?: ChatAttachment[];
}

export interface ConversationSummary {
  title: string;
  overview: string;
  keyTakeaways: string[];
  actionItems: string[];
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  mode: ChatMode;
  messages: ChatMessage[];
  summary: ConversationSummary | null;
}
