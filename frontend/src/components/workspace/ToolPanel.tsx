import type { ComponentType } from 'react';
import { useEditor } from '../../store';
import type { Tool } from '../../types';
import { cn } from '../../lib/utils';
import GenerateTool from './tools/GenerateTool';
import ReviewTool from './tools/ReviewTool';
import ExplainTool from './tools/ExplainTool';
import DocsTool from './tools/DocsTool';
import TestsTool from './tools/TestsTool';
import TranslateTool from './tools/TranslateTool';
import RefactorTool from './tools/RefactorTool';

export const TOOLS: { id: Tool; label: string; Component: ComponentType }[] = [
  { id: 'review', label: 'Review', Component: ReviewTool },
  { id: 'explain', label: 'Explain', Component: ExplainTool },
  { id: 'generate', label: 'Generate', Component: GenerateTool },
  { id: 'tests', label: 'Tests', Component: TestsTool },
  { id: 'docs', label: 'Docs', Component: DocsTool },
  { id: 'translate', label: 'Translate', Component: TranslateTool },
  { id: 'refactor', label: 'Refactor', Component: RefactorTool },
];

export default function ToolPanel() {
  const { tool, setTool } = useEditor();

  return (
    <aside className="flex min-h-[75vh] w-full min-w-0 flex-col border-t border-app-line bg-app-panel lg:min-h-0 lg:w-[460px] lg:shrink-0 lg:border-l lg:border-t-0">
      <div role="tablist" className="flex h-10 shrink-0 items-stretch overflow-x-auto border-b border-app-line px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TOOLS.map((t, i) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tool === t.id}
            title={`${t.label} (Alt+${i + 1})`}
            onClick={() => setTool(t.id)}
            className={cn(
              'relative shrink-0 px-2 text-xs font-medium transition-colors',
              tool === t.id ? 'text-app-text' : 'text-app-muted hover:text-app-text',
            )}
          >
            {t.label}
            {tool === t.id && <span className="absolute inset-x-2 -bottom-px h-px bg-accent" />}
          </button>
        ))}
      </div>

      {/* Tools stay mounted so results survive switching between them. */}
      {TOOLS.map(({ id, Component }) => (
        <div key={id} role="tabpanel" className={cn('min-h-0 flex-1', tool === id ? 'flex flex-col' : 'hidden')}>
          <Component />
        </div>
      ))}
    </aside>
  );
}
