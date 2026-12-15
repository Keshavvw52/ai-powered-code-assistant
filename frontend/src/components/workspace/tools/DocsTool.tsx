import { FileText, FilePlus2, ArrowUpToLine } from 'lucide-react';
import toast from 'react-hot-toast';
import { getLangMeta } from '../../../lib/languages';
import { useActiveTab, useEditor } from '../../../store';
import { Button, EmptyState } from '../../ui';
import { RunButton, StreamedOutput, ToolHeader, requireCode, useRunShortcut, useStream } from './shared';
import { useState } from 'react';

export default function DocsTool() {
  const tab = useActiveTab();
  const { setContent, openTab } = useEditor();
  const { output, status, elapsed, start, stop, running } = useStream();
  const [source, setSource] = useState<{ id: string; title: string; language: typeof tab.language } | null>(null);
  const meta = getLangMeta(tab.language);

  const run = () => {
    if (running || !requireCode(tab)) return;
    setSource({ id: tab.id, title: tab.title, language: tab.language });
    start('/document', { language: tab.language, code: tab.content });
  };
  useRunShortcut('docs', run);

  const outMeta = getLangMeta(source?.language ?? tab.language);

  return (
    <div className="flex h-full flex-col">
      <ToolHeader title="Docs" description={`Doc comments for every function and class, written as ${meta.docFormat}.`}>
        <RunButton running={running} onRun={run} onStop={stop}>Document {tab.title}</RunButton>
      </ToolHeader>

      {status === 'idle' || (status === 'error' && !output) ? (
        <EmptyState icon={<FileText size={22} strokeWidth={1.5} />} title="No docs generated yet">
          Parameters, return values, errors and a usage example, in the format your language expects.
        </EmptyState>
      ) : (
        <StreamedOutput
          title="Documentation"
          output={output}
          status={status}
          elapsed={elapsed}
          language={outMeta.monaco}
          source={source && source.id !== tab.id ? source.title : undefined}
          actions={
            <>
              <Button
                size="sm"
                variant="primary"
                icon={<ArrowUpToLine size={13} />}
                disabled={source?.id !== tab.id}
                onClick={() => { setContent(tab.id, `${output.trim()}\n\n${tab.content}`); toast.success(`Added to the top of ${tab.title}`); }}
              >
                Insert at top of file
              </Button>
              <Button size="sm" icon={<FilePlus2 size={13} />} onClick={() => openTab({ language: source?.language ?? tab.language, content: output, title: `docs.${outMeta.ext}` })}>
                Open in new tab
              </Button>
            </>
          }
        />
      )}
    </div>
  );
}
