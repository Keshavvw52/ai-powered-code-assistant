import { useEffect, useState } from 'react';
import { ArrowDownToLine, CornerDownLeft, FilePlus2, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useActiveTab, useEditor } from '../../../store';
import { LANGUAGES, getLangMeta } from '../../../lib/languages';
import { downloadText } from '../../../lib/utils';
import type { Complexity, Language } from '../../../types';
import { Button, EmptyState, Select, Segmented } from '../../ui';
import { RunButton, StreamedOutput, ToolHeader, useRunShortcut, useStream } from './shared';

const COMPLEXITY: { value: Complexity; label: string }[] = [
  { value: 'snippet', label: 'Snippet' },
  { value: 'function', label: 'Function' },
  { value: 'module', label: 'Module' },
  { value: 'boilerplate', label: 'Scaffold' },
];

const EXAMPLES = [
  'Parse an ISO-8601 duration like "PT1H30M" into total seconds',
  'An LRU cache class with get and put in O(1)',
  'Retry an async function with exponential backoff and jitter',
];

export default function GenerateTool() {
  const tab = useActiveTab();
  const { openTab, setContent } = useEditor();
  const [language, setLanguage] = useState<Language>(tab.language);
  const [complexity, setComplexity] = useState<Complexity>('function');
  const [prompt, setPrompt] = useState('');
  const [useContext, setUseContext] = useState(false);
  const [refinement, setRefinement] = useState('');
  const { output, status, elapsed, start, stop, running } = useStream();

  // Follow the open file's language until the user picks one explicitly.
  const [langTouched, setLangTouched] = useState(false);
  useEffect(() => { if (!langTouched) setLanguage(tab.language); }, [tab.language, langTouched]);

  const canUseContext = tab.language === language && tab.content.trim().length > 0;

  const generate = () => {
    if (running) return;
    if (prompt.trim().length < 10) {
      toast.error('Describe what you want in a bit more detail (10+ characters)');
      return;
    }
    start('/generate', {
      language,
      prompt: prompt.trim(),
      complexity,
      existingCode: useContext && canUseContext ? tab.content : undefined,
    });
  };

  const refine = () => {
    if (running || !output) return;
    if (refinement.trim().length < 5) {
      toast.error('Describe the change you want');
      return;
    }
    start('/generate/refine', { language, existingCode: output, refinement: refinement.trim() }, () => setRefinement(''));
  };

  useRunShortcut('generate', generate);

  const meta = getLangMeta(language);
  const insert = () => {
    const sep = tab.content.trim() ? '\n\n' : '';
    setContent(tab.id, tab.content.replace(/\s*$/, '') + sep + output + '\n');
    toast.success(`Added to ${tab.title}`);
  };

  return (
    <div className="flex h-full flex-col">
      <ToolHeader title="Generate" description="Describe what you need. Be specific about inputs, outputs and edge cases.">
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Select
            value={language}
            onChange={(e) => { setLanguage(e.target.value as Language); setLangTouched(true); }}
            aria-label="Language"
          >
            {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </Select>
          <Segmented value={complexity} options={COMPLEXITY} onChange={setComplexity} />
        </div>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); generate(); } }}
          rows={4}
          placeholder="e.g. A function that groups a list of orders by customer and returns the top 3 by total spend"
          className="field resize-none leading-relaxed"
        />
        <label className={`flex items-center gap-2 text-xs ${canUseContext ? 'text-app-muted' : 'text-app-faint'}`}>
          <input
            type="checkbox"
            checked={useContext && canUseContext}
            disabled={!canUseContext}
            onChange={(e) => setUseContext(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-app-line bg-app-bg accent-accent"
          />
          Match the style of {canUseContext ? tab.title : 'the open file (same language only)'}
        </label>
        <RunButton running={running} onRun={generate} onStop={stop}>Generate</RunButton>
      </ToolHeader>

      {status === 'idle' ? (
        <div className="flex-1 overflow-auto p-4">
          <div className="mb-2 text-2xs font-medium text-app-faint">Try one of these</div>
          <div className="space-y-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setPrompt(ex)}
                className="flex w-full items-start gap-2 rounded-md border border-app-line px-3 py-2 text-left text-xs leading-relaxed text-app-muted transition-colors hover:border-app-strong hover:text-app-text"
              >
                <CornerDownLeft size={12} className="mt-0.5 shrink-0 text-app-faint" /> {ex}
              </button>
            ))}
          </div>
        </div>
      ) : status === 'error' && !output ? (
        <EmptyState title="Nothing came back">The request failed before any code was written. Try again.</EmptyState>
      ) : (
        <StreamedOutput
          title={`generated.${meta.ext}`}
          output={output}
          status={status}
          elapsed={elapsed}
          language={meta.monaco}
          actions={
            <>
              <Button size="sm" variant="primary" icon={<FilePlus2 size={13} />} onClick={() => openTab({ language, content: output })}>Open in new tab</Button>
              <Button size="sm" icon={<Plus size={13} />} onClick={insert} disabled={tab.language !== language} title={tab.language !== language ? 'Open file is a different language' : undefined}>
                Append to {tab.title}
              </Button>
              <Button size="sm" variant="ghost" icon={<ArrowDownToLine size={13} />} onClick={() => downloadText(`generated.${meta.ext}`, output)}>Download</Button>
            </>
          }
          footer={
            status === 'done' && output ? (
              <div className="flex shrink-0 gap-2 border-t border-app-line p-3">
                <input
                  value={refinement}
                  onChange={(e) => setRefinement(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') refine(); }}
                  placeholder="Ask for a change: add type hints, make it async…"
                  className="field h-8 py-0"
                />
                <Button size="md" onClick={refine}>Refine</Button>
              </div>
            ) : null
          }
        />
      )}
    </div>
  );
}
