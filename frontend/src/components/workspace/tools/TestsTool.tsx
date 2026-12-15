import { useState } from 'react';
import { FlaskConical, FilePlus2, ArrowDownToLine } from 'lucide-react';
import { getLangMeta, testFileName } from '../../../lib/languages';
import { downloadText } from '../../../lib/utils';
import { useActiveTab, useEditor } from '../../../store';
import type { Language } from '../../../types';
import { Button, EmptyState } from '../../ui';
import { RunButton, StreamedOutput, ToolHeader, requireCode, useRunShortcut, useStream } from './shared';

export default function TestsTool() {
  const tab = useActiveTab();
  const openTab = useEditor((s) => s.openTab);
  const { output, status, elapsed, start, stop, running } = useStream();
  const [source, setSource] = useState<{ id: string; title: string; language: Language } | null>(null);
  const meta = getLangMeta(tab.language);

  const run = () => {
    if (running || !requireCode(tab)) return;
    setSource({ id: tab.id, title: tab.title, language: tab.language });
    start('/tests', { language: tab.language, code: tab.content });
  };
  useRunShortcut('tests', run);

  const lang = source?.language ?? tab.language;
  const fileName = testFileName(source?.title ?? tab.title, lang);

  return (
    <div className="flex h-full flex-col">
      <ToolHeader title="Tests" description={`A test file for ${meta.label} using ${meta.testFramework}: happy path, edge cases and failures.`}>
        <RunButton running={running} onRun={run} onStop={stop}>Write tests for {tab.title}</RunButton>
      </ToolHeader>

      {status === 'idle' || (status === 'error' && !output) ? (
        <EmptyState icon={<FlaskConical size={22} strokeWidth={1.5} />} title="No tests yet">
          Generated tests are a starting point. Run them locally, and expect to tweak an assertion or two.
        </EmptyState>
      ) : (
        <StreamedOutput
          title={fileName}
          output={output}
          status={status}
          elapsed={elapsed}
          language={getLangMeta(lang).monaco}
          source={source && source.id !== tab.id ? source.title : undefined}
          actions={
            <>
              <Button size="sm" variant="primary" icon={<FilePlus2 size={13} />} onClick={() => openTab({ language: lang, content: output, title: fileName })}>
                Open as {fileName}
              </Button>
              <Button size="sm" variant="ghost" icon={<ArrowDownToLine size={13} />} onClick={() => downloadText(fileName, output)}>Download</Button>
            </>
          }
        />
      )}
    </div>
  );
}
