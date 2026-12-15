import { useEffect, useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import type { EditorTab } from '../../types';
import { Button } from '../ui';

export default function SaveSnippetDialog({ tab, onClose }: { tab: EditorTab; onClose: () => void }) {
  const [title, setTitle] = useState(tab.title.replace(/\.[a-z0-9]+$/i, ''));
  const [tags, setTags] = useState('');
  const [saving, setSaving] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.snippets.create({
        title: title.trim() || tab.title,
        language: tab.language,
        code: tab.content,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10),
      });
      toast.success('Saved to your library');
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="w-[400px] max-w-[calc(100vw-2rem)] rounded-lg border border-app-line bg-app-panel p-0 text-app-text shadow-2xl backdrop:bg-black/60"
    >
      <form onSubmit={save}>
        <div className="border-b border-app-line px-5 py-4">
          <h2 className="text-sm font-semibold">Save to library</h2>
          <p className="mt-0.5 text-xs text-app-muted">Keep a copy of {tab.title} to reuse later.</p>
        </div>
        <div className="space-y-4 px-5 py-4">
          <label className="block">
            <span className="label">Title</span>
            <input autoFocus className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </label>
          <label className="block">
            <span className="label">Tags <span className="text-app-faint">(comma separated, optional)</span></span>
            <input className="field" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="parsing, utils" />
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-app-line px-5 py-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={saving}>Save</Button>
        </div>
      </form>
    </dialog>
  );
}
