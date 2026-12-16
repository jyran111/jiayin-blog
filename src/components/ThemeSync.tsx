'use client';

import { useEffect } from 'react';
import { useBlogStore } from '@/store/useBlogStore';

export function ThemeSync() {
  const theme = useBlogStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return null;
}
