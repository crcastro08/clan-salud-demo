import { Smartphone, Monitor, LogOut, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_SHORT_LABELS, ROLE_COLORS } from '../lib/format';
import type { UserRole } from '../types';

const ROLES: UserRole[] = ['caregiver', 'family', 'doctor', 'kinesiologist', 'admin'];

export function DemoBar() {
  const { user, demoLogin, logout, mobileFrame, setMobileFrame } = useAuth();
  if (!user) return null;

  const isMobileRole = user.role !== 'admin';

  return (
    <div className="no-print sticky top-0 z-40 border-b border-slate-200 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300 ring-1 ring-teal-400/30">
            <Sparkles className="h-3 w-3" />
            DEMO
          </span>
          <span className="hidden text-xs text-slate-300 md:inline">
            Cambiar perfil:
          </span>
          <div className="flex items-center gap-1 overflow-x-auto">
            {ROLES.map((role) => {
              const active = user.role === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => demoLogin(role)}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? ROLE_COLORS[role]
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {ROLE_SHORT_LABELS[role]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isMobileRole && (
            <button
              type="button"
              onClick={() => setMobileFrame(!mobileFrame)}
              className="hidden items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 md:inline-flex"
              title="Alternar vista celular o pantalla completa"
            >
              {mobileFrame ? (
                <>
                  <Monitor className="h-3.5 w-3.5" />
                  Pantalla completa
                </>
              ) : (
                <>
                  <Smartphone className="h-3.5 w-3.5" />
                  Vista celular
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-rose-600 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </div>
    </div>
  );
}
