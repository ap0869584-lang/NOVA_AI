import type { ChatMode, LanguageCode } from "../types/chat";

export const CHAT_MODES: { id: ChatMode; label: string; description: string }[] = [
  { id: "Assistant", label: "Assistant", description: "Clear answers & daily help" },
  { id: "Coding", label: "Coding", description: "Code, debug & architecture" },
  { id: "Creative", label: "Creative", description: "Ideas, writing & brainstorming" },
  { id: "Learning", label: "Learning", description: "Step-by-step explanations" },
  { id: "Projects", label: "Projects", description: "Roadmaps & launch plans" },
  { id: "Interview Coach", label: "Interview Coach", description: "Mock interviews & feedback" },
];

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: "auto", label: "Auto Detect" },
  { code: "en-US", label: "English" },
  { code: "hi-IN", label: "Hindi" },
  { code: "ur-PK", label: "Urdu" },
  { code: "ja-JP", label: "Japanese" },
  { code: "zh-CN", label: "Chinese" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
];

export interface SuggestedPrompt {
  title: string;
  subtitle: string;
  mode: ChatMode;
  prompt: string;
}

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    title: "Generate Creative Ideas",
    subtitle: "Brainstorm unique product concepts, taglines, or stories.",
    mode: "Creative",
    prompt: "Give me 5 original AI web app project ideas that solve real everyday problems.",
  },
  {
    title: "Help With Coding",
    subtitle: "Write clean TypeScript, debug tricky bugs, or review architecture.",
    mode: "Coding",
    prompt: "Explain how debouncing works in JavaScript with a clean React hook example.",
  },
  {
    title: "Practice Mock Interview",
    subtitle: "Run a realistic interview question with instant score and feedback.",
    mode: "Interview Coach",
    prompt: "Start a Senior Frontend Engineer mock interview. Ask me Question 1 now.",
  },
  {
    title: "Build a Project Roadmap",
    subtitle: "Turn a raw idea into technical architecture and launch milestones.",
    mode: "Projects",
    prompt: "Design a clear 4-week technical roadmap for a real-time smart parking finder app.",
  },
];
