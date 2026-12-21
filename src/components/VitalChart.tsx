import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { VitalSign } from '../types';
import { formatShortDate } from '../lib/format';

interface VitalChartProps {
  vitals: VitalSign[];
  metric?: 'bp' | 'hr' | 'spo2';
  height?: number;
}

export function VitalChart({ vitals, metric = 'bp', height = 210 }: VitalChartProps) {
  const data = [...vitals]
    .reverse()
    .slice(-14)
    .map((v) => ({
      date: formatShortDate(v.recorded_at),
      systolic: Number(v.systolic),
      diastolic: Number(v.diastolic),
      heart_rate: Number(v.heart_rate),
      oxygen_sat: Number(v.oxygen_sat),
      temp: Number(v.temperature),
    }));

  if (data.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
        Sin registros de signos vitales todavía
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="clanTeal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0d9488" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="clanSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0284c7" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="clanRose" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#e11d48" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#e11d48" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              fontSize: '12px',
              boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
            }}
          />
          {metric === 'bp' && (
            <>
              <Area
                type="monotone"
                dataKey="systolic"
                name="Sistólica (mmHg)"
                stroke="#e11d48"
                strokeWidth={2}
                fill="url(#clanRose)"
              />
              <Area
                type="monotone"
                dataKey="diastolic"
                name="Diastólica (mmHg)"
                stroke="#0d9488"
                strokeWidth={2}
                fill="url(#clanTeal)"
              />
            </>
          )}
          {metric === 'hr' && (
            <Area
              type="monotone"
              dataKey="heart_rate"
              name="FC (lpm)"
              stroke="#0284c7"
              strokeWidth={2}
              fill="url(#clanSky)"
            />
          )}
          {metric === 'spo2' && (
            <Area
              type="monotone"
              dataKey="oxygen_sat"
              name="SpO₂ (%)"
              stroke="#0d9488"
              strokeWidth={2}
              fill="url(#clanTeal)"
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
