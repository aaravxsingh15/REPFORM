import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtCompact, fmtNum } from '../lib/units';

export default function TrendChart({ data, dataKey, unit, height = 200, bar }: { data: Record<string, number>[]; dataKey: string; unit?: string; height?: number; bar?: boolean }) {
  void bar;
  if (data.length === 0) return <div className="flex h-24 items-center justify-center text-sm text-muted">No data in this range</div>;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
          <defs><linearGradient id={`g-${dataKey}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--accent)" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="date" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line)" minTickGap={24} />
          <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line)" width={52} domain={['auto', 'auto']} tickFormatter={(v) => fmtCompact(Number(v))} />
          <Tooltip contentStyle={{ background: 'var(--elevated)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--text)' }} labelFormatter={(d) => new Date(Number(d)).toLocaleDateString()} formatter={(v) => [`${fmtNum(Number(v))}${unit ? ' ' + unit : ''}`, '']} />
          <Area type="monotone" dataKey={dataKey} stroke="var(--accent)" strokeWidth={2} fill={`url(#g-${dataKey})`} dot={data.length < 30 ? { r: 3, fill: 'var(--accent)' } : false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
