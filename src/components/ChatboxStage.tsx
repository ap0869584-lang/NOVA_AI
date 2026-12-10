import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  AlertCircle,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  CHAT_MODES,
  INTERVIEWER_AVATAR_URL,
  LANGUAGE_OPTIONS,
} from "../data/presets";
import type {
  ChatMessage,
  ChatMode,
  InterviewConfig,
  LanguageCode,
  TurnFeedback,
} from "../types/interview";

interface ChatboxStageProps {
  config: InterviewConfig;
  chatMode: ChatMode;
  onChangeChatMode: (mode: ChatMode) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  speakReplies: boolean;
  onToggleSpeakReplies: () => void;
  onSpeakText: (text: string) => void;
  messages: ChatMessage[];
  sessionStarted: boolean;
  sessionCompleted: boolean;
  currentQuestionNumber: number;
  currentTopic: string;
  currentHint: string;
  isBusy: boolean;
  busyLabel: string;
  errorMessage: string | null;
  onDismissError: () => void;
  onStartInterview: () => void;
  onSendMessage: (text: string) => void;
  onSkipQuestion: () => void;
  onOpenReport: () => void;
  onQuickPresetStart: (role: string, style: InterviewConfig["style"]) => void;
  onQuickFreeformPrompt: (mode: ChatMode, prompt: string) => void;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<
    ArrayLike<{ transcript: string }> & { isFinal?: boolean }
  >;
}

function getSpeechRecognitionConstructor():
  | (new () => SpeechRecognitionInstance)
  | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as Record<string, unknown>;
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  return typeof Ctor === "function"
    ? (Ctor as new () => SpeechRecognitionInstance)
    : null;
}

function InterviewerAvatar() {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        aria-hidden="true"
        className="w-9 h-9 rounded-full bg-slate-900 dark:bg-teal-700 text-white flex items-center justify-center text-xs font-semibold shrink-0"
      >
        AM
      </div>
    );
  }

  return (
    <img
      src={INTERVIEWER_AVATAR_URL}
      alt="Alex Mercer, Mock Interviewer"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
    />
  );
}

