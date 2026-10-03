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
