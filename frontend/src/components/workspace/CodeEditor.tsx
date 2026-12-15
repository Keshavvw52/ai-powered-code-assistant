import { useCallback, useEffect, useRef } from 'react';
import Editor, { type BeforeMount, type OnMount } from '@monaco-editor/react';
import type * as Monaco from 'monaco-editor';
import { useActiveTab, useEditor } from '../../store';
import { getLangMeta } from '../../lib/languages';
import { Spinner } from '../ui';

export const THEME = 'workspace-dark';

export const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme(THEME, {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '6E6B62', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'D08770' },
      { token: 'string', foreground: 'A3BE8C' },
      { token: 'number', foreground: 'D8B572' },
      { token: 'type', foreground: '88B4C9' },
      { token: 'identifier', foreground: 'D6D3CA' },
      { token: 'delimiter', foreground: '9C998F' },
    ],
    colors: {
      'editor.background': '#0D0D0C',
      'editor.foreground': '#D6D3CA',
      'editorLineNumber.foreground': '#4A4944',
      'editorLineNumber.activeForeground': '#9C998F',
      'editor.lineHighlightBackground': '#161615',
      'editor.lineHighlightBorder': '#00000000',
      'editor.selectionBackground': '#E8590C33',
      'editor.inactiveSelectionBackground': '#E8590C1A',
      'editorCursor.foreground': '#E8590C',
      'editorIndentGuide.background1': '#1F1F1D',
      'editorIndentGuide.activeBackground1': '#34332F',
      'editorWidget.background': '#1A1A18',
      'editorWidget.border': '#262624',
      'editorHoverWidget.background': '#1A1A18',
      'editorHoverWidget.border': '#34332F',
      'editorSuggestWidget.background': '#1A1A18',
      'editorSuggestWidget.border': '#262624',
      'editorSuggestWidget.selectedBackground': '#262624',
      'scrollbarSlider.background': '#34332F80',
      'scrollbarSlider.hoverBackground': '#4A4944',
      'editorGutter.background': '#0D0D0C',
      'editorOverviewRuler.border': '#00000000',
    },
  });
};

export const baseOptions: Monaco.editor.IStandaloneEditorConstructionOptions = {
  fontSize: 13,
  lineHeight: 21,
  fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  renderLineHighlight: 'line',
  overviewRulerLanes: 0,
  hideCursorInOverviewRuler: true,
  scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8, useShadows: false },
  padding: { top: 14, bottom: 14 },
  tabSize: 4,
  smoothScrolling: true,
  cursorBlinking: 'smooth',
  bracketPairColorization: { enabled: false },
  guides: { indentation: true },
  fixedOverflowWidgets: true,
};

const Loading = () => (
  <div className="flex h-full items-center justify-center text-app-faint"><Spinner /></div>
);

interface CodeEditorProps {
  onCursorChange?: (pos: { line: number; column: number }) => void;
  onCommand?: (command: string) => void;
}

export default function CodeEditor({ onCursorChange, onCommand }: CodeEditorProps) {
  const tab = useActiveTab();
  const setContent = useEditor((s) => s.setContent);
  const issues = useEditor((s) => s.reviewIssues);
  const reveal = useEditor((s) => s.reveal);
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const decorations = useRef<Monaco.editor.IEditorDecorationsCollection | null>(null);
  const commandRef = useRef(onCommand);
  commandRef.current = onCommand;

  const handleMount: OnMount = useCallback((editor, monaco) => {
    editorRef.current = editor;
    decorations.current = editor.createDecorationsCollection();

    const { KeyMod, KeyCode } = monaco;
    editor.addCommand(KeyMod.CtrlCmd | KeyCode.Enter, () => commandRef.current?.('run'));
    const digits = [KeyCode.Digit1, KeyCode.Digit2, KeyCode.Digit3, KeyCode.Digit4, KeyCode.Digit5, KeyCode.Digit6, KeyCode.Digit7];
    digits.forEach((code, i) => editor.addCommand(KeyMod.Alt | code, () => commandRef.current?.(`tool:${i}`)));

    editor.onDidChangeCursorPosition((e) => onCursorChange?.({ line: e.position.lineNumber, column: e.position.column }));
    editor.focus();
  }, [onCursorChange]);

  // Review markers
  useEffect(() => {
    const model = editorRef.current?.getModel();
    if (!decorations.current || !model) return;
    const lineCount = model.getLineCount();
    const out: Monaco.editor.IModelDeltaDecoration[] = [];
    for (const issue of issues) {
      if (issue.line < 1 || issue.line > lineCount) continue;
      const end = Math.min(Math.max(issue.endLine || issue.line, issue.line), lineCount);
      // One gutter dot on the first line of each finding.
      out.push({
        range: { startLineNumber: issue.line, startColumn: 1, endLineNumber: issue.line, endColumn: 1 },
        options: {
          glyphMarginClassName: `review-glyph-${issue.severity}`,
          glyphMarginHoverMessage: { value: `**${issue.description}**\n\n${issue.suggestion}` },
        },
      });
      // Tint only focused, important findings; file-wide style notes would paint everything.
      const important = issue.severity === 'error' || issue.severity === 'warning';
      if (important && end - issue.line < 6) {
        out.push({
          range: { startLineNumber: issue.line, startColumn: 1, endLineNumber: end, endColumn: 1 },
          options: { isWholeLine: true, className: `review-line-${issue.severity}` },
        });
      }
    }
    decorations.current.set(out);
  }, [issues, tab.id]);

  // Jump to line requests
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !reveal) return;
    const end = reveal.endLine ?? reveal.line;
    editor.revealLinesInCenter(reveal.line, end);
    editor.setPosition({ lineNumber: reveal.line, column: 1 });
    const flash = editor.createDecorationsCollection([
      { range: { startLineNumber: reveal.line, startColumn: 1, endLineNumber: end, endColumn: 1 }, options: { isWholeLine: true, className: 'flash-line' } },
    ]);
    editor.focus();
    const t = setTimeout(() => flash.clear(), 900);
    return () => { clearTimeout(t); flash.clear(); };
  }, [reveal]);

  return (
    <Editor
      path={tab.id}
      value={tab.content}
      language={getLangMeta(tab.language).monaco}
      theme={THEME}
      beforeMount={defineTheme}
      onMount={handleMount}
      loading={<Loading />}
      onChange={(value) => setContent(tab.id, value ?? '')}
      options={{ ...baseOptions, glyphMargin: true, lineNumbersMinChars: 3 }}
    />
  );
}

/** Read-only viewer for generated output. */
export function CodeView({ value, language }: { value: string; language: string }) {
  return (
    <Editor
      value={value}
      language={language}
      theme={THEME}
      beforeMount={defineTheme}
      loading={<Loading />}
      options={{
        ...baseOptions,
        readOnly: true,
        domReadOnly: true,
        fontSize: 12.5,
        lineHeight: 20,
        lineNumbers: 'off',
        folding: false,
        glyphMargin: false,
        lineDecorationsWidth: 14,
        renderLineHighlight: 'none',
        padding: { top: 12, bottom: 12 },
        contextmenu: false,
      }}
    />
  );
}
