import { useEffect, useMemo, useState } from 'react';
import { History, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { cn, parseDbDate, timeAgo } from '../../lib/utils';
import type { HistoryItem } from '../../types';
import { Button, EmptyState, IconButton, Spinner } from '../../components/ui';
import { CopyButton } from '../../components/workspace/tools/shared';

const ACTION_LABEL: Record<string, string> = {
  generate: 'Generate', review: 'Review', explain: 'Explain', document: 'Docs',
  tests: 'Tests', translate: 'Translate', refactor: 'Refactor',
};

const LANG_LABEL: Record<string, string> = {
  python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', go: 'Go', java: 'Java', rust: 'Rust', cpp: 'C++',
};

const langLabel = (l: string) => l.split('->').map((p) => LANG_LABEL[p] ?? p).join(' → ');

function dayKey(d: Date) {
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

export function PageHeader({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tightish">{title}</h1>
        <p className="mt-1 text-[13px] text-app-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export default function Activity() {
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    api.history.list()
      .then(({ history }) => setItems(history))
      .catch((err) => { toast.error(err.message); setItems([]); });
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, HistoryItem[]>();
    items?.forEach((item) => {
      const key = dayKey(parseDbDate(item.created_at));
      map.set(key, [...(map.get(key) ?? []), item]);
    });
    return [...map.entries()];
  }, [items]);

  const clear = async () => {
    if (!window.confirm('Clear your entire activity history? This can’t be undone.')) return;
    try {
      await api.history.clear();
      setItems([]);
      setSelected(null);
      toast.success('History cleared');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="flex min-h-0 flex-1">
      <div className="scroll-thin flex-1 overflow-auto">
        <div className="mx-auto max-w-3xl px-6 py-8">
          <PageHeader
            title="Activity"
            description="Your last 100 runs. Inputs are stored trimmed to 500 characters."
            action={items && items.length > 0 && <Button size="sm" variant="danger" onClick={clear}>Clear history</Button>}
          />

          <div className="mt-6">
            {items === null ? (
              <div className="flex justify-center py-16 text-app-faint"><Spinner className="h-4 w-4" /></div>
            ) : items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-app-line">
                <EmptyState icon={<History size={22} strokeWidth={1.5} />} title="Nothing here yet">
                  Every review, explanation, test file and translation you run will be listed here.
                </EmptyState>
              </div>
            ) : (
              <div className="space-y-8">
                {groups.map(([day, list]) => (
                  <section key={day}>
                    <h2 className="mb-2 text-2xs font-medium text-app-faint">{day}</h2>
                    <ul className="divide-y divide-app-line overflow-hidden rounded-lg border border-app-line bg-app-panel">
                      {list.map((item) => (
                        <li key={item.id}>
                          <button
                            onClick={() => setSelected(item.id)}
                            className={cn('flex w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-app-raised', selected === item.id && 'bg-app-raised')}
                          >
                            <span className="w-[72px] shrink-0 text-xs font-medium text-app-text">{ACTION_LABEL[item.action_type] ?? item.action_type}</span>
                            <span className="min-w-0 flex-1 truncate font-mono text-xs text-app-muted">
                              {(item.prompt || '').split('\n').find((l) => l.trim()) || '(empty)'}
                            </span>
                            <span className="hidden shrink-0 text-2xs text-app-faint sm:block">{langLabel(item.language || '')}</span>
                            <span className="w-16 shrink-0 text-right text-2xs text-app-faint">{timeAgo(item.created_at)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {selected != null && <Detail id={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function Detail({ id, onClose }: { id: number; onClose: () => void }) {
  const [item, setItem] = useState<HistoryItem | null>(null);

  useEffect(() => {
    setItem(null);
    api.history.get(id).then(({ item }) => setItem(item)).catch((err) => toast.error(err.message));
  }, [id]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const response = useMemo(() => {
    if (!item?.response) return '';
    try { return JSON.stringify(JSON.parse(item.response), null, 2); } catch { return item.response; }
  }, [item]);

  return (
    <aside className="fixed inset-0 z-40 flex flex-col bg-app-panel lg:static lg:w-[480px] lg:shrink-0 lg:border-l lg:border-app-line">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-app-line px-4">
        <div className="text-[13px] font-medium">
          {item ? `${ACTION_LABEL[item.action_type] ?? item.action_type} · ${langLabel(item.language || '')}` : 'Loading…'}
        </div>
        <IconButton label="Close" onClick={onClose}><X size={15} /></IconButton>
      </div>
      {!item ? (
        <div className="flex flex-1 items-center justify-center text-app-faint"><Spinner className="h-4 w-4" /></div>
      ) : (
        <div className="scroll-thin min-h-0 flex-1 space-y-5 overflow-auto p-4">
          <div className="text-2xs text-app-faint">{parseDbDate(item.created_at).toLocaleString()}</div>
          <Block title="Input" text={item.prompt} />
          <Block title="Output" text={response || '(no output was recorded)'} />
        </div>
      )}
    </aside>
  );
}

function Block({ title, text }: { title: string; text: string }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-2xs font-medium text-app-faint">{title}</h3>
        <CopyButton text={text} />
      </div>
      <pre className="code-out scroll-thin max-h-[60vh] overflow-auto rounded-md border border-app-line bg-app-bg p-3 text-[12px]">{text}</pre>
    </section>
  );
}
