 'use client';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useThemeStore } from '@/stores/themeStore';
export default function ThemeToggle() {
  const { theme, setTheme } = useThemeStore();
  const Icon = theme === 'system' ? Monitor : theme === 'dark' ? Moon : Sun;
  return <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-md hover:bg-accent focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
    <Icon className="pointer-events-none h-5 w-5 text-muted-foreground" aria-hidden="true" />
    <select aria-label="Color theme" title="Color theme" value={theme} onChange={event => setTheme(event.target.value as 'light' | 'dark' | 'system')} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
      <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
    </select>
  </div>;
}
