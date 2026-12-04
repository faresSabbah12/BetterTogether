/**
 * Backend calls. The API is OPTIONAL: when `VITE_API_URL` is not set the app
 * runs fully as a static educational site and every server-backed feature
 * (story submission, contact form) presents itself as "coming soon" rather
 * than pretending to accept data.
 */
const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export const isApiConfigured = BASE_URL.length > 0;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (!isApiConfigured) throw new ApiError('API is not configured', 0);

  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new ApiError(body || response.statusText, response.status);
  }

  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

export type Story = {
  id: string;
  displayName: string;
  ageRange: string | null;
  title: string;
  body: string;
  publishedAt: string;
};

// --- Story submissions (signed-in authors; the server only returns the caller's own) ---

/** `displayName` is ignored by the server when `isAnonymous`: the public never gets a name. */
export type StoryInput = {
  displayName: string;
  ageRange: string;
  title: string;
  body: string;
  isAnonymous: boolean;
};

/** `returned`: sent back for changes — the author can edit it, which resends it as `pending`. */
export type StoryStatus = 'pending' | 'returned' | 'approved' | 'rejected';

/** The author may edit or withdraw a story until it is approved or rejected for good. */
export const canAuthorChange = (status: StoryStatus) =>
  status === 'pending' || status === 'returned';

export type MyStoryDto = Omit<StoryInput, 'ageRange'> & {
  id: string;
  ageRange: string | null;
  status: StoryStatus;
  createdAt: string;
  updatedAt: string | null;
  reviewedAt: string | null;
  /** Why it was rejected or returned, shown to the author. Kept after a resend. */
  moderatorNote: string | null;
};

/** `authorName` is the real name from the account: moderators only. `featured`: on the home page. */
export type AdminStoryDto = MyStoryDto & {
  authorName: string | null;
  reportCount: number;
  featured: boolean;
};

/** What a moderator may change in an anonymous story. Mirrors StoryModeratorEdit in Contracts.cs. */
export type StoryModeratorEdit = Pick<StoryInput, 'ageRange' | 'title' | 'body'>;

/** Most stories the home page slider shows; mirrors MaxFeatured in Program.cs. */
export const MAX_FEATURED = 5;

export const storiesApi = (token: string | null) => {
  const headers = { Authorization: `Bearer ${token}` };
  const body = (input: StoryInput) => JSON.stringify({ ...input, consent: true });
  return {
    mine: () => api<MyStoryDto[]>('/api/stories/mine', { headers }),
    submit: (input: StoryInput) =>
      api<MyStoryDto>('/api/stories', { method: 'POST', body: body(input), headers }),
    update: (id: string, input: StoryInput) =>
      api<MyStoryDto>(`/api/stories/mine/${id}`, { method: 'PUT', body: body(input), headers }),
    remove: (id: string) => api<void>(`/api/stories/mine/${id}`, { method: 'DELETE', headers }),
  };
};

// --- Story moderation (admins only; the server re-checks the role) ---

export const adminStoriesApi = (token: string | null) => {
  const headers = { Authorization: `Bearer ${token}` };
  const url = (id: string, action = '') => `/api/admin/stories/${id}${action && `/${action}`}`;
  return {
    list: () => api<AdminStoryDto[]>('/api/admin/stories', { headers }),
    approve: (id: string) => api<AdminStoryDto>(url(id, 'approve'), { method: 'POST', headers }),
    /** `reject` closes it for good; `return` sends it back to the author to change. */
    decide: (id: string, action: 'reject' | 'return', note: string) =>
      api<AdminStoryDto>(url(id, action), {
        method: 'POST',
        body: JSON.stringify({ note }),
        headers,
      }),
    /** Anonymous stories only — the server answers 409 for a named one. */
    edit: (id: string, input: StoryModeratorEdit) =>
      api<AdminStoryDto>(url(id), { method: 'PUT', body: JSON.stringify(input), headers }),
    feature: (id: string, on: boolean) =>
      api<AdminStoryDto>(url(id, 'feature'), { method: on ? 'POST' : 'DELETE', headers }),
    remove: (id: string) => api<void>(url(id), { method: 'DELETE', headers }),
  };
};

// --- Contact requests (signed-in users; the server only returns the caller's own) ---

export type ContactInput = { name: string; email: string; subject: string; message: string };

export type ContactRequestDto = ContactInput & {
  id: string;
  createdAt: string;
  updatedAt: string | null;
  handled: boolean;
  seenAt: string | null;
  reply: string | null;
  repliedAt: string | null;
};

