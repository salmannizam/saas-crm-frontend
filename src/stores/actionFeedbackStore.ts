import { create } from 'zustand';
export const useActionFeedback = create<{ message: string; error: boolean; show: (message: string, error?: boolean) => void; clear: () => void }>(set => ({
  message: '', error: false,
  show: (message, error = false) => set({ message, error }),
  clear: () => set({ message: '' }),
}));
