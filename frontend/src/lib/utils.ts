export { clsx as cn } from 'clsx';

/** Remove a wrapping ``` fence if the model added one anyway. */
export function stripFences(text: string): string {
  const match = text.trim().match(/^```[\w+-]*\n([\s\S]*?)\n?```$/);
  return match ? match[1] : text;
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** SQLite returns "YYYY-MM-DD HH:MM:SS" in UTC with no zone marker. */
export function parseDbDate(value: string): Date {
  return new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
}

export function timeAgo(value: string): string {
  const diff = (Date.now() - parseDbDate(value).getTime()) / 1000;
  if (diff < 45) return 'just now';
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.round(diff / 86400)}d ago`;
  return parseDbDate(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const modKey = isMac ? '⌘' : 'Ctrl';
