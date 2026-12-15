import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { LANGUAGES, getLangMeta } from '../../lib/languages';
import { timeAgo } from '../../lib/utils';
import { useEditor } from '../../store';
import type { Language, Snippet } from '../../types';
import { Button, EmptyState, IconButton, LangDot, Select, Spinner } from '../../components/ui';
import { CopyButton } from '../../components/workspace/tools/shared';
import { PageHeader } from './Activity';

export default function Library() {
  const navigate = useNavigate();
  const openTab = useEditor((s) => s.openTab);
  const [snippets, setSnippets] = useState<Snippet[] | null>(null);
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState<Language | ''>('');

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      api.snippets.list({ search: search.trim(), language })
        .then(({ snippets }) => { if (!cancelled) setSnippets(snippets); })
        .catch((err) => { if (!cancelled) { toast.error(err.message); setSnippets([]); } });
    }, search ? 200 : 0);
    return () => { cancelled = true; clearTimeout(t); };
  }, [search, language]);

  const remove = async (s: Snippet) => {
    if (!window.confirm(`Delete "${s.title}"? This can't be undone.`)) return;
    try {
      await api.snippets.remove(s.id);
      setSnippets((list) => list?.filter((x) => x.id !== s.id) ?? null);
      toast.success('Deleted');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const open = (s: Snippet) => {
    openTab({ language: s.language, content: s.code, title: `${s.title.replace(/\s+/g, '_')}.${getLangMeta(s.language).ext}` });
    navigate('/app');
  };

  const filtering = Boolean(search || language);

  return (
    <div className="scroll-thin flex-1 overflow-auto">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <PageHeader title="Library" description="Code you've saved from the workspace. Open any of it back into a tab." />

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-app-faint" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search titles, code and tags" className="field h-8 py-0 pl-8" />
          </div>
          <Select value={language} onChange={(e) => setLanguage(e.target.value as Language | '')} className="sm:w-44" aria-label="Filter by language">
            <option value="">All languages</option>
            {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </Select>
        </div>

        <div className="mt-6">
          {snippets === null ? (
            <div className="flex justify-center py-16 text-app-faint"><Spinner className="h-4 w-4" /></div>
          ) : snippets.length === 0 ? (
            <div className="rounded-lg border border-dashed border-app-line">
              <EmptyState
                icon={<BookMarked size={22} strokeWidth={1.5} />}
                title={filtering ? 'No matches' : 'Your library is empty'}
                action={!filtering && <Button onClick={() => navigate('/app')}>Go to workspace</Button>}
              >
                {filtering ? 'Try a different search or language.' : 'Use the bookmark button above the editor to save the open file here.'}
              </EmptyState>
            </div>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {snippets.map((s) => {
                const meta = getLangMeta(s.language);
                const preview = s.code.split('\n').slice(0, 7).join('\n');
                return (
                  <li key={s.id} className="group flex flex-col overflow-hidden rounded-lg border border-app-line bg-app-panel transition-colors hover:border-app-strong">
                    <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
                      <div className="min-w-0">
                        <button onClick={() => open(s)} className="block truncate text-left text-[13px] font-medium hover:text-accent">{s.title}</button>
                        <div className="mt-1 flex items-center gap-2 text-2xs text-app-faint">
                          <LangDot color={meta.color} /> {meta.label} · {timeAgo(s.created_at)}
                        </div>
                      </div>
                      <div className="flex shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <CopyButton text={s.code} />
                        <IconButton label="Delete" onClick={() => remove(s)} className="hover:text-sev-error"><Trash2 size={14} /></IconButton>
                      </div>
                    </div>
                    {s.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 px-4 pt-2">
                        {s.tags.map((t) => <span key={t} className="rounded bg-app-raised px-1.5 py-0.5 text-2xs text-app-muted">{t}</span>)}
                      </div>
                    )}
                    <button onClick={() => open(s)} className="mx-3 mb-3 mt-3 flex-1 overflow-hidden rounded-md border border-app-line bg-app-bg text-left">
                      <pre className="max-h-[150px] overflow-hidden p-3 font-mono text-[11.5px] leading-[1.6] text-app-muted">{preview}</pre>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
