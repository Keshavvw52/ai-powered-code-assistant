import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useEditor } from '../../store';
import { getLangMeta } from '../../lib/languages';
import { cn } from '../../lib/utils';
import { IconButton, LangDot } from '../ui';

export default function EditorTabs() {
  const { tabs, activeTabId, setActiveTab, closeTab, openTab, renameTab } = useEditor();
  const [editing, setEditing] = useState<string | null>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => { activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [activeTabId]);

  return (
    <div className="flex min-w-0 flex-1 items-stretch">
      <div className="scroll-thin flex min-w-0 items-stretch overflow-x-auto">
        {tabs.map((tab) => {
          const active = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              ref={active ? activeRef : undefined}
              onMouseDown={(e) => { if (e.button === 1) { e.preventDefault(); closeTab(tab.id); } }}
              className={cn(
                'group relative flex shrink-0 items-center gap-2 border-r border-app-line pl-3 pr-1.5 text-[13px]',
                active ? 'bg-app-bg text-app-text' : 'text-app-muted hover:bg-app-raised hover:text-app-text',
              )}
            >
              {active && <span className="absolute inset-x-0 top-0 h-px bg-accent" />}
              <LangDot color={getLangMeta(tab.language).color} />
              {editing === tab.id ? (
                <input
                  autoFocus
                  defaultValue={tab.title}
                  onFocus={(e) => e.target.setSelectionRange(0, e.target.value.lastIndexOf('.') > 0 ? e.target.value.lastIndexOf('.') : e.target.value.length)}
                  onBlur={(e) => { const v = e.target.value.trim(); if (v) renameTab(tab.id, v); setEditing(null); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    if (e.key === 'Escape') setEditing(null);
                  }}
                  className="w-32 rounded border border-app-strong bg-app-bg px-1 text-[13px] text-app-text outline-none"
                />
              ) : (
                <button
                  onClick={() => setActiveTab(tab.id)}
                  onDoubleClick={() => setEditing(tab.id)}
                  className="max-w-[180px] truncate py-2.5"
                  title={`${tab.title} (double-click to rename)`}
                >
                  {tab.title}
                </button>
              )}
              <button
                aria-label={`Close ${tab.title}`}
                onClick={() => closeTab(tab.id)}
                className={cn('rounded p-0.5 text-app-faint hover:bg-app-hover hover:text-app-text', active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')}
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex items-center px-1.5">
        <IconButton label="New file" onClick={() => openTab()}><Plus size={15} /></IconButton>
      </div>
    </div>
  );
}
