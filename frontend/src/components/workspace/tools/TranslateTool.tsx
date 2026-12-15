import { useEffect, useState } from 'react';
import { ArrowRight, Languages, FilePlus2, ArrowDownToLine } from 'lucide-react';
import { LANGUAGES, getLangMeta } from '../../../lib/languages';
import { downloadText } from '../../../lib/utils';
import { useActiveTab, useEditor } from '../../../store';
import type { Language } from '../../../types';
import { Button, EmptyState, LangDot, Select } from '../../ui';
import { RunButton, StreamedOutput, ToolHeader, requireCode, useRunShortcut, useStream } from './shared';

export default function TranslateTool() {
  const tab = useActiveTab();
  const openTab = useEditor((s) => s.openTab);
  const [target, setTarget] = useState<Language>(tab.language === 'typescript' ? 'go' : 'typescript');
  const [source, setSource] = useState<{ id: string; title: string; target: Language } | null>(null);
  const { output, status, elapsed, start, stop, running } = useStream();
  const from = getLangMeta(tab.language);

  useEffect(() => {
    if (target === tab.language) setTarget(LANGUAGES.find((l) => l.id !== tab.language)!.id);
  }, [tab.language, target]);

  const run = () => {
    if (running || !requireCode(tab)) return;
    setSource({ id: tab.id, title: tab.title, target });
    start('/translate', { sourceLanguage: tab.language, targetLanguage: target, code: tab.content });
  };
  useRunShortcut('translate', run);

  const outLang = getLangMeta(source?.target ?? target);
  const fileName = `${(source?.title ?? tab.title).replace(/\.[a-z0-9]+$/i, '')}.${outLang.ext}`;

  return (
    <div className="flex h-full flex-col">
      <ToolHeader title="Translate" description="Port the open file to another language, written the way that language is usually written.">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex h-8 items-center gap-2 rounded-md border border-app-line px-2.5 text-[13px] text-app-muted">
            <LangDot color={from.color} /> {from.label}
          </div>
          <ArrowRight size={14} className="text-app-faint" />
          <Select value={target} onChange={(e) => setTarget(e.target.value as Language)} aria-label="Target language">
            {LANGUAGES.filter((l) => l.id !== tab.language).map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </Select>
        </div>
        <RunButton running={running} onRun={run} onStop={stop}>Translate to {getLangMeta(target).label}</RunButton>
      </ToolHeader>

      {status === 'idle' || (status === 'error' && !output) ? (
        <EmptyState icon={<Languages size={22} strokeWidth={1.5} />} title="Nothing translated yet">
          Libraries are mapped to their closest equivalents, with comments where the two languages differ.
        </EmptyState>
      ) : (
        <StreamedOutput
          title={fileName}
          output={output}
          status={status}
          elapsed={elapsed}
          language={outLang.monaco}
          source={source && source.id !== tab.id ? source.title : undefined}
          actions={
            <>
              <Button size="sm" variant="primary" icon={<FilePlus2 size={13} />} onClick={() => openTab({ language: outLang.id, content: output, title: fileName })}>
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
