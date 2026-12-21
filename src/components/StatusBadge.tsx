interface StatusBadgeProps {
  label: string;
  tone?: 'teal' | 'sky' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
  dot?: boolean;
  className?: string;
}

const TONE_MAP: Record<NonNullable<StatusBadgeProps['tone']>, string> = {
  teal: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  sky: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  rose: 'bg-rose-50 text-rose-700 ring-rose-600/25',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

const DOT_MAP: Record<NonNullable<StatusBadgeProps['tone']>, string> = {
  teal: 'bg-teal-500',
  sky: 'bg-sky-500',
  indigo: 'bg-indigo-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  slate: 'bg-slate-400',
};

export function StatusBadge({ label, tone = 'slate', dot = false, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONE_MAP[tone]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[tone]}`} />}
      {label}
    </span>
  );
}
