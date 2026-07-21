'use client';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

/** Identidad anónima sin fricción: uuid generado la primera vez, en localStorage. */
export function getUserId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem('jobsherpa_uid');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('jobsherpa_uid', id);
  }
  return id;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string | null,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      'x-user-id': getUserId(),
      ...(options.headers ?? {}),
    },
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      (body && typeof body.message === 'string' && body.message) || `Algo salió mal (${res.status}). Probá de nuevo.`;
    throw new ApiError(res.status, body?.code ?? null, message);
  }
  return body as T;
}
