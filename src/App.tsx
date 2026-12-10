import { useEffect, useRef, useState } from "react";
import { ChatStage } from "./components/ChatStage";
import { Sidebar } from "./components/Sidebar";
import type {
  ChatAttachment,
  ChatMessage,
  ChatMode,
  Conversation,
  ConversationSummary,
  LanguageCode,
  ThemeMode,
} from "./types/chat";

const CONVS_KEY = "nova_ai_conversations_v1";
const THEME_KEY = "nova_ai_theme_v1";
const SPEAK_KEY = "nova_ai_speak_v1";
const LANG_KEY = "nova_ai_lang_v1";

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyConversation(mode: ChatMode = "Assistant"): Conversation {
  const now = new Date().toISOString();
  return {
    id: makeId("conv"),
    title: "New Conversation",
    createdAt: now,
    updatedAt: now,
    mode,
    messages: [],
    summary: null,
  };
}

function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVS_KEY);
    if (!raw) return [createEmptyConversation()];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return [createEmptyConversation()];
  } catch {
    return [createEmptyConversation()];
  }
}

function loadTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function loadSpeak(): boolean {
  try {
    return localStorage.getItem(SPEAK_KEY) === "true";
  } catch {
    return false;
  }
}

function loadLanguage(): LanguageCode {
  try {
    const val = localStorage.getItem(LANG_KEY);
    return (val as LanguageCode) || "auto";
  } catch {
    return "auto";
  }
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations()
  );
  const [activeId, setActiveId] = useState<string>(
    () => loadConversations()[0]?.id || ""
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [speakReplies, setSpeakReplies] = useState<boolean>(() => loadSpeak());
  const [language, setLanguage] = useState<LanguageCode>(() => loadLanguage());

  const [isStreaming, setIsStreaming] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeId) || conversations[0];

  useEffect(() => {
    if (!activeConversation && conversations.length > 0) {
      setActiveId(conversations[0].id);
    }
  }, [activeConversation, conversations]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SPEAK_KEY, String(speakReplies));
    } catch {
      // Ignore storage failures
    }
  }, [speakReplies]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, language);
    } catch {
      // Ignore storage failures
    }
  }, [language]);

  useEffect(() => {
    try {
      // Avoid exceeding localStorage quota by trimming inline base64 previews in persisted storage
      const compact = conversations.slice(0, 30).map((c) => ({
        ...c,
        messages: c.messages.map((m) => ({
          ...m,
          attachments: m.attachments?.map((a) => ({
            id: a.id,
            name: a.name,
            mimeType: a.mimeType,
            sizeBytes: a.sizeBytes,
            kind: a.kind,
          })),
        })),
      }));
      localStorage.setItem(CONVS_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const clean = text
      .replace(/```[\s\S]*?```/g, " code block ")
      .replace(/[*`#]/g, "");
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang =
      language === "auto" ? navigator.language || "en-US" : language;
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }

  function updateConversation(
    convId: string,
    updater: (conv: Conversation) => Conversation
  ) {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? updater(c) : c))
    );
  }

  function handleNewChat() {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    const fresh = createEmptyConversation(activeConversation?.mode || "Assistant");
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setErrorMessage(null);
  }

  function handleDeleteConversation(id: string) {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyConversation();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  }

  function handleClearAllHistory() {
    const fresh = createEmptyConversation();
    setConversations([fresh]);
    setActiveId(fresh.id);
    setErrorMessage(null);
  }

  function handleClearCurrentChat() {
    if (!activeConversation || isStreaming) return;
    updateConversation(activeConversation.id, (conv) => ({
      ...conv,
      title: "New Conversation",
      messages: [],
      summary: null,
      updatedAt: new Date().toISOString(),
    }));
    setErrorMessage(null);
  }

  async function streamAssistantReply(
    convId: string,
    historyBeforePrompt: ChatMessage[],
    promptText: string,
    attachments: ChatAttachment[],
    modeUsed: ChatMode
  ) {
    const assistantMsgId = makeId("msg");
    const placeholderMsg: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      text: "",
      timestamp: nowTimeLabel(),
      mode: modeUsed,
    };

    updateConversation(convId, (conv) => ({
      ...conv,
      messages: [...conv.messages, placeholderMsg],
      updatedAt: new Date().toISOString(),
    }));

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsStreaming(true);
    setErrorMessage(null);

    let fullReply = "";

    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: promptText,
          mode: modeUsed,
          language,
          history: historyBeforePrompt.map((m) => ({
            role: m.role,
            text: m.text,
          })),
          attachments: attachments.map((a) => ({
            name: a.name,
            mimeType: a.mimeType,
            base64Data: a.base64Data,
            textContent: a.textContent,
          })),
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to connect to Nova AI.");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Streaming is unavailable in this browser.");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const rawEvent of events) {
          const dataLine = rawEvent
            .split("\n")
            .find((line) => line.startsWith("data: "));
          if (!dataLine) continue;

          const payload = JSON.parse(dataLine.slice(6)) as {
            chunk?: string;
            done?: boolean;
            error?: string;
          };

          if (payload.error) {
            throw new Error(payload.error);
          }

          if (payload.chunk) {
            fullReply += payload.chunk;
            updateConversation(convId, (conv) => ({
              ...conv,
              messages: conv.messages.map((m) =>
                m.id === assistantMsgId ? { ...m, text: fullReply } : m
              ),
            }));
          }
        }
      }

      if (speakReplies && fullReply.trim()) {
        speakText(fullReply);
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        if (!fullReply) {
          updateConversation(convId, (conv) => ({
            ...conv,
            messages: conv.messages.filter((m) => m.id !== assistantMsgId),
          }));
        }
        return;
      }

      const msg =
        err instanceof Error ? err.message : "Failed to generate response.";
      setErrorMessage(msg);
      if (!fullReply) {
        updateConversation(convId, (conv) => ({
          ...conv,
          messages: conv.messages.filter((m) => m.id !== assistantMsgId),
        }));
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  }

  async function handleSendMessage(text: string, attachments: ChatAttachment[]) {
    if (!activeConversation || isStreaming) return;

    const convId = activeConversation.id;
    const modeUsed = activeConversation.mode;
    const priorMessages = activeConversation.messages;

    const userMsg: ChatMessage = {
      id: makeId("msg"),
      role: "user",
      text: text || `Uploaded ${attachments.map((a) => a.name).join(", ")}`,
      timestamp: nowTimeLabel(),
      mode: modeUsed,
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    const nextTitle =
      priorMessages.length === 0
        ? (text || attachments[0]?.name || "New Conversation").slice(0, 38)
        : activeConversation.title;

    updateConversation(convId, (conv) => ({
      ...conv,
      title: nextTitle,
      messages: [...conv.messages, userMsg],
      summary: null,
      updatedAt: new Date().toISOString(),
    }));

    await streamAssistantReply(
      convId,
      priorMessages,
      text,
      attachments,
      modeUsed
    );
  }

  async function handleRegenerateMessage(assistantMessageId: string) {
    if (!activeConversation || isStreaming) return;

    const idx = activeConversation.messages.findIndex(
      (m) => m.id === assistantMessageId
    );
    if (idx <= 0) return;

    const precedingUserMsg = [...activeConversation.messages.slice(0, idx)]
      .reverse()
      .find((m) => m.role === "user");

    if (!precedingUserMsg) return;

    const userMsgIdx = activeConversation.messages.findIndex(
      (m) => m.id === precedingUserMsg.id
    );
    const historyBeforePrompt = activeConversation.messages.slice(0, userMsgIdx);
    const trimmedMessages = activeConversation.messages.slice(0, idx);

    updateConversation(activeConversation.id, (conv) => ({
      ...conv,
      messages: trimmedMessages,
      summary: null,
    }));

    await streamAssistantReply(
      activeConversation.id,
      historyBeforePrompt,
      precedingUserMsg.text,
      precedingUserMsg.attachments || [],
      precedingUserMsg.mode || activeConversation.mode
    );
  }

  function handleDeleteMessage(messageId: string) {
    if (!activeConversation || isStreaming) return;
    updateConversation(activeConversation.id, (conv) => ({
      ...conv,
      messages: conv.messages.filter((m) => m.id !== messageId),
      summary: null,
      updatedAt: new Date().toISOString(),
    }));
  }

  async function handleGenerateSummary() {
    if (
      !activeConversation ||
      activeConversation.messages.length === 0 ||
      isSummarizing ||
      isStreaming
    ) {
      return;
    }

    setIsSummarizing(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/chat/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          messages: activeConversation.messages.map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to summarize conversation.");
      }

      updateConversation(activeConversation.id, (conv) => ({
        ...conv,
        summary: data as ConversationSummary,
      }));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to summarize chat."
      );
    } finally {
      setIsSummarizing(false);
    }
  }

  return (
    <div className="h-dvh w-full flex overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeId={activeConversation?.id || ""}
        onSelectConversation={(id) => {
          if (isStreaming) {
            abortControllerRef.current?.abort();
            setIsStreaming(false);
          }
          setActiveId(id);
          setErrorMessage(null);
        }}
        onDeleteConversation={handleDeleteConversation}
        onNewChat={handleNewChat}
        onClearAll={handleClearAllHistory}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === "dark" ? "light" : "dark"))
        }
      />

      <ChatStage
        onOpenSidebar={() => setSidebarOpen(true)}
        messages={activeConversation?.messages || []}
        mode={activeConversation?.mode || "Assistant"}
        onChangeMode={(nextMode) => {
          if (!activeConversation) return;
          updateConversation(activeConversation.id, (conv) => ({
            ...conv,
            mode: nextMode,
          }));
        }}
        language={language}
        onChangeLanguage={setLanguage}
        speakReplies={speakReplies}
        onToggleSpeakReplies={() => {
          setSpeakReplies((prev) => {
            const next = !prev;
            if (
              !next &&
              typeof window !== "undefined" &&
              "speechSynthesis" in window
            ) {
              window.speechSynthesis.cancel();
            }
            return next;
          });
        }}
        onSpeakText={speakText}
        isStreaming={isStreaming}
        isSummarizing={isSummarizing}
        summary={activeConversation?.summary || null}
        errorMessage={errorMessage}
        onDismissError={() => setErrorMessage(null)}
        onSendMessage={handleSendMessage}
        onStopStreaming={() => abortControllerRef.current?.abort()}
        onRegenerateMessage={handleRegenerateMessage}
        onDeleteMessage={handleDeleteMessage}
        onClearChat={handleClearCurrentChat}
        onNewChat={handleNewChat}
        onGenerateSummary={handleGenerateSummary}
        onCloseSummary={() => {
          if (!activeConversation) return;
          updateConversation(activeConversation.id, (conv) => ({
            ...conv,
            summary: null,
          }));
        }}
      />
    </div>
  );
}
