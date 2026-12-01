 'use client';
import { useEffect } from 'react';
import { useThemeStore } from '@/stores/themeStore';
export default function ThemeInit() {
  const theme = useThemeStore(state => state.theme);
  useEffect(() => { void useThemeStore.persist.rehydrate(); }, []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => useThemeStore.getState().setTheme(useThemeStore.getState().theme);
    apply();
    if (theme !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
  return null;
}
