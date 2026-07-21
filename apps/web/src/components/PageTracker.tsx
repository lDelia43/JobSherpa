'use client';

import { useEffect } from 'react';
import { track } from '@/lib/track';

export function PageTracker({ module }: { module: Parameters<typeof track>[1] }) {
  useEffect(() => {
    track('page_view', module);
  }, [module]);
  return null;
}
