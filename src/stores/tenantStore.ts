import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TenantState {
  activeTenantId: string | null;
  setActiveTenantId: (tenantId: string | null) => void;
}

export const useTenantStore = create<TenantState>()(
  persist(
    (set) => ({
      activeTenantId: null,
      setActiveTenantId: (activeTenantId) => set({ activeTenantId }),
    }),
    { name: 'active-company' },
  ),
);
