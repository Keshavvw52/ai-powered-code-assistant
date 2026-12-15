import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { streamRequest } from '../../../lib/api';
import { stripFences, modKey, cn } from '../../../lib/utils';
import { useEditor } from '../../../store';
import type { EditorTab, Tool } from '../../../types';
import { Button, IconButton, Kbd } from '../../ui';
import { CodeView } from '../CodeEditor';

export type Status = 'idle' | 'running' | 'done' | 'error';

/** Streams text from an endpoint into local state. */
export function useStream() {
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [elapsed, setElapsed] = useState<number | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cancelRef.current?.(), []);

  const start = useCallback((path: string, body: object, onFinish?: (text: string) => void) => {
    cancelRef.current?.();
    const startedAt = performance.now();
    let text = '';
    setOutput('');
    setElapsed(null);
    setStatus('running');
    cancelRef.current = streamRequest(path, body, {
      onToken: (t) => { text += t; setOutput(text); },
      onDone: () => {
        const clean = stripFences(text);
        setOutput(clean);
        setStatus('done');
        setElapsed((performance.now() - startedAt) / 1000);
        onFinish?.(clean);
      },
      onError: (msg) => {
        setStatus(text ? 'done' : 'error');
        if (text) setOutput(stripFences(text));
        toast.error(msg);
      },
    });
  }, []);

  const stop = useCallback(() => {
    cancelRef.current?.();
    cancelRef.current = null;
    setStatus((s) => (s === 'running' ? 'done' : s));
  }, []);

  return { output, status, elapsed, start, stop, running: status === 'running' };
}

/** Lets the workspace trigger "run" on the active tool via Ctrl/⌘+Enter. */
export function useRunShortcut(tool: Tool, run: () => void) {
  const active = useEditor((s) => s.tool === tool);
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    if (!active) return;
    const handler = () => runRef.current();
    window.addEventListener('workspace:run', handler);
    return () => window.removeEventListener('workspace:run', handler);
  }, [active]);
}

export function requireCode(tab: EditorTab, min = 5): boolean {
  if (tab.content.trim().length < min) {
    toast.error('Add some code to the editor first');
    return false;
  }
  return true;
}

// ── Layout pieces ───────────────────────────────────────────────────────────

export function ToolHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className="shrink-0 space-y-3 border-b border-app-line p-4">
      <div>
        <h2 className="text-[13px] font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-app-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}

export function RunButton({ running, onRun, onStop, children, disabled }: {
  running: boolean; onRun: () => void; onStop?: () => void; children: ReactNode; disabled?: boolean;
}) {
  if (running && onStop) {
    return (
      <Button variant="secondary" className="w-full" onClick={onStop}>
        <span className="h-2 w-2 rounded-[2px] bg-app-text" /> Stop
      </Button>
    );
  }
  return (
    <Button variant="primary" className="w-full" onClick={onRun} loading={running} disabled={disabled}>
      {children}
      {!running && <Kbd className="ml-1 border-white/25 bg-white/10 text-white/80">{modKey} ↵</Kbd>}
    </Button>
  );
}

export function ResultMeta({ status, elapsed, source }: { status: Status; elapsed: number | null; source?: string }) {
  return (
    <span className="flex items-center gap-2 text-2xs text-app-faint">
      {status === 'running' && <span className="flex items-center gap-1.5 text-accent"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />Writing</span>}
      {status === 'done' && elapsed != null && <span>{elapsed.toFixed(1)}s</span>}
      {source && <span className="truncate">from {source}</span>}
    </span>
  );
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <IconButton
      label={label}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
    >
      {copied ? <Check size={14} className="text-sev-ok" /> : <Copy size={14} />}
    </IconButton>
  );
}

/** Output area for streamed code: a header strip, a read-only editor and an action row. */
export function StreamedOutput({ title, output, status, elapsed, language, source, actions, footer }: {
  title: string;
  output: string;
  status: Status;
  elapsed: number | null;
  language: string;
  source?: string;
  actions?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-app-line pl-4 pr-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate text-xs font-medium text-app-text">{title}</span>
          <ResultMeta status={status} elapsed={elapsed} source={source} />
        </div>
        <div className="flex items-center gap-0.5">
          {output && <CopyButton text={output} />}
        </div>
      </div>
      <div className={cn('relative min-h-0 flex-1', status === 'running' && !output && 'flex items-center justify-center')}>
        {status === 'running' && !output ? (
          <span className="text-xs text-app-faint">Waiting for the first tokens…</span>
        ) : (
          <CodeView value={output} language={language} />
        )}
      </div>
      {status !== 'running' && output && actions && (
        <div className="flex shrink-0 flex-wrap gap-2 border-t border-app-line p-3">{actions}</div>
      )}
      {footer}
    </div>
  );
}
