import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

// A static, hand-built rendering of the workspace used on the landing page.
// Kept in HTML (not a screenshot) so it stays sharp and matches the real UI.

const CODE = [
  'def find_duplicates(items):',
  '    seen = []',
  '    dupes = []',
  '    for i in range(len(items)):',
  '        if items[i] in seen:',
  '            dupes.append(items[i])',
  '        seen.append(items[i])',
  '    return dupes',
  '',
  '',
  'def average(values):',
  '    return sum(values) / len(values)',
];

const KEYWORDS = new Set(['def', 'for', 'in', 'if', 'return']);
const BUILTINS = new Set(['range', 'len', 'sum']);

function highlight(line: string): ReactNode[] {
  return line.split(/(\s+|[()[\]:,./])/).filter(Boolean).map((tok, i, arr) => {
    if (KEYWORDS.has(tok)) return <span key={i} className="text-[#D08770]">{tok}</span>;
    if (BUILTINS.has(tok)) return <span key={i} className="text-[#88B4C9]">{tok}</span>;
    if (arr[i - 2] === 'def') return <span key={i} className="text-[#E3C78A]">{tok}</span>;
    return <span key={i}>{tok}</span>;
  });
}

const MARKED: Record<number, 'error' | 'warning'> = { 5: 'warning', 12: 'error' };

export function ProductPreview({ className }: { className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-xl border border-black/80 bg-app-bg text-app-text shadow-[0_30px_80px_-30px_rgba(22,21,15,0.45),0_0_0_1px_rgba(22,21,15,0.06)]', className)}>
      {/* window bar */}
      <div className="flex h-9 items-center gap-3 border-b border-app-line bg-app-panel px-3">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#3A3936]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#3A3936]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#3A3936]" />
        </div>
        <div className="flex h-full items-end gap-px text-xs">
          <div className="flex h-7 items-center gap-2 rounded-t-md border border-b-0 border-app-line bg-app-bg px-3 text-app-text">
            <span className="h-2 w-2 rounded-full bg-[#4B8BBE]" /> utils.py
          </div>
          <div className="hidden h-7 items-center px-3 text-app-faint sm:flex">api.ts</div>
        </div>
      </div>

      <div className="grid md:grid-cols-[1fr_330px]">
        {/* editor */}
        <div className="overflow-hidden border-b border-app-line py-3 font-mono text-[12px] leading-[1.75] md:border-b-0 md:border-r">
          {CODE.map((line, i) => {
            const n = i + 1;
            const mark = MARKED[n];
            return (
              <div
                key={n}
                className={cn(
                  'flex pr-4',
                  mark === 'error' && 'bg-sev-error/10',
                  mark === 'warning' && 'bg-sev-warning/[0.08]',
                )}
              >
                <span className="flex w-10 shrink-0 items-center justify-end gap-1.5 pr-3 text-right text-app-faint">
                  {mark && <span className={cn('h-1.5 w-1.5 rounded-full', mark === 'error' ? 'bg-sev-error' : 'bg-sev-warning')} />}
                  {n}
                </span>
                <span className="whitespace-pre text-[#D6D3CA]">{highlight(line)}</span>
              </div>
            );
          })}
        </div>

        {/* review panel */}
        <div className="bg-app-panel text-[12px]">
          <div className="flex gap-4 border-b border-app-line px-4 text-app-muted">
            {['Generate', 'Review', 'Explain', 'Tests'].map((t) => (
              <span key={t} className={cn('py-2.5', t === 'Review' && 'border-b border-accent text-app-text')}>{t}</span>
            ))}
          </div>
          <div className="space-y-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md border border-sev-warning/40 bg-sev-warning/10 text-lg font-semibold text-sev-warning">C</div>
              <div>
                <div className="font-medium">62 / 100</div>
                <div className="text-app-muted">1 bug · 1 performance · 1 style</div>
              </div>
            </div>
            <p className="leading-relaxed text-app-muted">
              Works for the happy path, but <span className="text-app-text">average</span> crashes on an empty list and the duplicate check is quadratic.
            </p>
            <div className="divide-y divide-app-line rounded-md border border-app-line">
              <PreviewIssue sev="error" line={12} text="ZeroDivisionError when values is empty" />
              <PreviewIssue sev="warning" line={5} text="`in` on a list is O(n); use a set" />
              <PreviewIssue sev="info" line={4} text="Iterate items directly instead of by index" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewIssue({ sev, line, text }: { sev: 'error' | 'warning' | 'info'; line: number; text: string }) {
  const color = { error: 'bg-sev-error', warning: 'bg-sev-warning', info: 'bg-sev-info' }[sev];
  return (
    <div className="flex items-start gap-2.5 px-3 py-2.5">
      <span className={cn('mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full', color)} />
      <span className="flex-1 leading-snug text-app-text">{text}</span>
      <span className="font-mono text-app-faint">L{line}</span>
    </div>
  );
}
