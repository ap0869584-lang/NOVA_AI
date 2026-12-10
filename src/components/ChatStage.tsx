import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  Eraser,
  FileText,
  Loader2,
  Menu,
  Mic,
  MicOff,
  Paperclip,
  RefreshCw,
  Square,
  SquarePen,
  Sparkles,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  CHAT_MODES,
  LANGUAGE_OPTIONS,
  SUGGESTED_PROMPTS,
} from "../data/novaPresets";
import type {
  ChatAttachment,
  ChatMessage,
  ChatMode,
  ConversationSummary,
  LanguageCode,
} from "../types/chat";
import { MarkdownMessage } from "./MarkdownMessage";
import { NovaLogo } from "./NovaLogo";

interface ChatStageProps {
  onOpenSidebar: () => void;
  messages: ChatMessage[];
  mode: ChatMode;
  onChangeMode: (mode: ChatMode) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  speakReplies: boolean;
  onToggleSpeakReplies: () => void;
  onSpeakText: (text: string) => void;
  isStreaming: boolean;
  isSummarizing: boolean;
  summary: ConversationSummary | null;
  errorMessage: string | null;
  onDismissError: () => void;
  onSendMessage: (text: string, attachments: ChatAttachment[]) => void;
  onStopStreaming: () => void;
  onRegenerateMessage: (assistantMessageId: string) => void;
  onDeleteMessage: (messageId: string) => void;
  onClearChat: () => void;
  onNewChat: () => void;
  onGenerateSummary: () => void;
  onCloseSummary: () => void;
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
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
}

