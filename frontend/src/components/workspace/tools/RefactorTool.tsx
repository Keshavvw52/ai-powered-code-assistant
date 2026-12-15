import { useState } from 'react';
import { ChevronRight, Wand2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../lib/api';
import { cn } from '../../../lib/utils';
import { useActiveTab, useEditor } from '../../../store';
import type { RefactorResult, RefactorSuggestion } from '../../../types';
import { Button, EmptyState, Spinner } from '../../ui';
import { CopyButton, RunButton, ToolHeader, requireCode, useRunShortcut } from './shared';

const METRIC_LABEL: Record<string, string> = { complexity: 'Complexity', lines: 'Lines', nestingDepth: 'Nesting' };

/**
 * Work out where a suggestion's "before" code lives in the file and what to
 * put there. An exact match is replaced verbatim. Otherwise we match with
 * surrounding whitespace trimmed (the model often drops the first line's
 * indentation); the file keeps its own leading indent, so the replacement is
 * trimmed too. Ambiguous (repeated) matches are refused.
 */
function planReplacement(source: string, before: string, after: string): { start: number; end: number; text: string } | null {
  const exact = source.indexOf(before);
  if (before && exact !== -1 && source.indexOf(before, exact + 1) === -1) {
    return { start: exact, end: exact + before.length, text: after };
  }
  const trimmed = before.trim();
  if (!trimmed) return null;
  const idx = source.indexOf(trimmed);
  if (idx === -1 || source.indexOf(trimmed, idx + 1) !== -1) return null;
  return { start: idx, end: idx + trimmed.length, text: after.trim() };
}

export default function RefactorTool() {
  const tab = useActiveTab();
  const setContent = useEditor((s) => s.setContent);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ result: RefactorResult; tabId: string; tabTitle: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());

  const run = async () => {
    if (loading || !requireCode(tab, 10)) return;
    setLoading(true);
    try {
      const result = await api.refactor({ language: tab.language, code: tab.content });
      result.suggestions = (result.suggestions ?? []).map((s, i) => ({ ...s, id: s.id || `ref-${i}` }));
      setData({ result, tabId: tab.id, tabTitle: tab.title });
      setApplied(new Set());
      setOpen(result.suggestions[0]?.id ?? null);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useRunShortcut('refactor', run);

  const apply = (s: RefactorSuggestion) => {
    const plan = planReplacement(tab.content, s.beforeCode, s.afterCode);
    if (!plan) {
      toast.error('Couldn’t find that exact code in the file. Copy the new version instead.');
      return;
    }
    setContent(tab.id, tab.content.slice(0, plan.start) + plan.text + tab.content.slice(plan.end));
    setApplied((prev) => new Set(prev).add(s.id));
    toast.success('Applied');
  };

  const r = data?.result;
  const isCurrent = data?.tabId === tab.id;

  return (
    <div className="flex h-full flex-col">
      <ToolHeader title="Refactor" description="Specific changes with before and after. Apply the ones you agree with.">
        <RunButton running={loading} onRun={run}>Suggest refactors</RunButton>
      </ToolHeader>

      {loading && !r && <EmptyState icon={<Spinner className="h-4 w-4" />} title="Looking for improvements" />}
      {!loading && !r && (
        <EmptyState icon={<Wand2 size={22} strokeWidth={1.5} />} title="No suggestions yet">
          Each suggestion shows exactly what would change. Nothing is applied until you say so.
        </EmptyState>
      )}

      {r && (
        <div className={cn('scroll-thin min-h-0 flex-1 overflow-auto', loading && 'opacity-50')}>
          {!isCurrent && (
            <div className="border-b border-app-line bg-app-raised px-4 py-2 text-xs text-app-muted">
              Suggestions for {data!.tabTitle}. Switch back to apply them.
            </div>
          )}
          <div className="border-b border-app-line p-4">
            <p className="text-[13px] leading-relaxed text-app-muted">{r.summary}</p>
            {r.metrics?.before && r.metrics?.after && (
              <div className="mt-4 grid grid-cols-3 divide-x divide-app-line rounded-md border border-app-line">
                {(Object.keys(METRIC_LABEL) as Array<keyof typeof r.metrics.before>).map((k) => {
                  const b = r.metrics!.before[k];
                  const a = r.metrics!.after[k];
                  return (
                    <div key={k} className="px-3 py-2">
                      <div className="text-2xs text-app-faint">{METRIC_LABEL[k]}</div>
                      <div className="mt-0.5 text-[13px] tabular-nums">
                        <span className="text-app-muted">{b}</span>
                        <span className="mx-1.5 text-app-faint">→</span>
                        <span className={a < b ? 'text-sev-ok' : a > b ? 'text-sev-warning' : 'text-app-text'}>{a}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {r.suggestions.length === 0 ? (
            <EmptyState title="Nothing worth changing">The model didn&rsquo;t find a refactor that clearly improves this file.</EmptyState>
          ) : (
            <ul className="divide-y divide-app-line">
              {r.suggestions.map((s) => {
                const isOpen = open === s.id;
                const done = applied.has(s.id);
                return (
                  <li key={s.id}>
                    <button onClick={() => setOpen(isOpen ? null : s.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-app-raised">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] text-app-text">{s.title}</span>
                        <span className="mt-0.5 block text-2xs text-app-faint">{s.type.replace(/_/g, ' ')}{done && ' · applied'}</span>
                      </span>
                      <ChevronRight size={13} className={cn('mt-0.5 shrink-0 text-app-faint transition-transform', isOpen && 'rotate-90')} />
                    </button>
                    {isOpen && (
                      <div className="space-y-3 px-4 pb-4">
                        <p className="text-[13px] leading-relaxed text-app-muted">{s.description}</p>
                        {s.beforeCode && <Diff kind="before" code={s.beforeCode} />}
                        {s.afterCode && <Diff kind="after" code={s.afterCode} />}
                        {s.afterCode && (
                          <div className="flex gap-2">
                            <Button size="sm" variant="primary" disabled={!isCurrent || done} onClick={() => apply(s)}>
                              {done ? 'Applied' : 'Apply to file'}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function Diff({ kind, code }: { kind: 'before' | 'after'; code: string }) {
  const before = kind === 'before';
  return (
    <div className={cn('overflow-hidden rounded-md border', before ? 'border-sev-error/20' : 'border-sev-ok/25')}>
      <div className={cn('flex h-7 items-center justify-between pl-3 pr-1 text-2xs', before ? 'bg-sev-error/[0.06] text-sev-error' : 'bg-sev-ok/[0.07] text-sev-ok')}>
        {before ? 'Before' : 'After'}
        {!before && <CopyButton text={code} />}
      </div>
      <pre className="code-out scroll-thin overflow-x-auto bg-app-bg p-3">{code}</pre>
    </div>
  );
}
