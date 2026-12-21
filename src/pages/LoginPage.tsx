import { useState, type FormEvent } from 'react';
import {
  HeartPulse,
  ShieldCheck,
  Users,
  Stethoscope,
  Activity,
  ClipboardCheck,
  ArrowRight,
  Lock,
  Database,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

const DEMO_PROFILES: Array<{
  role: UserRole;
  title: string;
  name: string;
  email: string;
  desc: string;
  icon: typeof HeartPulse;
  accent: string;
  badge: string;
}> = [
  {
    role: 'caregiver',
    title: 'Cuidador',
    name: 'Sofía Benítez',
    email: 'cuidador@clansalud.demo',
    desc: 'Check-in/out de turnos, signos vitales y evoluciones diarias.',
    icon: ClipboardCheck,
    accent: 'from-teal-500 to-teal-700',
    badge: 'Vista móvil',
  },
  {
    role: 'family',
    title: 'Familiar',
    name: 'Martín Fernández',
    email: 'familiar@clansalud.demo',
    desc: 'Historial de Elena, calendario, documentación, contrato y facturas.',
    icon: Users,
    accent: 'from-sky-500 to-sky-700',
    badge: 'Vista móvil',
  },
  {
    role: 'doctor',
    title: 'Médico',
    name: 'Dr. Alejandro Quiroga',
    email: 'medico@clansalud.demo',
    desc: 'Visitas domiciliarias, evoluciones e indicaciones médicas.',
    icon: Stethoscope,
    accent: 'from-indigo-500 to-indigo-700',
    badge: 'Vista móvil',
  },
  {
    role: 'kinesiologist',
    title: 'Kinesiólogo',
    name: 'Lic. Lucas Herrera',
    email: 'kinesiologo@clansalud.demo',
    desc: 'Registro de sesiones, tipo de terapia, dolor EVA y progreso.',
    icon: Activity,
    accent: 'from-emerald-500 to-emerald-700',
    badge: 'Vista móvil',
  },
  {
    role: 'admin',
    title: 'Administrador',
    name: 'Lic. Valeria Morales',
    email: 'admin@clansalud.demo',
    desc: 'Panel web integral: 40 pacientes, 90 cuidadores, turnos, facturación y auditoría.',
    icon: ShieldCheck,
    accent: 'from-slate-800 to-slate-950',
    badge: 'Panel web',
  },
];

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDemo = async (role: UserRole) => {
    setError(null);
    setSubmitting(role);
    try {
      await demoLogin(role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión demo');
    } finally {
      setSubmitting(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting('form');
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Credenciales inválidas');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/40 to-sky-50/50">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* Left Hero */}
          <div className="lg:col-span-5">
            <div className="mb-5 inline-flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/25">
                <HeartPulse className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Clan Salud</h1>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Cuidado Domiciliario
                </p>
              </div>
            </div>

            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              Gestión integral para adultos mayores, en una sola app.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Demo interactiva con datos simulados persistidos en{' '}
              <strong className="font-semibold text-slate-800">Netlify Blobs (almacenamiento integrado)</strong>.
              Explorá los 5 perfiles con permisos reales y flujos sincronizados en tiempo real.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
                <p className="text-2xl font-extrabold text-teal-700">40</p>
                <p className="text-[11px] font-medium text-slate-500">Pacientes</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
                <p className="text-2xl font-extrabold text-slate-900">90</p>
                <p className="text-[11px] font-medium text-slate-500">Cuidadores</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
                <p className="text-2xl font-extrabold text-sky-700">5</p>
                <p className="text-[11px] font-medium text-slate-500">Perfiles RBAC</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">
                <Smartphone className="h-3.5 w-3.5 text-teal-600" />
                PWA Android / iOS
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">
                <Database className="h-3.5 w-3.5 text-teal-600" />
                Netlify Blobs integrado
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">
                <Lock className="h-3.5 w-3.5 text-teal-600" />
                Auditoría sanitaria
              </span>
            </div>
          </div>

          {/* Right Access Cards */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-xl shadow-slate-200/50 sm:p-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Acceso rápido a la demo</h3>
                  <p className="text-xs text-slate-500">
                    Elegí un perfil para ingresar en 1 clic con permisos reales
                  </p>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
                  Clave demo: demo1234
                </span>
              </div>

              {error && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid gap-2.5 sm:grid-cols-2">
                {DEMO_PROFILES.map((p) => {
                  const Icon = p.icon;
                  const isWide = p.role === 'admin';
                  return (
                    <button
                      key={p.role}
                      type="button"
                      disabled={submitting !== null}
                      onClick={() => handleDemo(p.role)}
                      className={`group flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 text-left transition hover:border-teal-300 hover:bg-white hover:shadow-md disabled:opacity-60 ${
                        isWide ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${p.accent} text-white shadow-sm`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">{p.title}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                            {p.badge}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-semibold text-teal-700">{p.name}</p>
                        <p className="mt-1 text-xs leading-snug text-slate-500">{p.desc}</p>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
                    </button>
                  );
                })}
              </div>

              {/* Traditional Login */}
              <div className="mt-5 border-t border-slate-200 pt-5">
                <p className="mb-3 text-xs font-semibold text-slate-500">
                  O ingresá con email y contraseña
                </p>
                <form onSubmit={handleSubmit} className="grid gap-2.5 sm:grid-cols-12">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@clansalud.demo"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 sm:col-span-5"
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Contraseña"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 sm:col-span-4"
                  />
                  <button
                    type="submit"
                    disabled={submitting !== null}
                    className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60 sm:col-span-3"
                  >
                    {submitting === 'form' ? 'Entrando...' : 'Ingresar'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
