import type {
  ChatMode,
  ExperienceLevel,
  InterviewConfig,
  InterviewStyle,
  LanguageCode,
} from "../types/interview";

export const INTERVIEWER_AVATAR_URL = "/src/assets/images/avatar_interviewer_1796302764351.jpg";

export const PRESET_ROLES = [
  "Frontend Engineer",
  "Backend / Systems Engineer",
  "Full-Stack Developer",
  "Product Manager",
  "Data Scientist",
  "Engineering Manager",
  "UX / Product Designer",
];

export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  "Junior",
  "Mid-Level",
  "Senior",
  "Staff",
];

export const INTERVIEW_STYLES: InterviewStyle[] = [
  "Mixed",
  "Technical",
  "Behavioral (STAR)",
  "System Design",
];

export const QUESTION_COUNTS = [3, 5, 7];

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: "auto", label: "Auto Detect" },
  { code: "en-US", label: "English" },
  { code: "hi-IN", label: "Hindi" },
  { code: "ur-PK", label: "Urdu" },
  { code: "ja-JP", label: "Japanese" },
  { code: "zh-CN", label: "Chinese" },
];

export const CHAT_MODES: { id: ChatMode; label: string; hint: string }[] = [
  { id: "Interview", label: "Mock Interview", hint: "Scored Q&A with rubric feedback" },
  { id: "Assistant", label: "Assistant", hint: "General career & prep questions" },
  { id: "Coding", label: "Coding", hint: "Code walkthroughs & debugging" },
  { id: "Learning", label: "Learning", hint: "Step-by-step concept explanations" },
  { id: "Projects", label: "Projects", hint: "Architecture & portfolio roadmaps" },
  { id: "Creative", label: "Creative", hint: "Brainstorming & storytelling" },
];

export const DEFAULT_CONFIG: InterviewConfig = {
  role: "Frontend Engineer",
  level: "Senior",
  style: "Mixed",
  totalQuestions: 5,
  jobDescription: "",
  language: "auto",
};

export function buildSystemPromptForAIStudio(config: InterviewConfig): string {
  const jdLine = config.jobDescription.trim()
    ? `\nTarget Job Description Context:\n${config.jobDescription.trim()}\n`
    : "";

  return `You are Alex Mercer, a senior hiring manager and structured mock interviewer.
Conduct a ${config.totalQuestions}-question mock interview in a conversational chatbox format for a ${config.level} ${config.role} candidate (${config.style} focus).${jdLine}

Interview Protocol:
1. Open with a brief 2-sentence welcome and ask Question 1 immediately. Ask only ONE question per turn.
2. After each candidate response, provide concise inline feedback before moving on:
   - Score (1-10) across Clarity, Depth, and Structure
   - 1-2 specific strengths from what they actually said
   - 1-2 actionable improvements or missing trade-offs
   - A short example of stronger phrasing
3. Transition naturally into a tailored follow-up or the next distinct topic (Question N of ${config.totalQuestions}).
4. After the final question, deliver a structured Hiring Debrief: Overall Score (0-100), Recommendation (Strong Hire / Lean Hire / Borderline / Needs Practice), Executive Summary, Top 3 Strengths, Priority Gaps, and a 3-step Practice Plan.`;
}

export function buildAppPromptForAIStudio(config: InterviewConfig): string {
  return `Build an interactive AI Interview Chatbot web application in Google AI Studio using React, Express, and the @google/genai SDK (server-side Gemini API calls).

Core Experience:
- Make the main workspace a responsive two-column chatbox interface with Light & Dark themes:
  1. Left configuration & history rail: Role selector (${config.role}, Product Manager, Backend, Custom), Experience Level (${config.level}), Interview Style (${config.style}), Question Count (${config.totalQuestions}), optional Job Description context, searchable saved conversations, and a live session timer/progress tracker.
  2. Center Chatbox stage: Conversational thread supporting both Scored Mock Interviews and freeform Assistant/Coding/Learning/Projects modes, inline per-answer rubric critiques (Score out of 10, Clarity/Depth/Structure ratings, Strengths, Improvements, and a Stronger Phrasing rewrite), multi-language selection, spoken TTS replies, and voice-to-text microphone input.
  3. Rubric Report & Debrief view: Synthesizes completed answers into a hiring committee scorecard (0-100 overall score, Hire Recommendation, category breakdowns, and actionable practice plan) with Markdown export.`;
}