function FeedbackCard({ feedback }: { feedback: TurnFeedback }) {
  const [expanded, setExpanded] = useState(true);

  const verdictDisplay =
    feedback.verdict === "Strong"
      ? {
          icon: CheckCircle2,
          colorClass: "text-emerald-700 dark:text-emerald-400",
          label: "Strong Answer",
        }
      : feedback.verdict === "Solid"
        ? {
            icon: CheckCircle2,
            colorClass: "text-amber-700 dark:text-amber-400",
            label: "Solid Answer",
          }
        : {
            icon: AlertCircle,
            colorClass: "text-rose-700 dark:text-rose-400",
            label: "Needs More Detail",
          };

  const VerdictIcon = verdictDisplay.icon;

  return (
    <div className="mt-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-slate-800 dark:text-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <VerdictIcon className={`w-4 h-4 ${verdictDisplay.colorClass}`} />
          <span className={verdictDisplay.colorClass}>{verdictDisplay.label}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
            Score {feedback.score}/10
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>Clarity {feedback.clarityScore}/10</span>
          <span aria-hidden="true">·</span>
          <span>Depth {feedback.technicalDepthScore}/10</span>
          <span aria-hidden="true">·</span>
          <span>Structure {feedback.structureScore}/10</span>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? "Collapse feedback details" : "Expand feedback details"}
            className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded cursor-pointer"
          >
            {expanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
              What worked
            </div>
            <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
              {feedback.strengths.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
              To sharpen
            </div>
            <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
              {feedback.improvements.map((imp, idx) => (
                <li key={idx}>{imp}</li>
              ))}
            </ul>
          </div>

          {feedback.sampleUpgrade && (
            <div className="md:col-span-2 pt-2 border-t border-slate-200/70 dark:border-slate-700">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Stronger phrasing:{" "}
              </span>
              <span className="text-slate-600 dark:text-slate-300">
                {feedback.sampleUpgrade}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ChatboxStage({
  config,
  chatMode,
  onChangeChatMode,
  language,
  onChangeLanguage,
  speakReplies,
  onToggleSpeakReplies,
  onSpeakText,
  messages,
  sessionStarted,
  sessionCompleted,
  currentQuestionNumber,
  currentTopic,
  currentHint,
  isBusy,
  busyLabel,
  errorMessage,
  onDismissError,
  onStartInterview,
  onSendMessage,
  onSkipQuestion,
  onOpenReport,
  onQuickPresetStart,
  onQuickFreeformPrompt,
}: ChatboxStageProps) {
  const [draft, setDraft] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported = Boolean(getSpeechRecognitionConstructor());
  const isInterviewMode = chatMode === "Interview";
  const canTypeInCurrentMode = isInterviewMode
    ? sessionStarted && !sessionCompleted
    : true;

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isBusy]);

  useEffect(() => {
    setShowHint(false);
  }, [currentQuestionNumber, sessionStarted]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  function handleAutoResize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }

  function submitDraft() {
    const trimmed = draft.trim();
    if (!trimmed || isBusy || !canTypeInCurrentMode) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setVoiceStatus("");
    }
    onSendMessage(trimmed);
    setDraft("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submitDraft();
    }
  }

  function toggleVoiceInput() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setVoiceStatus("");
      return;
    }

    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) return;

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const recognition = new Ctor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang =
      language === "auto"
        ? typeof navigator !== "undefined"
          ? navigator.language || "en-US"
          : "en-US"
        : language;

    const baseDraft = draft.trim();
    let finalTranscript = "";

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceStatus("Listening... speak clearly into your microphone");
    };

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript || "";
        if (result?.isFinal) {
          finalTranscript += `${transcript} `;
        } else {
          interim += transcript;
        }
      }
      const combined = [baseDraft, finalTranscript.trim(), interim.trim()]
        .filter(Boolean)
        .join(" ");
      setDraft(combined);
      if (textareaRef.current) {
        handleAutoResize(textareaRef.current);
      }
    };

    recognition.onerror = (ev) => {
      setIsListening(false);
      const code = ev?.error || "";
      if (code === "not-allowed") {
        setVoiceStatus("Microphone permission blocked in browser.");
      } else if (code === "no-speech") {
        setVoiceStatus("No speech detected. Try again.");
      } else {
        setVoiceStatus("");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setVoiceStatus("");
    };

    recognitionRef.current = recognition;
    recognition.start();
  }

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;
  const showWelcome = messages.length === 0 && !sessionStarted;

  return (
    <section
      aria-label="Mock interview chatbox"
      className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col h-[calc(100vh-110px)] min-h-[580px] max-h-[880px]"
    >
      {/* Chatbox Sub-Header */}
      <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <InterviewerAvatar />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              Alex Mercer
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span>{config.level}</span>
              <span>{config.role || "Custom Role"}</span>
              <span aria-hidden="true">·</span>
              <span>{isInterviewMode ? config.style : `${chatMode} Mode`}</span>
              {sessionStarted && isInterviewMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {sessionCompleted
                      ? "Interview complete"
                      : `Question ${currentQuestionNumber} of ${config.totalQuestions}`}
                  </span>
                  {currentTopic && !sessionCompleted && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{currentTopic}</span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="chat-lang" className="sr-only">
            Language
          </label>
          <select
            id="chat-lang"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="h-8 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleSpeakReplies}
            title={speakReplies ? "Turn off spoken replies" : "Speak AI replies aloud"}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              speakReplies
                ? "bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300"
                : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {speakReplies ? (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Voice On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Voice Off</span>
              </>
            )}
          </button>

          {sessionStarted && !sessionCompleted && currentHint && isInterviewMode && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              {showHint ? "Hide Hint" : "Hint"}
            </button>
          )}
        </div>
      </div>

      {/* Optional Hint Strip */}
      {showHint && currentHint && !sessionCompleted && isInterviewMode && (
        <div className="px-5 py-2.5 bg-amber-50/70 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 flex items-start justify-between gap-3">
          <div>
            <span className="font-semibold">Interviewer Hint: </span>
            <span>{currentHint}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowHint(false)}
            aria-label="Dismiss hint"
            className="text-amber-700 dark:text-amber-300 hover:text-amber-950 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="px-5 py-3 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-200 dark:border-rose-900 text-xs text-rose-900 dark:text-rose-200 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="text-rose-700 dark:text-rose-300 hover:text-rose-950 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Chat Messages Feed */}
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
        {showWelcome ? (
          <div className="max-w-2xl mx-auto py-4">
            <div className="flex items-center gap-3.5 mb-5">
              <InterviewerAvatar />
              <div>
                <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
                  Mock Interview &amp; Career Prep Chatbox
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Scored Mock Interviews · Instant Rubric Critiques · Voice Input &amp; Spoken Replies
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              Start a structured mock interview for turn-by-turn scores out of 10 and
              a full hiring committee debrief, or switch tabs below to ask freeform
              coding, concept, or project architecture questions.
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-8">
              <button
                type="button"
                disabled={isBusy || !config.role.trim()}
                onClick={onStartInterview}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Preparing Question 1...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Start {config.level} {config.role || "Role"} Interview
                  </>
                )}
              </button>
            </div>

            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                  Launch a focused interview track
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      role: "Frontend Engineer",
                      style: "Technical" as const,
                      sub: "React, performance, state",
                    },
                    {
                      role: "Product Manager",
                      style: "Behavioral (STAR)" as const,
                      sub: "Prioritization & leadership",
                    },
                    {
                      role: "Backend / Systems Engineer",
                      style: "System Design" as const,
                      sub: "Scale, latency, reliability",
                    },
                  ].map((preset) => (
                    <button
                      key={preset.role}
                      type="button"
                      disabled={isBusy}
                      onClick={() => onQuickPresetStart(preset.role, preset.style)}
                      className="text-left p-3 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {preset.role}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {preset.style} · {preset.sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                  Or ask a quick prep question directly
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      mode: "Coding" as ChatMode,
                      title: "Help With Coding",
                      desc: "Walk through algorithms, refactoring, or debugging trade-offs.",
                      prompt:
                        "Walk me through the best way to explain time and space complexity for sliding window problems in an interview.",
                    },
                    {
                      mode: "Learning" as ChatMode,
                      title: "Explain Any Topic",
                      desc: "Break down system architecture, databases, or ML concepts clearly.",
                      prompt:
                        "Explain eventual consistency vs strong consistency with a real-world system design example.",
                    },
                    {
                      mode: "Projects" as ChatMode,
                      title: "Plan a Portfolio Project",
                      desc: "Structure technical roadmaps, feature milestones, and talking points.",
                      prompt:
                        "Give me a crisp technical architecture and interview talking points for a real-time collaborative notes app.",
                    },
                    {
                      mode: "Creative" as ChatMode,
                      title: "Sharpen Your Story",
                      desc: "Brainstorm stronger hooks for behavioral STAR answers.",
                      prompt:
                        "Help me turn a project failure into a strong STAR behavioral answer showing ownership.",
                    },
                  ].map((card) => (
                    <button
                      key={card.title}
                      type="button"
                      disabled={isBusy}
                      onClick={() => onQuickFreeformPrompt(card.mode, card.prompt)}
                      className="text-left p-3 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {card.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {card.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isCandidate = msg.sender === "candidate";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isCandidate ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`flex items-baseline gap-2 mb-1.5 text-xs text-slate-500 dark:text-slate-400 ${
                      isCandidate ? "flex-row-reverse" : ""
                    }`}
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {isCandidate ? "You" : "Alex Mercer"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    {msg.mode && msg.mode !== "Interview" && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{msg.mode}</span>
                      </>
                    )}
                    {msg.questionNumber && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Q{msg.questionNumber}
                          {msg.questionTopic ? ` · ${msg.questionTopic}` : ""}
                        </span>
                      </>
                    )}
                  </div>

                  <div
                    className={`max-w-[85%] sm:max-w-[78%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isCandidate
                        ? "bg-slate-900 dark:bg-teal-700 text-white"
                        : "bg-slate-100/80 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700"
                    }`}
                  >
                    {msg.text}

                    {!isCandidate && (
                      <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/80 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => onSpeakText(msg.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Listen
                        </button>
                      </div>
                    )}
                  </div>

                  {msg.feedback && (
                    <div className="w-full max-w-[92%] sm:max-w-[86%]">
                      <FeedbackCard feedback={msg.feedback} />
                    </div>
                  )}
                </div>
              );
            })}

            {isBusy && (
              <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 py-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-700 dark:text-teal-400" />
                <span>{busyLabel || "Thinking..."}</span>
              </div>
            )}

            {sessionCompleted && !isBusy && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  All {config.totalQuestions} questions completed. Your full hiring
                  debrief is ready.
                </div>
                <button
                  type="button"
                  onClick={onOpenReport}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileCheck2 className="w-4 h-4" />
                  Open Rubric &amp; Final Debrief
                </button>
              </div>
            )}

            <div ref={feedEndRef} />
          </>
        )}
      </div>

      {/* Bottom Mode Switcher & Input Composer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/80 rounded-b-xl space-y-2.5">
        <div
          role="tablist"
          aria-label="Chat mode"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {CHAT_MODES.map((m) => {
            const active = chatMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                title={m.hint}
                onClick={() => onChangeChatMode(m.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-teal-600 dark:border-teal-500"
                    : "bg-transparent text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {voiceStatus && (
          <div className="text-xs font-medium text-teal-700 dark:text-teal-400 px-1">
            {voiceStatus}
          </div>
        )}

        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 focus-within:ring-2 focus-within:ring-teal-600 focus-within:border-teal-600 transition-shadow">
          <textarea
            ref={textareaRef}
            rows={2}
            disabled={!canTypeInCurrentMode || isBusy}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              handleAutoResize(e.target);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              !isInterviewMode
                ? `Ask anything in ${chatMode} mode (Enter to send, Shift+Enter for new line)...`
                : !sessionStarted
                  ? "Click Start Mock Interview above, or switch to Assistant/Coding mode below..."
                  : sessionCompleted
                    ? "Interview finished. Switch to Assistant/Coding mode to keep chatting, or view your Rubric."
                    : "Type your answer here (Enter to send, Shift+Enter for new line)..."
            }
            className="w-full px-2 py-1 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-transparent focus:outline-none resize-none max-h-[200px] disabled:opacity-60"
          />

          <div className="flex items-center justify-between gap-3 pt-2 mt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              {speechSupported && (
                <button
                  type="button"
                  disabled={!canTypeInCurrentMode || isBusy}
                  onClick={toggleVoiceInput}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                    isListening
                      ? "bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-3.5 h-3.5" />
                      Stop Dictation
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      Voice Answer
                    </>
                  )}
                </button>
              )}

              <span className="text-xs text-slate-400 dark:text-slate-500 font-mono tabular-nums px-1">
                {wordCount} {wordCount === 1 ? "word" : "words"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isInterviewMode && sessionStarted && !sessionCompleted && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onSkipQuestion}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Skip
                </button>
              )}

              <button
                type="button"
                disabled={!canTypeInCurrentMode || isBusy || !draft.trim()}
                onClick={submitDraft}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
              >
                <span>{isInterviewMode ? "Send Answer" : "Send"}</span>
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
