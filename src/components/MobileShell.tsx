import type { ReactNode } from 'react';
import { Bell, HeartPulse, type LucideIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, getInitials } from '../lib/format';

export interface MobileNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface MobileShellProps {
  navItems: MobileNavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  title?: string;
  subtitle?: string;
  unreadCount?: number;
  onBellClick?: () => void;
  children: ReactNode;
}

export function MobileShell({
  navItems,
  activeTab,
  onTabChange,
  title,
  subtitle,
  unreadCount = 0,
  onBellClick,
  children,
}: MobileShellProps) {
  const { user, mobileFrame } = useAuth();
  if (!user) return null;

  const inner = (
    <div className="flex h-full min-h-[calc(100vh-45px)] flex-col bg-slate-50 md:min-h-0">
      {/* Top App Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-600/20">
            <HeartPulse className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              {title || 'Clan Salud'}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500">
              {subtitle || `${ROLE_LABELS[user.role]} · ${user.full_name}`}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onBellClick && (
            <button
              type="button"
              onClick={onBellClick}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
              aria-label="Notificaciones"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-xs font-bold text-teal-700 ring-1 ring-teal-200">
            {getInitials(user.full_name)}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-4 pb-24 pt-4">
        {children}
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="no-print pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:sticky">
        <div className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                  active ? 'text-teal-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-0.5 w-10 rounded-full bg-teal-600" />
                )}
                <div className="relative">
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                  {Boolean(item.badge && item.badge > 0) && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );

  if (!mobileFrame) {
    return <div className="mx-auto min-h-[calc(100vh-45px)] max-w-4xl bg-slate-50 shadow-sm">{inner}</div>;
  }

  return (
    <div className="min-h-[calc(100vh-45px)] bg-slate-200/70 md:flex md:items-start md:justify-center md:px-4 md:py-6">
      <div className="w-full md:h-[780px] md:max-h-[calc(100vh-92px)] md:w-[412px] md:overflow-hidden md:rounded-[2.4rem] md:border-[10px] md:border-slate-900 md:bg-slate-50 md:shadow-2xl">
        <div className="hidden h-5 items-center justify-center bg-slate-900 md:flex">
          <div className="h-1.5 w-16 rounded-full bg-slate-700" />
        </div>
        <div className="h-full md:h-[calc(100%-20px)]">{inner}</div>
      </div>
    </div>
  );
}
