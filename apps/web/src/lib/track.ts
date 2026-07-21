'use client';

import { API_URL, getUserId } from './api';

type Module = 'landing' | 'profile' | 'verify' | 'ai-config' | 'matches' | 'prep';

/** Analytics mínimo (req. 7): evento + módulo + anonId. Fire-and-forget. */
export function track(event: string, module: Module): void {
  const anonId = getUserId();
  if (!anonId) return;
  fetch(`${API_URL}/analytics/event`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ anonId, event, module }),
    keepalive: true,
  }).catch(() => {
    /* nunca rompemos la UI por analytics */
  });
}