const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
const TEXT_MIME_PREFIXES = ["text/"];
const TEXT_EXTENSIONS = [
  ".txt",
  ".md",
  ".csv",
  ".json",
  ".js",
  ".ts",
  ".tsx",
  ".jsx",
  ".py",
  ".html",
  ".css",
];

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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export function ChatStage({
  onOpenSidebar,
  messages,
  mode,
  onChangeMode,
  language,
  onChangeLanguage,
  speakReplies,
  onToggleSpeakReplies,
  onSpeakText,
  isStreaming,
  isSummarizing,
  summary,
  errorMessage,
  onDismissError,
  onSendMessage,
  onStopStreaming,
  onRegenerateMessage,
  onDeleteMessage,
  onClearChat,
  onNewChat,
  onGenerateSummary,
  onCloseSummary,
}: ChatStageProps) {
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported = Boolean(getSpeechRecognitionConstructor());

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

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
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    setLocalError(null);
    const remainingSlots = Math.max(0, 3 - attachments.length);
    if (remainingSlots === 0) {
      setLocalError("You can attach up to 3 files per message.");
      return;
    }

    const nextItems: ChatAttachment[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setLocalError(`${file.name} exceeds the 4 MB size limit.`);
        continue;
      }

      const lowerName = file.name.toLowerCase();
      const isImage = file.type.startsWith("image/");
      const isPdf = file.type === "application/pdf" || lowerName.endsWith(".pdf");
      const isText =
        TEXT_MIME_PREFIXES.some((p) => file.type.startsWith(p)) ||
        file.type === "application/json" ||
        TEXT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

      if (!isImage && !isPdf && !isText) {
        setLocalError(
          `${file.name} is not a supported image or document format (PNG, JPG, WEBP, GIF, PDF, TXT, MD, CSV, JSON, code).`
        );
        continue;
      }

      if (isImage) {
        const base64Data = await readFileAsBase64(file);
        nextItems.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: file.type || "image/png",
          sizeBytes: file.size,
          kind: "image",
          previewUrl: `data:${file.type || "image/png"};base64,${base64Data}`,
          base64Data,
        });
      } else if (isPdf) {
        const base64Data = await readFileAsBase64(file);
        nextItems.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: "application/pdf",
          sizeBytes: file.size,
          kind: "document",
          base64Data,
        });
      } else {
        const textContent = await file.text();
        nextItems.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: file.type || "text/plain",
          sizeBytes: file.size,
          kind: "document",
          textContent: textContent.slice(0, 20000),
        });
      }
    }

    if (nextItems.length > 0) {
      setAttachments((prev) => [...prev, ...nextItems].slice(0, 3));
    }
  }

  function submitDraft() {
    if (isStreaming) return;
    const trimmed = draft.trim();
    if (!trimmed && attachments.length === 0) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setVoiceStatus("");
    }

    onSendMessage(trimmed, attachments);
    setDraft("");
    setAttachments([]);
    setLocalError(null);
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
    if (!Ctor) {
      setLocalError("Voice input requires Chrome, Edge, or Safari.");
      return;
    }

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
      setVoiceStatus("Listening... speak now");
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
        setVoiceStatus("Microphone permission blocked in your browser.");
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

  function copyMessage(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 1800);
  }

  function copySummaryText() {
    if (!summary) return;
    const text = [
      summary.title,
      "",
      summary.overview,
      "",
      "Key Takeaways:",
      ...summary.keyTakeaways.map((t) => `- ${t}`),
      "",
      "Action Items:",
      ...summary.actionItems.map((a) => `- ${a}`),
    ].join("\n");
    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 1800);
  }

  const activeError = localError || errorMessage;

  return (
    <div className="flex-1 min-w-0 flex flex-col h-dvh bg-[radial-gradient(ellipse_90%_55%_at_50%_-10%,rgba(139,92,246,0.12),transparent),#F5F7FD] dark:bg-[radial-gradient(ellipse_90%_55%_at_50%_-10%,rgba(124,58,237,0.28),transparent),radial-gradient(ellipse_60%_45%_at_85%_15%,rgba(34,211,238,0.14),transparent),#060919]">
      {/* Top Glass Header */}
      <header className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/75 dark:bg-[#0B1124]/75 backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open chat history menu"
            className="p-2 -ml-1 text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl lg:hidden cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 lg:hidden min-w-0">
            <NovaLogo size="sm" />
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
              Nova AI
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Nova AI
            </span>
            <span aria-hidden="true">·</span>
            <span>{mode}</span>
            {messages.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {messages.length} {messages.length === 1 ? "message" : "messages"}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="nova-lang-select" className="sr-only">
            Response language
          </label>
          <select
            id="nova-lang-select"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="h-9 px-2.5 text-xs rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={messages.length === 0 || isSummarizing || isStreaming}
            onClick={onGenerateSummary}
            title="Generate AI summary of this conversation"
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/80 hover:border-cyan-500/60 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isSummarizing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500" />
                <span className="hidden sm:inline">Summarizing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-cyan-400" />
                <span className="hidden sm:inline">Summarize</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSpeakReplies}
            title={speakReplies ? "Disable spoken replies" : "Speak AI replies aloud"}
            className={`h-9 w-9 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              speakReplies
                ? "bg-cyan-500/15 border-cyan-500/60 text-cyan-700 dark:text-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.25)]"
                : "bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {speakReplies ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              disabled={isStreaming}
              title="Clear current chat"
              className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:text-rose-500 inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 shrink-0"
            >
              <Eraser className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onNewChat}
            title="New Chat"
            className="h-9 w-9 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white inline-flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.3)] hover:shadow-[0_0_20px_rgba(34,211,238,0.5)] transition-all cursor-pointer shrink-0 lg:hidden"
          >
            <SquarePen className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Error Banner */}
      {activeError && (
        <div
          role="alert"
          className="px-5 py-2.5 bg-rose-50/95 dark:bg-rose-950/80 border-b border-rose-200 dark:border-rose-800/80 text-xs text-rose-900 dark:text-rose-200 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{activeError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              onDismissError();
            }}
            aria-label="Dismiss error"
            className="text-rose-700 dark:text-rose-300 hover:text-rose-950 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* AI Generated Summary Panel */}
      {summary && (
        <div className="mx-4 sm:mx-6 mt-4 rounded-2xl border border-cyan-500/35 bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold text-violet-700 dark:text-cyan-400">
                AI Conversation Summary
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                {summary.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={copySummaryText}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onCloseSummary}
                aria-label="Close summary"
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
            {summary.overview}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs">
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Key Takeaways
              </div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                {summary.keyTakeaways.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Suggested Next Steps
              </div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                {summary.actionItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Scrollable Chat Stage */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 ? (
            <div className="py-8 sm:py-12 flex flex-col items-center text-center">
              <NovaLogo size="lg" />
              <h1 className="mt-6 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Hello, I&apos;m{" "}
                <span className="bg-gradient-to-r from-violet-600 via-blue-500 to-cyan-400 bg-clip-text text-transparent">
                  Nova AI
                </span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Your smart assistant for real-time answers, coding help, voice
                conversations, document analysis, and mock interview practice.
              </p>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-8 text-left">
                {SUGGESTED_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => {
                      onChangeMode(item.mode);
                      onSendMessage(item.prompt, []);
                    }}
                    className="group p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white/75 dark:bg-[#0F172E]/75 backdrop-blur-lg hover:border-violet-400 dark:hover:border-cyan-400/60 hover:shadow-[0_0_24px_rgba(34,211,238,0.14)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <div className="text-xs font-medium text-violet-700 dark:text-cyan-400">
                      {item.mode}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1 group-hover:text-violet-700 dark:group-hover:text-cyan-300 transition-colors">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      {item.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                const isEmptyStreamingMsg =
                  !isUser && isStreaming && msg.text.length === 0;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      isUser ? "flex-row-reverse" : ""
                    }`}
                  >
                    {/* Avatar */}
                    {isUser ? (
                      <div
                        aria-hidden="true"
                        className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(124,58,237,0.35)] mt-1"
                      >
                        <User className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="mt-1">
                        <NovaLogo size="sm" />
                      </div>
                    )}

                    {/* Message Column */}
                    <div
                      className={`flex flex-col min-w-0 max-w-[85%] sm:max-w-[78%] ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`flex items-center gap-2 mb-1 text-[11px] text-slate-500 dark:text-slate-400 ${
                          isUser ? "flex-row-reverse" : ""
                        }`}
                      >
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {isUser ? "You" : "Nova AI"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {msg.timestamp}
                        </span>
                        {msg.mode && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.mode}</span>
                          </>
                        )}
                      </div>

                      <div
                        className={`rounded-2xl px-4 py-3 backdrop-blur-lg transition-colors ${
                          isUser
                            ? "bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-[0_4px_20px_rgba(79,70,229,0.28)] rounded-tr-sm"
                            : "bg-white/85 dark:bg-[#0F172E]/85 border border-slate-200/90 dark:border-slate-800/90 text-slate-800 dark:text-slate-100 rounded-tl-sm"
                        }`}
                      >
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-2.5">
                            {msg.attachments.map((att) =>
                              att.kind === "image" && att.previewUrl ? (
                                <img
                                  key={att.id}
                                  src={att.previewUrl}
                                  alt={att.name}
                                  referrerPolicy="no-referrer"
                                  className="max-h-44 rounded-xl border border-white/25 object-cover"
                                />
                              ) : (
                                <div
                                  key={att.id}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border ${
                                    isUser
                                      ? "bg-white/15 border-white/25 text-white"
                                      : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                                  }`}
                                >
                                  <FileText className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate max-w-[180px]">
                                    {att.name}
                                  </span>
                                </div>
                              )
                            )}
                          </div>
                        )}

                        {isEmptyStreamingMsg ? (
                          <div
                            aria-label="Nova AI is typing"
                            className="flex items-center gap-1.5 py-1.5 px-1"
                          >
                            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.3s]" />
                            <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.15s]" />
                            <span className="w-2 h-2 rounded-full bg-violet-400 animate-bounce" />
                          </div>
                        ) : isUser ? (
                          <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                            {msg.text}
                          </div>
                        ) : (
                          <MarkdownMessage content={msg.text} />
                        )}
                      </div>

                      {/* Message Action Row */}
                      {!isEmptyStreamingMsg && (
                        <div
                          className={`mt-1.5 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 ${
                            isUser ? "flex-row-reverse" : ""
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => copyMessage(msg.id, msg.text)}
                            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                          >
                            {copiedMsgId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                Copy
                              </>
                            )}
                          </button>

                          {!isUser && (
                            <>
                              <button
                                type="button"
                                onClick={() => onSpeakText(msg.text)}
                                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                              >
                                <Volume2 className="w-3 h-3" />
                                Listen
                              </button>

                              <button
                                type="button"
                                disabled={isStreaming}
                                onClick={() => onRegenerateMessage(msg.id)}
                                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-cyan-300 transition-colors cursor-pointer disabled:opacity-40"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Regenerate
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            disabled={isStreaming}
                            onClick={() => onDeleteMessage(msg.id)}
                            className="inline-flex items-center gap-1 hover:text-rose-500 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              <div ref={feedEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Glass Composer */}
      <div className="px-4 sm:px-6 py-4 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#0B1124]/80 backdrop-blur-xl shrink-0">
        <div className="max-w-3xl mx-auto space-y-2.5">
          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Assistant mode"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {CHAT_MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={m.description}
                  onClick={() => onChangeMode(m.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-violet-600/15 dark:bg-cyan-500/15 text-violet-800 dark:text-cyan-300 border-violet-400 dark:border-cyan-400/60"
                      : "bg-transparent text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {voiceStatus && (
            <div className="text-xs font-medium text-cyan-700 dark:text-cyan-400 px-1">
              {voiceStatus}
            </div>
          )}

          {/* Pending Attachments */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200"
                >
                  {att.kind === "image" && att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded object-cover"
                    />
                  ) : (
                    <FileText className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  )}
                  <span className="max-w-[140px] truncate">{att.name}</span>
                  <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                    {formatBytes(att.sizeBytes)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((x) => x.id !== att.id))
                    }
                    aria-label={`Remove ${att.name}`}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Input Box */}
          <div className="rounded-2xl border border-slate-300 dark:border-cyan-500/35 bg-white dark:bg-[#0F172E]/90 p-2.5 shadow-sm focus-within:ring-2 focus-within:ring-cyan-500/70 transition-all">
            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                handleAutoResize(e.target);
              }}
              onKeyDown={handleKeyDown}
              placeholder={`Ask Nova AI anything in ${mode} mode...`}
              className="w-full px-2 py-1 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-transparent focus:outline-none resize-none max-h-[160px]"
            />

            <div className="flex items-center justify-between gap-3 pt-2 mt-1 border-t border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.txt,.md,.csv,.json,.js,.ts,.tsx,.jsx,.py,.html,.css"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isStreaming || attachments.length >= 3}
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload images or documents"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
                >
                  <Paperclip className="w-4 h-4" />
                  <span className="hidden sm:inline">Upload</span>
                </button>

                {speechSupported && (
                  <button
                    type="button"
                    disabled={isStreaming}
                    onClick={toggleVoiceInput}
                    title="Voice input"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                      isListening
                        ? "bg-rose-500 text-white shadow-[0_0_14px_rgba(244,63,94,0.6)]"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-4 h-4" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" />
                        <span className="hidden sm:inline">Voice</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500">
                  Enter to send · Shift+Enter for new line
                </span>

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={onStopStreaming}
                    className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-[0_0_16px_rgba(225,29,72,0.4)] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!draft.trim() && attachments.length === 0}
                    onClick={submitDraft}
                    className="h-9 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:from-violet-500 hover:via-blue-500 hover:to-cyan-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-[0_0_20px_rgba(34,211,238,0.35)] transition-all cursor-pointer disabled:opacity-40 disabled:shadow-none whitespace-nowrap"
                  >
                    <span>Send</span>
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