export const contactApi = (token: string | null) => {
  const headers = { Authorization: `Bearer ${token}` };
  return {
    list: () => api<ContactRequestDto[]>('/api/contact', { headers }),
    send: (input: ContactInput) =>
      api<ContactRequestDto>('/api/contact', {
        method: 'POST',
        body: JSON.stringify(input),
        headers,
      }),
    update: (id: string, input: ContactInput) =>
      api<ContactRequestDto>(`/api/contact/${id}`, {
        method: 'PUT',
        body: JSON.stringify(input),
        headers,
      }),
    remove: (id: string) => api<void>(`/api/contact/${id}`, { method: 'DELETE', headers }),
  };
};

// --- Every user's contact requests (admins only; the server re-checks the role) ---

export const adminContactApi = (token: string | null) => {
  const headers = { Authorization: `Bearer ${token}` };
  return {
    list: () => api<ContactRequestDto[]>('/api/admin/contact', { headers }),
    seen: (id: string) => api<void>(`/api/admin/contact/${id}/seen`, { method: 'POST', headers }),
    reply: (id: string, reply: string) =>
      api<ContactRequestDto>(`/api/admin/contact/${id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ reply }),
        headers,
      }),
    editReply: (id: string, reply: string) =>
      api<ContactRequestDto>(`/api/admin/contact/${id}/reply`, {
        method: 'PUT',
        body: JSON.stringify({ reply }),
        headers,
      }),
  };
};

// --- Notifications (signed-in users; the server only returns the caller's own) ---

export type NotificationDto = {
  id: string;
  kind: 'contact-answered' | 'story-approved' | 'story-rejected' | 'story-returned';
  refId: string | null;
  title: string;
  createdAt: string;
  read: boolean;
};

export const notificationsApi = (token: string | null) => {
  const headers = { Authorization: `Bearer ${token}` };
  return {
    list: () => api<NotificationDto[]>('/api/notifications', { headers }),
    markRead: (id: string) =>
      api<void>(`/api/notifications/${id}/read`, { method: 'POST', headers }),
    markAllRead: () => api<void>('/api/notifications/read-all', { method: 'POST', headers }),
  };
};

// --- Symptom tracker (signed-in users; the server only returns the caller's own rows) ---

export type SymptomEntryDto = {
  id: string;
  date: string;
  symptom: string;
  customSymptom?: string | null;
  intensity: number;
  sleepImpact: string;
  notes: string;
};

/** `stale`: the entries changed since this advice was written. */
export type SymptomAdviceDto = {
  ar: string[];
  en: string[];
  generatedAt: string;
  stale: boolean;
};

export const trackerApi = (token: string | null) => {
  const headers = { Authorization: `Bearer ${token}` };
  return {
    list: () => api<SymptomEntryDto[]>('/api/symptom-entries', { headers }),
    add: (entry: Omit<SymptomEntryDto, 'id'>) =>
      api<SymptomEntryDto>('/api/symptom-entries', {
        method: 'POST',
        body: JSON.stringify(entry),
        headers,
      }),
    remove: (id: string) => api<void>(`/api/symptom-entries/${id}`, { method: 'DELETE', headers }),
    clear: () => api<void>('/api/symptom-entries', { method: 'DELETE', headers }),
    /** The saved AI advice (both languages), or undefined when none exists yet. */
    getAdvice: () => api<SymptomAdviceDto | undefined>('/api/symptom-entries/advice', { headers }),
    /** Writes fresh advice from the last 30 days and saves it. */
    generateAdvice: () =>
      api<SymptomAdviceDto>('/api/symptom-entries/advice', { method: 'POST', headers }),
  };
};

// --- Noor chat history (signed-in users; the server only returns the caller's own chats) ---

/** One saved turn. Only excerpt ids are stored; the browser rebuilds the links itself. */
export type ChatTurnDto = {
  question: string;
  text?: string | null;
  safety?: string | null;
  matchIds: string[];
};

export type ChatSummaryDto = { id: string; title: string; updatedAt: string };

export type ChatDto = ChatSummaryDto & { turns: ChatTurnDto[] };

export const chatsApi = (token: string | null) => {
  const headers = { Authorization: `Bearer ${token}` };
  return {
    list: () => api<ChatSummaryDto[]>('/api/chats', { headers }),
    get: (id: string) => api<ChatDto>(`/api/chats/${id}`, { headers }),
    /** Starts a chat with its first turn; the server makes the title from the question. */
    create: (turn: ChatTurnDto) =>
      api<ChatSummaryDto>('/api/chats', { method: 'POST', body: JSON.stringify(turn), headers }),
    append: (id: string, turn: ChatTurnDto) =>
      api<void>(`/api/chats/${id}/turns`, { method: 'POST', body: JSON.stringify(turn), headers }),
    remove: (id: string) => api<void>(`/api/chats/${id}`, { method: 'DELETE', headers }),
    clear: () => api<void>('/api/chats', { method: 'DELETE', headers }),
  };
};
