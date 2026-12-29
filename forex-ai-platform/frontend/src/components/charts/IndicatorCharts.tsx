import type { ReactElement } from 'react';
import { Area, AreaChart, Bar, CartesianGrid, ComposedChart, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '@/utils/chartTheme';

const axis = { stroke: '#94A3B8', fontSize: 11 } as const;
const tooltipStyle = { background: '#111827', border: '1px solid #243049', borderRadius: 6, fontSize: 12 };

export interface IndicatorRow { t: string; rsi: number | null; macd: number | null; signal: number | null; hist: number | null; atr: number | null }

function Frame({ title, children, height = 160 }: { title: string; children: ReactElement; height?: number }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted">{title}</p>
      <div style={{ height }}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
    </div>
  );
}

export function RsiChart({ data }: { data: IndicatorRow[] }) {
  return (
    <Frame title="RSI (14)">
      <LineChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.12)" />
        <XAxis dataKey="t" {...axis} minTickGap={40} />
        <YAxis domain={[0, 100]} ticks={[30, 50, 70]} {...axis} width={32} />
        <Tooltip contentStyle={tooltipStyle} />
        <ReferenceLine y={70} stroke={COLORS.bear} strokeDasharray="4 4" />
        <ReferenceLine y={30} stroke={COLORS.bull} strokeDasharray="4 4" />
        <Line type="monotone" dataKey="rsi" stroke={COLORS.accent} dot={false} strokeWidth={1.5} isAnimationActive={false} connectNulls />
      </LineChart>
    </Frame>
  );
}

export function MacdChart({ data }: { data: IndicatorRow[] }) {
  return (
    <Frame title="MACD (12, 26, 9)">
      <ComposedChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.12)" />
        <XAxis dataKey="t" {...axis} minTickGap={40} />
        <YAxis {...axis} width={48} tickFormatter={(v: number) => v.toFixed(4)} />
        <Tooltip contentStyle={tooltipStyle} />
        <ReferenceLine y={0} stroke="#475569" />
        <Bar dataKey="hist" fill={COLORS.muted} isAnimationActive={false} />
        <Line type="monotone" dataKey="macd" stroke={COLORS.accent} dot={false} strokeWidth={1.5} isAnimationActive={false} connectNulls />
        <Line type="monotone" dataKey="signal" stroke={COLORS.warn} dot={false} strokeWidth={1.5} isAnimationActive={false} connectNulls />
      </ComposedChart>
    </Frame>
  );
}

export function AtrChart({ data }: { data: IndicatorRow[] }) {
  return (
    <Frame title="ATR (14)">
      <LineChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.12)" />
        <XAxis dataKey="t" {...axis} minTickGap={40} />
        <YAxis {...axis} width={48} domain={['auto', 'auto']} tickFormatter={(v: number) => v.toFixed(4)} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line type="monotone" dataKey="atr" stroke={COLORS.violet} dot={false} strokeWidth={1.5} isAnimationActive={false} connectNulls />
      </LineChart>
    </Frame>
  );
}

export function EquityChart({ data }: { data: Array<{ t: string; equity: number }> }) {
  return (
    <Frame title="Equity curve" height={240}>
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
        <defs><linearGradient id="eq" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={COLORS.accent} stopOpacity={0.35} /><stop offset="95%" stopColor={COLORS.accent} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke="rgba(148,163,184,0.12)" />
        <XAxis dataKey="t" {...axis} minTickGap={50} />
        <YAxis {...axis} width={64} domain={['auto', 'auto']} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="equity" stroke={COLORS.accent} fill="url(#eq)" isAnimationActive={false} />
      </AreaChart>
    </Frame>
  );
}

export function DrawdownChart({ data }: { data: Array<{ t: string; drawdown: number }> }) {
  return (
    <Frame title="Drawdown (%)" height={180}>
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.12)" />
        <XAxis dataKey="t" {...axis} minTickGap={50} />
        <YAxis {...axis} width={48} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="drawdown" stroke={COLORS.bear} fill="rgba(239,68,68,0.25)" isAnimationActive={false} />
      </AreaChart>
    </Frame>
  );
}
