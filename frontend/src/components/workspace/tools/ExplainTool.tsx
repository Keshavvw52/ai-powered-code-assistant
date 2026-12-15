import { useState, type ReactNode } from 'react';
import { BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../lib/api';
import { cn } from '../../../lib/utils';
import { useActiveTab, useEditor } from '../../../store';
import type { ExplainDepth, ExplainResult } from '../../../types';
import { EmptyState, Segmented, Spinner } from '../../ui';
import { CopyButton, RunButton, ToolHeader, requireCode, useRunShortcut } from './shared';

const DEPTHS: { value: ExplainDepth; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'expert', label: 'Expert' },
];

export default function ExplainTool() {
  const tab = useActiveTab();
  const revealLine = useEditor((s) => s.revealLine);
  const [depth, setDepth] = useState<ExplainDepth>('intermediate');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ result: ExplainResult; tabId: string; tabTitle: string } | null>(null);

  const run = async () => {
    if (loading || !requireCode(tab)) return;
    setLoading(true);
    try {
      const result = await api.explain({ language: tab.language, code: tab.content, depth });
      setData({ result, tabId: tab.id, tabTitle: tab.title });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useRunShortcut('explain', run);

  const r = data?.result;
  const isCurrent = data?.tabId === tab.id;

  return (
    <div className="flex h-full flex-col">
      <ToolHeader title="Explain" description="A walkthrough of what the code does and why, pitched at the level you choose.">
        <Segmented value={depth} options={DEPTHS} onChange={setDepth} />
        <RunButton running={loading} onRun={run}>Explain {tab.title}</RunButton>
      </ToolHeader>

      {loading && !r && <EmptyState icon={<Spinner className="h-4 w-4" />} title="Working through it" />}
      {!loading && !r && (
        <EmptyState icon={<BookOpen size={22} strokeWidth={1.5} />} title="Nothing explained yet">
          Good for code you inherited, or code you wrote at 2am.
        </EmptyState>
      )}

      {r && (
        <div className={cn('scroll-thin min-h-0 flex-1 space-y-6 overflow-auto p-4 text-[13px]', loading && 'opacity-50')}>
          {!isCurrent && <div className="text-xs text-app-faint">Explanation of {data!.tabTitle}</div>}

          <p className="text-[14px] font-medium leading-relaxed text-app-text">{r.overview}</p>

          <Section title="How it works">
            <div className="space-y-3 leading-relaxed text-app-muted">
              {r.explanation.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </Section>

          {r.complexity && (r.complexity.time || r.complexity.space) && (
            <Section title="Complexity">
              <div className="grid grid-cols-2 divide-x divide-app-line rounded-md border border-app-line">
                <Stat label="Time" value={r.complexity.time} />
                <Stat label="Space" value={r.complexity.space} />
              </div>
              {r.complexity.notes && <p className="mt-2 text-xs leading-relaxed text-app-muted">{r.complexity.notes}</p>}
              {r.algorithm && <p className="mt-2 text-xs text-app-muted">Pattern: <span className="text-app-text">{r.algorithm}</span></p>}
            </Section>
          )}

          {r.parameters && r.parameters.length > 0 && (
            <Section title="Parameters">
              <dl className="divide-y divide-app-line rounded-md border border-app-line">
                {r.parameters.map((p) => (
                  <div key={p.name} className="px-3 py-2">
                    <dt className="flex items-baseline gap-2 font-mono text-xs">
                      <span className="text-app-text">{p.name}</span>
                      <span className="text-app-faint">{p.type}</span>
                    </dt>
                    <dd className="mt-0.5 text-xs leading-relaxed text-app-muted">{p.description}</dd>
                  </div>
                ))}
              </dl>
              {r.returns && <p className="mt-2 text-xs leading-relaxed text-app-muted"><span className="text-app-text">Returns</span> {r.returns}</p>}
            </Section>
          )}

          {r.lineAnnotations && r.lineAnnotations.length > 0 && (
            <Section title="Line by line">
              <ol className="space-y-1">
                {r.lineAnnotations.map((a, i) => (
                  <li key={i}>
                    <button
                      onClick={() => isCurrent && revealLine(a.line, a.endLine)}
                      className={cn('flex w-full gap-3 rounded-md px-2 py-1.5 text-left', isCurrent && 'hover:bg-app-raised')}
                    >
                      <span className="w-12 shrink-0 font-mono text-2xs leading-5 text-app-faint">
                        {a.endLine && a.endLine !== a.line ? `${a.line}–${a.endLine}` : a.line}
                      </span>
                      <span className="text-xs leading-5 text-app-muted">{a.note}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {r.exampleUsage && (
            <Section title="Example" action={<CopyButton text={r.exampleUsage} />}>
              <pre className="code-out scroll-thin overflow-x-auto rounded-md border border-app-line bg-app-bg p-3">{r.exampleUsage}</pre>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-2xs font-medium text-app-faint">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-3 py-2">
      <div className="text-2xs text-app-faint">{label}</div>
      <div className={cn("mt-0.5 text-app-text", value && value.length > 14 ? "text-xs leading-relaxed" : "font-mono text-[13px]")}>{value || "–"}</div>
    </div>
  );
}
