import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../lib/api';
import { cn } from '../../../lib/utils';
import { useActiveTab, useEditor } from '../../../store';
import type { IssueSeverity, ReviewIssue, ReviewResult } from '../../../types';
import { EmptyState, Spinner } from '../../ui';
import { CopyButton, RunButton, ToolHeader, requireCode, useRunShortcut } from './shared';

const SEV: Record<IssueSeverity, { label: string; dot: string; text: string; rank: number }> = {
  error: { label: 'Error', dot: 'bg-sev-error', text: 'text-sev-error', rank: 0 },
  warning: { label: 'Warning', dot: 'bg-sev-warning', text: 'text-sev-warning', rank: 1 },
  info: { label: 'Info', dot: 'bg-sev-info', text: 'text-sev-info', rank: 2 },
  suggestion: { label: 'Suggestion', dot: 'bg-sev-info', text: 'text-sev-info', rank: 3 },
};

function gradeTone(grade: string) {
  if (grade === 'A' || grade === 'B') return 'border-sev-ok/40 bg-sev-ok/10 text-sev-ok';
  if (grade === 'C') return 'border-sev-warning/40 bg-sev-warning/10 text-sev-warning';
  return 'border-sev-error/40 bg-sev-error/10 text-sev-error';
}

interface Stored { result: ReviewResult; tabId: string; tabTitle: string; code: string }

export default function ReviewTool() {
  const tab = useActiveTab();
  const { setReviewIssues, revealLine } = useEditor();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Stored | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | IssueSeverity>('all');

  // Show markers only while the reviewed file is the one on screen.
  useEffect(() => {
    setReviewIssues(data && data.tabId === tab.id ? data.result.issues : []);
  }, [data, tab.id, setReviewIssues]);

  const run = async () => {
    if (loading || !requireCode(tab, 10)) return;
    setLoading(true);
    try {
      const result = await api.review({ language: tab.language, code: tab.content });
      result.issues = (result.issues ?? []).map((i, idx) => ({ ...i, id: i.id || `issue-${idx}` }));
      setData({ result, tabId: tab.id, tabTitle: tab.title, code: tab.content });
      setOpen(null);
      setFilter('all');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useRunShortcut('review', run);

  const issues = useMemo(() => {
    const list = [...(data?.result.issues ?? [])].sort((a, b) => SEV[a.severity].rank - SEV[b.severity].rank || a.line - b.line);
    return filter === 'all' ? list : list.filter((i) => i.severity === filter);
  }, [data, filter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    data?.result.issues.forEach((i) => { c[i.severity] = (c[i.severity] ?? 0) + 1; });
    return c;
  }, [data]);

  const isCurrent = data?.tabId === tab.id;
  const isStale = isCurrent && data?.code !== tab.content;

  return (
    <div className="flex h-full flex-col">
      <ToolHeader title="Review" description="Bugs, security, performance and style, with a grade for the whole file.">
        <RunButton running={loading} onRun={run}>Review {tab.title}</RunButton>
      </ToolHeader>

      {loading && !data && (
        <EmptyState icon={<Spinner className="h-4 w-4" />} title="Reading through the file">Usually takes 5–15 seconds.</EmptyState>
      )}

      {!loading && !data && (
        <EmptyState icon={<ShieldCheck size={22} strokeWidth={1.5} />} title="No review yet">
          Run a review and findings will be marked in the editor gutter. Click one to jump to it.
        </EmptyState>
      )}

      {data && (
        <div className={cn('scroll-thin min-h-0 flex-1 overflow-auto', loading && 'opacity-50')}>
          {(!isCurrent || isStale) && (
            <div className="flex items-center justify-between gap-3 border-b border-app-line bg-app-raised px-4 py-2 text-xs text-app-muted">
              <span>{!isCurrent ? `Results for ${data.tabTitle}` : 'The file has changed since this review.'}</span>
              {isCurrent && <button onClick={run} className="font-medium text-app-text hover:text-accent">Re-run</button>}
            </div>
          )}

          <div className="border-b border-app-line p-4">
            <div className="flex items-center gap-3">
              <div className={cn('flex h-11 w-11 items-center justify-center rounded-md border text-xl font-semibold', gradeTone(data.result.grade))}>
                {data.result.grade}
              </div>
              <div>
                <div className="text-[13px] font-medium">{data.result.score} / 100</div>
                <div className="text-xs text-app-muted">
                  {data.result.issues.length === 0 ? 'No findings' : `${data.result.issues.length} finding${data.result.issues.length === 1 ? '' : 's'}`}
                </div>
              </div>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-app-muted">{data.result.summary}</p>
            {data.result.stats && (
              <div className="mt-4 grid grid-cols-4 divide-x divide-app-line rounded-md border border-app-line">
                {(['bugs', 'security', 'performance', 'style'] as const).map((k) => (
                  <div key={k} className="px-2 py-2 text-center">
                    <div className="text-sm font-medium tabular-nums">{data.result.stats[k] ?? 0}</div>
                    <div className="text-2xs capitalize text-app-faint">{k}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {data.result.issues.length > 0 && (
            <>
              <div className="flex gap-1 border-b border-app-line px-3 py-2">
                {(['all', 'error', 'warning', 'info', 'suggestion'] as const)
                  .filter((f) => f === 'all' || counts[f])
                  .map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={cn(
                        'rounded px-2 py-1 text-xs transition-colors',
                        filter === f ? 'bg-app-hover text-app-text' : 'text-app-muted hover:text-app-text',
                      )}
                    >
                      {f === 'all' ? 'All' : SEV[f].label} <span className="text-app-faint">{f === 'all' ? data.result.issues.length : counts[f]}</span>
                    </button>
                  ))}
              </div>

              <ul className="divide-y divide-app-line">
                {issues.map((issue) => (
                  <IssueRow
                    key={issue.id}
                    issue={issue}
                    open={open === issue.id}
                    onToggle={() => {
                      setOpen(open === issue.id ? null : issue.id);
                      if (isCurrent) revealLine(issue.line, issue.endLine);
                    }}
                  />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function IssueRow({ issue, open, onToggle }: { issue: ReviewIssue; open: boolean; onToggle: () => void }) {
  const sev = SEV[issue.severity] ?? SEV.info;
  return (
    <li className={cn(open && 'bg-app-raised/60')}>
      <button onClick={onToggle} className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-app-raised">
        <span className={cn('mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full', sev.dot)} />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] leading-snug text-app-text">{issue.description}</span>
          <span className="mt-1 flex items-center gap-2 text-2xs text-app-faint">
            <span className={sev.text}>{sev.label}</span>
            <span>·</span>
            <span className="capitalize">{issue.category}</span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 font-mono text-2xs text-app-faint">
          L{issue.line}{issue.endLine && issue.endLine !== issue.line ? `–${issue.endLine}` : ''}
          <ChevronRight size={12} className={cn('transition-transform', open && 'rotate-90')} />
        </span>
      </button>
      {open && (
        <div className="space-y-3 px-4 pb-4 pl-[34px]">
          <p className="text-[13px] leading-relaxed text-app-muted">{issue.suggestion}</p>
          {issue.fixCode && (
            <div className="overflow-hidden rounded-md border border-app-line bg-app-bg">
              <div className="flex h-8 items-center justify-between border-b border-app-line pl-3 pr-1 text-2xs text-app-faint">
                Suggested fix <CopyButton text={issue.fixCode} label="Copy fix" />
              </div>
              <pre className="code-out scroll-thin overflow-x-auto p-3">{issue.fixCode}</pre>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
