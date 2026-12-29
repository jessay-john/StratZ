import { create } from 'zustand';

export interface AppNotification { id: string; level: 'info' | 'warning' | 'error' | 'success'; title: string; body?: string; at: number; read: boolean }
interface NotificationState {
  items: AppNotification[];
  add: (n: Omit<AppNotification, 'id' | 'at' | 'read'>) => void;
  markAllRead: () => void;
  clear: () => void;
}
let counter = 0;
export const useNotificationStore = create<NotificationState>()((set) => ({
  items: [],
  add: (n) => set((s) => ({ items: [{ ...n, id: `n${Date.now()}-${counter++}`, at: Date.now(), read: false }, ...s.items].slice(0, 50) })),
  markAllRead: () => set((s) => ({ items: s.items.map((i) => ({ ...i, read: true })) })),
  clear: () => set({ items: [] }),
}));
