import { useState } from "react";
import {
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { Conversation, ThemeMode } from "../types/chat";
import { NovaLogo } from "./NovaLogo";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onNewChat: () => void;
  onClearAll: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Sidebar({
  isOpen,
  onClose,
  conversations,
  activeId,
  onSelectConversation,
  onDeleteConversation,
  onNewChat,
  onClearAll,
  theme,
  onToggleTheme,
}: SidebarProps) {
  const [query, setQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = conversations.filter((conv) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    if (conv.title.toLowerCase().includes(q)) return true;
    return conv.messages.some((m) => m.text.toLowerCase().includes(q));
  });

  return (
    <>
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        aria-label="Conversation history sidebar"
        className={`fixed inset-y-0 left-0 z-40 w-[290px] flex flex-col bg-white/90 dark:bg-[#0B1124]/90 backdrop-blur-xl border-r border-slate-200 dark:border-slate-800/80 transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="px-4 h-16 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center gap-3 min-w-0">
            <NovaLogo size="sm" />
            <div className="min-w-0">
              <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                Nova AI
              </div>
              <div className="text-[11px] font-medium text-violet-700 dark:text-cyan-400 truncate">
                Your Smart Assistant
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg lg:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* New Chat Glowing Button */}
        <div className="p-4 pb-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full h-11 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:from-violet-500 hover:via-blue-500 hover:to-cyan-400 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(99,102,241,0.38)] hover:shadow-[0_0_28px_rgba(34,211,238,0.5)] transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Search Input */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/70"
            />
          </div>
        </div>

        {/* History List */}
        <div className="px-4 pb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span>Recent Conversations</span>
          <span className="font-mono tabular-nums">{conversations.length}</span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {filtered.map((conv) => {
            const isActive = conv.id === activeId;
            return (
              <div
                key={conv.id}
                className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-all ${
                  isActive
                    ? "bg-violet-50/90 dark:bg-slate-800/80 border-violet-300 dark:border-cyan-500/40 shadow-xs"
                    : "border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/40"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectConversation(conv.id);
                    onClose();
                  }}
                  className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <MessageSquare
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive
                        ? "text-violet-700 dark:text-cyan-400"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {conv.title || "New Conversation"}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                      {conv.messages.length} msgs · {conv.mode}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteConversation(conv.id)}
                  aria-label={`Delete ${conv.title}`}
                  className="opacity-70 lg:opacity-0 lg:group-hover:opacity-100 p-1.5 text-slate-400 hover:text-rose-500 rounded-lg transition-opacity cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching conversations found.
            </div>
          )}
        </div>

        {/* Bottom Appearance & History Controls */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full h-10 px-3 rounded-xl flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-violet-600" />
              )}
              <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {theme === "dark" ? "Dark" : "Light"}
            </span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="w-full h-10 px-3 rounded-xl flex items-center gap-2.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All History</span>
            </button>
          ) : (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-rose-900 dark:text-rose-200">
                Delete all chats?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
