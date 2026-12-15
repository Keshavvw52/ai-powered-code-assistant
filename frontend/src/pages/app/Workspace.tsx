import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, BookmarkPlus, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import CodeEditor from '../../components/workspace/CodeEditor';
import EditorTabs from '../../components/workspace/EditorTabs';
import ToolPanel, { TOOLS } from '../../components/workspace/ToolPanel';
import SaveSnippetDialog from '../../components/workspace/SaveSnippetDialog';
import { IconButton, Select } from '../../components/ui';
import { LANGUAGES, getLangMeta } from '../../lib/languages';
import { downloadText, modKey } from '../../lib/utils';
import { useActiveTab, useEditor } from '../../store';
import type { Language } from '../../types';

const EXT_TO_LANG: Record<string, Language> = {
  py: 'python', js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
  ts: 'typescript', tsx: 'typescript', go: 'go', java: 'java', rs: 'rust',
  cpp: 'cpp', cc: 'cpp', cxx: 'cpp', hpp: 'cpp', h: 'cpp',
};

export default function Workspace() {
  const tab = useActiveTab();
  const { setLanguage, setTool, openTab } = useEditor();
  const issues = useEditor((s) => s.reviewIssues);
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const command = useCallback((cmd: string) => {
    if (cmd === 'run') window.dispatchEvent(new Event('workspace:run'));
    else if (cmd.startsWith('tool:')) {
      const t = TOOLS[Number(cmd.slice(5))];
      if (t) setTool(t.id);
    }
  }, [setTool]);

  // Same shortcuts when focus is outside the editor.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); command('run'); }
      if (e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[1-7]$/.test(e.code)) {
        e.preventDefault();
        command(`tool:${Number(e.code.slice(5)) - 1}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [command]);

  const openFile = async (file: File) => {
    if (file.size > 50_000) {
      toast.error('That file is over 50 KB, which is too large to analyse in one go');
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const language = EXT_TO_LANG[ext];
    if (!language) {
      toast.error(`.${ext} files aren't supported yet`);
      return;
    }
    openTab({ language, content: await file.text(), title: file.name });
  };

  const lines = tab.content ? tab.content.split('\n').length : 0;
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.length - errorCount;

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      {/* Editor column */}
      <section className="flex h-[58vh] min-w-0 flex-col lg:h-auto lg:flex-1">
        <div className="flex h-10 shrink-0 items-stretch border-b border-app-line bg-app-panel">
          <EditorTabs />
          <div className="flex shrink-0 items-center gap-1 border-l border-app-line px-2">
            <Select
              value={tab.language}
              onChange={(e) => setLanguage(tab.id, e.target.value as Language)}
              aria-label="File language"
              className="w-[120px]"
            >
              {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </Select>
            <IconButton label="Open a file from disk" onClick={() => fileInput.current?.click()}><FolderOpen size={15} /></IconButton>
            <IconButton label="Save to library" onClick={() => tab.content.trim() ? setSaving(true) : toast.error('Nothing to save yet')}>
              <BookmarkPlus size={15} />
            </IconButton>
            <IconButton label="Download file" onClick={() => downloadText(tab.title, tab.content)} disabled={!tab.content}>
              <ArrowDownToLine size={15} />
            </IconButton>
            <input
              ref={fileInput}
              type="file"
              hidden
              accept={Object.keys(EXT_TO_LANG).map((e) => `.${e}`).join(',')}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = ''; }}
            />
          </div>
        </div>

        <div className="relative min-h-0 flex-1 bg-app-bg">
          <CodeEditor onCursorChange={setCursor} onCommand={command} />
          {!tab.content && (
            <div className="pointer-events-none absolute left-[62px] top-[14px] text-[13px] text-app-faint">
              Paste or type some {getLangMeta(tab.language).label} to get started
            </div>
          )}
        </div>

        <footer className="flex h-7 shrink-0 items-center gap-4 border-t border-app-line bg-app-panel px-3 font-mono text-2xs text-app-faint">
          <span>Ln {cursor.line}, Col {cursor.column}</span>
          <span>{lines} lines</span>
          <span className="hidden sm:inline">{getLangMeta(tab.language).label}</span>
          {issues.length > 0 && (
            <span className="flex items-center gap-3">
              {errorCount > 0 && <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-sev-error" />{errorCount}</span>}
              {warnCount > 0 && <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-sev-warning" />{warnCount}</span>}
            </span>
          )}
          <span className="ml-auto hidden md:inline">{modKey}+Enter run · Alt+1–7 switch tool</span>
        </footer>
      </section>

      <ToolPanel />

      {saving && <SaveSnippetDialog tab={tab} onClose={() => setSaving(false)} />}
    </div>
  );
}
