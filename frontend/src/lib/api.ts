import type {
  Language, ExplainDepth, ReviewResult, ExplainResult, RefactorResult, Snippet, HistoryItem, User,
} from '../types';

const BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'auth_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: headers(),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the server. It may be waking up, so try again in a few seconds.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  return data as T;
}

type AuthResponse = { token: string; user: User };

export const api = {
  auth: {
    signup: (data: { name: string; email: string; password: string }) => request<AuthResponse>('POST', '/auth/signup', data),
    login: (data: { email: string; password: string }) => request<AuthResponse>('POST', '/auth/login', data),
    me: () => request<{ user: User }>('GET', '/auth/me'),
  },

  review: (data: { language: Language; code: string }) => request<ReviewResult>('POST', '/review', data),
  explain: (data: { language: Language; code: string; depth: ExplainDepth }) => request<ExplainResult>('POST', '/explain', data),
  refactor: (data: { language: Language; code: string }) => request<RefactorResult>('POST', '/refactor', data),

  snippets: {
    list: (params: { search?: string; language?: Language | '' } = {}) => {
      const q = new URLSearchParams();
      if (params.search) q.set('search', params.search);
      if (params.language) q.set('language', params.language);
      const qs = q.toString();
      return request<{ snippets: Snippet[] }>('GET', `/snippets${qs ? `?${qs}` : ''}`);
    },
    create: (data: { title: string; language: Language; code: string; tags: string[] }) =>
      request<{ snippet: Snippet }>('POST', '/snippets', data),
    remove: (id: number) => request<{ success: boolean }>('DELETE', `/snippets/${id}`),
  },

  history: {
    list: () => request<{ history: HistoryItem[] }>('GET', '/history?limit=100'),
    get: (id: number) => request<{ item: HistoryItem }>('GET', `/history/${id}`),
    clear: () => request<{ success: boolean }>('DELETE', '/history'),
  },
};

export interface StreamHandlers {
  onToken: (token: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
}

/** POST to a streaming endpoint and read Server-Sent Events. Returns an abort fn. */
export function streamRequest(path: string, body: object, handlers: StreamHandlers): () => void {
  const controller = new AbortController();
  let finished = false;
  const finish = (fn: () => void) => {
    if (finished) return;
    finished = true;
    fn();
  };

  (async () => {
    try {
      const res = await fetch(`${BASE}${path}`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ ...body, stream: true }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        finish(() => handlers.onError(err.error || `Request failed (${res.status})`));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const event of events) {
          const line = event.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.token) handlers.onToken(data.token);
            if (data.error) finish(() => handlers.onError(data.error));
            if (data.done) finish(handlers.onDone);
          } catch { /* ignore partial frames */ }
        }
      }
      // Stream closed without an explicit done/error frame.
      finish(() => handlers.onError('The connection closed before the response finished.'));
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      finish(() => handlers.onError('Could not reach the server. Check your connection and try again.'));
    }
  })();

  return () => {
    finished = true;
    controller.abort();
  };
}
