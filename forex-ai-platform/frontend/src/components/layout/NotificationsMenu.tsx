import { Bell } from 'lucide-react';
import { useState } from 'react';
import { useNotificationStore } from '@/store/notificationStore';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const items = useNotificationStore((s) => s.items);
  const markAll = useNotificationStore((s) => s.markAllRead);
  const clear = useNotificationStore((s) => s.clear);
  const unread = items.filter((i) => !i.read).length;
  return (
    <div className="relative">
      <button className="relative rounded p-2 text-muted hover:bg-fg/10 hover:text-fg" onClick={() => { setOpen((o) => !o); if (!open) markAll(); }} aria-label="Notifications">
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-bear px-1 text-[10px] text-white">{unread}</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-lg border border-line bg-card p-2 shadow-xl">
            <div className="flex items-center justify-between px-2 pb-2 text-xs text-muted"><span>Notifications</span><button onClick={clear} className="hover:text-fg">Clear</button></div>
            {items.length === 0 ? <p className="px-2 py-6 text-center text-xs text-muted">No notifications</p> : (
              <ul className="max-h-80 space-y-1 overflow-y-auto">
                {items.map((n) => (
                  <li key={n.id} className="rounded-md bg-panel p-2 text-sm">
                    <p className={cn('font-medium', n.level === 'error' && 'text-bear', n.level === 'warning' && 'text-warn', n.level === 'success' && 'text-bull')}>{n.title}</p>
                    {n.body && <p className="text-xs text-muted">{n.body}</p>}
                    <p className="mt-1 text-[10px] text-muted">{timeAgo(new Date(n.at).toISOString())}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
