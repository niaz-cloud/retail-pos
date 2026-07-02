import { useState } from "react";
import { useNotifications } from "../../hooks/useNotifications.js";

export function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, isLoading, markRead, markAllRead } = useNotifications();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="relative rounded-full border border-slate-300 bg-white/70 px-4 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-950/50"
      >
        Notifications
        {unreadCount > 0 ? (
          <span className="ml-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-slate-950">
            {unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="absolute right-0 z-20 mt-3 w-[340px] rounded-3xl border border-white/40 bg-white/95 p-4 shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Notifications</h3>
              <p className="text-xs text-slate-500 dark:text-slate-300">Operational activity and alerts</p>
            </div>
            <button
              type="button"
              onClick={() => markAllRead()}
              className="text-xs font-semibold text-amber-700 dark:text-amber-300"
            >
              Mark all read
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {isLoading ? (
              <p className="text-sm text-slate-500 dark:text-slate-300">Loading notifications...</p>
            ) : notifications.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-300">
                No notifications yet.
              </p>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => markRead(notification.id)}
                  className={`block w-full rounded-2xl border px-4 py-3 text-left transition ${
                    notification.isRead
                      ? "border-slate-200/70 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/30"
                      : "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{notification.title}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
                        {notification.message}
                      </p>
                    </div>
                    {!notification.isRead ? (
                      <span className="mt-1 h-2.5 w-2.5 rounded-full bg-amber-500" />
                    ) : null}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
