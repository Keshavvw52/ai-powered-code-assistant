import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, EditorTab, Language, Tool, ReviewIssue } from '../types';
import { tokenStore } from '../lib/api';
import { getLangMeta, STARTER_CODE } from '../lib/languages';

// ── Auth ────────────────────────────────────────────────────────────────────
interface AuthState {
  user: User | null;
  setSession: (user: User, token: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setSession: (user, token) => {
        tokenStore.set(token);
        set({ user });
      },
      setUser: (user) => set({ user }),
      logout: () => {
        tokenStore.clear();
        set({ user: null });
      },
    }),
    { name: 'auth-user' },
  ),
);

// ── Editor / workspace ─────────────────────────────────────────────────────
const newId = () => Math.random().toString(36).slice(2, 10);

function untitledName(tabs: EditorTab[], language: Language) {
  const ext = getLangMeta(language).ext;
  let n = 1;
  while (tabs.some((t) => t.title === `untitled-${n}.${ext}`)) n++;
  return `untitled-${n}.${ext}`;
}

interface EditorState {
  tabs: EditorTab[];
  activeTabId: string;
  tool: Tool;
  reviewIssues: ReviewIssue[];
  /** Incremented to ask the editor to reveal a line. */
  reveal: { line: number; endLine?: number; nonce: number } | null;

  openTab: (opts?: { language?: Language; content?: string; title?: string }) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  setContent: (id: string, content: string) => void;
  setLanguage: (id: string, language: Language) => void;
  renameTab: (id: string, title: string) => void;
  setTool: (tool: Tool) => void;
  setReviewIssues: (issues: ReviewIssue[]) => void;
  revealLine: (line: number, endLine?: number) => void;
}

const firstTab: EditorTab = { id: newId(), title: 'utils.py', language: 'python', content: STARTER_CODE };

export const useEditor = create<EditorState>()(
  persist(
    (set) => ({
      tabs: [firstTab],
      activeTabId: firstTab.id,
      tool: 'review',
      reviewIssues: [],
      reveal: null,

      openTab: ({ language = 'python', content = '', title } = {}) =>
        set((s) => {
          const tab: EditorTab = { id: newId(), language, content, title: title || untitledName(s.tabs, language) };
          return { tabs: [...s.tabs, tab], activeTabId: tab.id, reviewIssues: [] };
        }),

      closeTab: (id) =>
        set((s) => {
          const idx = s.tabs.findIndex((t) => t.id === id);
          const tabs = s.tabs.filter((t) => t.id !== id);
          if (tabs.length === 0) {
            const tab: EditorTab = { id: newId(), title: 'untitled-1.py', language: 'python', content: '' };
            return { tabs: [tab], activeTabId: tab.id, reviewIssues: [] };
          }
          const activeTabId = s.activeTabId === id ? tabs[Math.max(0, idx - 1)].id : s.activeTabId;
          return { tabs, activeTabId, reviewIssues: s.activeTabId === id ? [] : s.reviewIssues };
        }),

      setActiveTab: (id) => set((s) => (s.activeTabId === id ? s : { activeTabId: id, reviewIssues: [] })),

      setContent: (id, content) =>
        set((s) => ({ tabs: s.tabs.map((t) => (t.id === id ? { ...t, content } : t)) })),

      setLanguage: (id, language) =>
        set((s) => ({
          tabs: s.tabs.map((t) => {
            if (t.id !== id) return t;
            const title = /\.[a-z0-9]+$/i.test(t.title)
              ? t.title.replace(/\.[a-z0-9]+$/i, `.${getLangMeta(language).ext}`)
              : t.title;
            return { ...t, language, title };
          }),
          reviewIssues: [],
        })),

      renameTab: (id, title) =>
        set((s) => ({ tabs: s.tabs.map((t) => (t.id === id ? { ...t, title } : t)) })),

      setTool: (tool) => set({ tool }),
      setReviewIssues: (reviewIssues) => set({ reviewIssues }),
      revealLine: (line, endLine) => set({ reveal: { line, endLine, nonce: Date.now() } }),
    }),
    {
      name: 'workspace',
      partialize: (s) => ({ tabs: s.tabs, activeTabId: s.activeTabId, tool: s.tool }),
    },
  ),
);

export const useActiveTab = () =>
  useEditor((s) => s.tabs.find((t) => t.id === s.activeTabId) ?? s.tabs[0]);
