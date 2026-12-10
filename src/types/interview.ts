export type ActiveTab = "chat" | "report" | "history" | "prompt";

export type ChatMode =
  | "Interview"
  | "Assistant"
  | "Creative"
  | "Coding"
  | "Learning"
  | "Projects";

export type LanguageCode =
  | "auto"
  | "en-US"
  | "hi-IN"
  | "ur-PK"
  | "ja-JP"
  | "zh-CN";

export type ThemeMode = "light" | "dark";

export type ExperienceLevel = "Junior" | "Mid-Level" | "Senior" | "Staff";

export type InterviewStyle =
  | "Mixed"
  | "Technical"
  | "Behavioral (STAR)"
  | "System Design";

export interface InterviewConfig {
  role: string;
  level: ExperienceLevel;
  style: InterviewStyle;
  totalQuestions: number;
  jobDescription: string;
  language?: LanguageCode;
}

export type TurnVerdict = "Strong" | "Solid" | "Needs Detail";

export interface TurnFeedback {
  score: number;
  clarityScore: number;
  technicalDepthScore: number;
  structureScore: number;
  verdict: TurnVerdict;
  strengths: string[];
  improvements: string[];
  sampleUpgrade: string;
}

export interface ChatMessage {
  id: string;
  sender: "interviewer" | "candidate";
  text: string;
  timestamp: string;
  mode?: ChatMode;
  questionNumber?: number;
  questionTopic?: string;
  hint?: string;
  feedback?: TurnFeedback;
}

export interface CompletedTurn {
  questionNumber: number;
  topic: string;
  question: string;
  answer: string;
  feedback: TurnFeedback;
}

export type HireRecommendation =
  | "Strong Hire"
  | "Lean Hire"
  | "Borderline"
  | "Needs Practice";

export interface DebriefReport {
  overallScore: number;
  recommendation: HireRecommendation;
  executiveSummary: string;
  categoryScores: {
    communication: number;
    technicalOrRoleDepth: number;
    problemSolving: number;
    structureAndConciseness: number;
  };
  topStrengths: string[];
  priorityImprovements: string[];
  practicePlan: string[];
}

export interface SavedSession {
  id: string;
  createdAt: string;
  config: InterviewConfig;
  messages: ChatMessage[];
  turns: CompletedTurn[];
  debrief: DebriefReport | null;
  elapsedSeconds: number;
}
