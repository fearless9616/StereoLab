import React, { useMemo, useState } from 'react';
import { AlertTriangle, Search, Sparkles, TrendingUp } from 'lucide-react';
import { BLOCK_COLORS, PERIODIC_ELEMENTS } from '../chemistry/elements';
import type { PeriodicElement } from '../types/chemistry';
import {
  ELEMENT_TREND_METRICS,
  PERIODIC_TREND_SERIES,
  SUPERHEAVY_ELEMENTS,
} from '../data/jeeInorganic';

type HeatmapMode = 'block' | 'radius' | 'ie1' | 'ea' | 'en' | 'anomalies';
type TrendMetric = 'ie1' | 'radius' | 'ea' | 'en';

const ALL_118_ELEMENTS: PeriodicElement[] = [
  ...PERIODIC_ELEMENTS,
  ...SUPERHEAVY_ELEMENTS,
];

const HEATMAP_MODES: Array<{ id: HeatmapMode; label: string }> = [
  { id: 'block', label: 'Block (s/p/d/f)' },
  { id: 'radius', label: 'Radius (pm)' },
  { id: 'ie1', label: 'IE₁ (kJ/mol)' },
  { id: 'ea', label: 'Electron Affinity' },
  { id: 'en', label: 'Electronegativity' },
  { id: 'anomalies', label: 'JEE Anomalies' },
];

const TREND_METRICS: Array<{ id: TrendMetric; label: string; unit: string }> = [
  { id: 'ie1', label: 'Ionization IE₁', unit: 'kJ/mol' },
  { id: 'radius', label: 'Atomic Radius', unit: 'pm' },
  { id: 'ea', label: 'Δ_eg H (EA)', unit: 'kJ/mol' },
  { id: 'en', label: 'Electronegativity', unit: 'Pauling' },
];

function getMetricValue(
  el: PeriodicElement,
  metric: TrendMetric,
): number | null {
  const m = ELEMENT_TREND_METRICS[el.number];
  if (metric === 'ie1') return m?.ie1KjMol ?? null;
  if (metric === 'radius') return m?.radiusPm ?? null;
  if (metric === 'ea') return m?.electronGainKjMol ?? null;
  return el.electronegativity ?? null;
}

function getTileStyle(
  el: PeriodicElement,
  mode: HeatmapMode,
  selected: boolean,
  matchesSearch: boolean,
): React.CSSProperties {
  const metrics = ELEMENT_TREND_METRICS[el.number];
  const baseOpacity = matchesSearch ? 1 : 0.22;

  if (mode === 'block') {
    const color = BLOCK_COLORS[el.block];
    return {
      borderColor: selected ? '#7C5CFF' : `${color}66`,
      backgroundColor: selected ? `${color}38` : `${color}1C`,
      opacity: baseOpacity,
    };
  }

  if (mode === 'anomalies') {
    const hasAnomaly = Boolean(metrics?.anomalyTag);
    return {
      borderColor: selected
        ? '#7C5CFF'
        : hasAnomaly
          ? 'rgba(251, 113, 133, 0.85)'
          : 'var(--border-hairline)',
      backgroundColor: hasAnomaly
        ? 'rgba(251, 113, 133, 0.20)'
        : 'var(--bg-surface-muted)',
      opacity: matchesSearch ? (hasAnomaly || selected ? 1 : 0.34) : 0.16,
    };
  }

  if (mode === 'radius') {
    const r = metrics?.radiusPm;
    if (r == null) {
      return {
        borderColor: selected ? '#7C5CFF' : 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface-muted)',
        opacity: baseOpacity * 0.45,
      };
    }
    const norm = Math.max(0, Math.min(1, (r - 30) / 235));
    return {
      borderColor: selected ? '#7C5CFF' : `rgba(56, 189, 248, ${(0.25 + norm * 0.65).toFixed(2)})`,
      backgroundColor: `rgba(56, 189, 248, ${(0.08 + norm * 0.38).toFixed(2)})`,
      opacity: baseOpacity,
    };
  }

  if (mode === 'ie1') {
    const ie = metrics?.ie1KjMol;
    if (ie == null) {
      return {
        borderColor: selected ? '#7C5CFF' : 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface-muted)',
        opacity: baseOpacity * 0.45,
      };
    }
    const norm = Math.max(0, Math.min(1, (ie - 370) / 2000));
    return {
      borderColor: selected ? '#7C5CFF' : `rgba(167, 139, 250, ${(0.28 + norm * 0.65).toFixed(2)})`,
      backgroundColor: `rgba(139, 92, 246, ${(0.08 + norm * 0.42).toFixed(2)})`,
      opacity: baseOpacity,
    };
  }

  if (mode === 'ea') {
    const ea = metrics?.electronGainKjMol;
    if (ea == null) {
      return {
        borderColor: selected ? '#7C5CFF' : 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface-muted)',
        opacity: baseOpacity * 0.45,
      };
    }
    if (ea >= 0) {
      return {
        borderColor: selected ? '#7C5CFF' : 'rgba(251, 113, 133, 0.72)',
        backgroundColor: 'rgba(251, 113, 133, 0.20)',
        opacity: baseOpacity,
      };
    }
    const norm = Math.max(0, Math.min(1, Math.abs(ea) / 350));
    return {
      borderColor: selected ? '#7C5CFF' : `rgba(52, 211, 153, ${(0.28 + norm * 0.68).toFixed(2)})`,
      backgroundColor: `rgba(16, 185, 129, ${(0.09 + norm * 0.40).toFixed(2)})`,
      opacity: baseOpacity,
    };
  }

  // Electronegativity
  const en = el.electronegativity;
  if (en == null) {
    return {
      borderColor: selected ? '#7C5CFF' : 'var(--border-hairline)',
      backgroundColor: 'var(--bg-surface-muted)',
      opacity: baseOpacity * 0.45,
    };
  }
  const norm = Math.max(0, Math.min(1, (en - 0.7) / 3.3));
  return {
    borderColor: selected ? '#7C5CFF' : `rgba(251, 191, 36, ${(0.28 + norm * 0.68).toFixed(2)})`,
    backgroundColor: `rgba(245, 158, 11, ${(0.08 + norm * 0.40).toFixed(2)})`,
    opacity: baseOpacity,
  };
}

function getTileSubLabel(el: PeriodicElement, mode: HeatmapMode): string {
  const m = ELEMENT_TREND_METRICS[el.number];
  if (mode === 'radius') return m?.radiusPm != null ? `${m.radiusPm}` : '—';
  if (mode === 'ie1') return m?.ie1KjMol != null ? `${m.ie1KjMol}` : '—';
  if (mode === 'ea') return m?.electronGainKjMol != null ? `${m.electronGainKjMol}` : '—';
  if (mode === 'en') return el.electronegativity != null ? el.electronegativity.toFixed(1) : '—';
  if (mode === 'anomalies') return m?.anomalyTag ? '!' : el.block;
  return `${Math.round(el.mass)}`;
}

export const InorganicPeriodicLab: React.FC = () => {
  const [heatmapMode, setHeatmapMode] = useState<HeatmapMode>('block');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZ, setSelectedZ] = useState<number>(31); // Gallium — iconic JEE d-contraction showcase
  const [activeSeriesId, setActiveSeriesId] = useState<string>('group13');
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('ie1');

  const elementByZ = useMemo(() => {
    const map = new Map<number, PeriodicElement>();
    for (const el of ALL_118_ELEMENTS) map.set(el.number, el);
    return map;
  }, []);

  const selectedElement = elementByZ.get(selectedZ) ?? ALL_118_ELEMENTS[0];
  const selectedMetrics = ELEMENT_TREND_METRICS[selectedElement.number];

  const anomalyCount = useMemo(
    () =>
      Object.values(ELEMENT_TREND_METRICS).filter((m) => Boolean(m.anomalyTag))
        .length,
    [],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const activeSeries = useMemo(
    () =>
      PERIODIC_TREND_SERIES.find((s) => s.id === activeSeriesId) ??
      PERIODIC_TREND_SERIES[0],
    [activeSeriesId],
  );

  // Build SVG Trend Curve points
  const trendPlot = useMemo(() => {
    const rawPoints = activeSeries.elementNumbers
      .map((z) => {
        const el = elementByZ.get(z);
        if (!el) return null;
        const val = getMetricValue(el, trendMetric);
        if (val == null) return null;
        return {
          el,
          val,
          metrics: ELEMENT_TREND_METRICS[z],
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);

    const values = rawPoints.map((p) => p.val);
    const minVal = values.length ? Math.min(...values) : 0;
    const maxVal = values.length ? Math.max(...values) : 100;
    const pad = Math.max(1, (maxVal - minVal) * 0.18);
    const yMin = minVal - pad;
    const yMax = maxVal + pad;

    const W = 640;
    const H = 230;
    const left = 54;
    const right = 30;
    const top = 30;
    const bottom = 42;
    const plotW = W - left - right;
    const plotH = H - top - bottom;

    const coords = rawPoints.map((pt, idx) => {
      const x =
        rawPoints.length === 1
          ? left + plotW / 2
          : left + (idx / (rawPoints.length - 1)) * plotW;
      const y = top + (1 - (pt.val - yMin) / (yMax - yMin || 1)) * plotH;
      return { ...pt, x, y };
    });

    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath =
      coords.length > 0
        ? `M ${coords[0].x.toFixed(1)},${(H - bottom).toFixed(1)} ` +
          coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
          ` L ${coords[coords.length - 1].x.toFixed(1)},${(H - bottom).toFixed(1)} Z`
        : '';

    const ticks = [0, 0.5, 1].map((t) => ({
      y: top + t * plotH,
      label: Math.round(yMax - t * (yMax - yMin)),
    }));

    return { W, H, left, bottom, coords, polyline, areaPath, ticks };
  }, [activeSeries, elementByZ, trendMetric]);

  const metricInfo =
    TREND_METRICS.find((m) => m.id === trendMetric) ?? TREND_METRICS[0];

  return (
    <div className="space-y-5">
      {/* 118-Element Interactive Periodic Table Card */}
      <section className="ios-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
              Interactive 118-Element Periodic Table & Heatmaps
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Click any element to inspect electron configuration, quantitative NCERT trends, and {anomalyCount} JEE anomaly callouts.
            </p>
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Filter periodic table elements"
              placeholder="Find symbol, name, or Z..."
              className="w-full h-9 pl-9 pr-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
            />
          </div>
        </div>

        {/* Heatmap Mode Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {HEATMAP_MODES.map((m) => {
              const active = heatmapMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setHeatmapMode(m.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#7C5CFF] text-white shadow-xs'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)] font-mono-tabular">
            {heatmapMode === 'block' && (
              <>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#FB7185]" />s
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#38BDF8]" />p
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#FBBF24]" />d
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#A78BFA]" />f
                </span>
              </>
            )}
            {heatmapMode === 'ea' && (
              <span>Green = exothermic (−Δ_eg H) · Coral = endothermic (+Δ_eg H)</span>
            )}
            {heatmapMode === 'anomalies' && (
              <span className="text-rose-500 dark:text-[#FB7185] font-semibold">
                {anomalyCount} highlighted JEE exceptions
              </span>
            )}
            {(heatmapMode === 'radius' || heatmapMode === 'ie1' || heatmapMode === 'en') && (
              <span>Darker fill = higher {heatmapMode === 'radius' ? 'radius (pm)' : heatmapMode === 'ie1' ? 'IE₁ (kJ/mol)' : 'Pauling EN'}</span>
            )}
          </div>
        </div>

        {/* 18-Column IUPAC Grid */}
        <div className="overflow-x-auto pb-1">
          <div
            className="grid gap-1 min-w-[860px]"
            style={{
              gridTemplateColumns: 'repeat(18, minmax(44px, 1fr))',
              gridTemplateRows: 'repeat(7, 50px) 16px repeat(2, 50px)',
            }}
          >
            {ALL_118_ELEMENTS.map((el) => {
              const selected = el.number === selectedElement.number;
              const metrics = ELEMENT_TREND_METRICS[el.number];
              const matchesSearch =
                !normalizedQuery ||
                el.symbol.toLowerCase().includes(normalizedQuery) ||
                el.name.toLowerCase().includes(normalizedQuery) ||
                String(el.number) === normalizedQuery;

              return (
                <button
                  key={el.number}
                  type="button"
                  onClick={() => setSelectedZ(el.number)}
                  aria-label={`${el.name} (${el.symbol}), atomic number ${el.number}`}
                  aria-pressed={selected}
                  style={{
                    gridRow: el.row,
                    gridColumn: el.col,
                    ...getTileStyle(el, heatmapMode, selected, matchesSearch),
                  }}
                  className={`relative rounded-lg border px-1 py-0.5 flex flex-col items-center justify-between transition-all hover:scale-105 hover:z-10 ${
                    selected ? 'ring-2 ring-[#7C5CFF] scale-105 z-10 shadow-md' : ''
                  }`}
                >
                  <div className="w-full flex items-center justify-between leading-none">
                    <span className="font-mono-tabular text-[9px] text-[var(--text-secondary)]">
                      {el.number}
                    </span>
                    {metrics?.anomalyTag && (
                      <span
                        title={metrics.anomalyTag}
                        className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-[#FB7185]"
                      />
                    )}
                  </div>
                  <span className="font-display text-xs sm:text-[13px] font-bold text-[var(--text-primary)] leading-none">
                    {el.symbol}
                  </span>
                  <span className="font-mono-tabular text-[8.5px] text-[var(--text-muted)] leading-none truncate max-w-full">
                    {getTileSubLabel(el, heatmapMode)}
                  </span>
                </button>
              );
            })}

            {/* Row 8 f-block divider label */}
            <div
              style={{ gridRow: 8, gridColumn: '1 / span 18' }}
              className="flex items-center gap-2 text-[10px] font-mono-tabular text-[var(--text-muted)] px-1"
            >
              <span>57–71 Lanthanoids (4f) · 89–103 Actinoids (5f)</span>
              <span className="flex-1 h-px bg-[var(--border-hairline)]" />
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Split: Interactive Trend Curve Plotter (7 cols) + Element Inspector (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive SVG Periodic Trend Plotter */}
        <section className="lg:col-span-7 ios-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#7C5CFF] dark:text-[#38BDF8]" />
                  <span>Periodic Trend & Anomaly Curve Plotter</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Visualize zig-zag IE₁ dips, Group 13 W-curve, d/f-contraction & Group 16/17 EA reversals.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {TREND_METRICS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTrendMetric(m.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                      trendMetric === m.id
                        ? 'bg-[#38BDF8] text-[#070B14]'
                        : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Curated Series Picker */}
            <div className="flex flex-wrap gap-1.5">
              {PERIODIC_TREND_SERIES.map((series) => (
                <button
                  key={series.id}
                  type="button"
                  onClick={() => {
                    setActiveSeriesId(series.id);
                    if (series.elementNumbers.length > 0) {
                      setSelectedZ(series.elementNumbers[Math.min(2, series.elementNumbers.length - 1)]);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border ${
                    activeSeries.id === series.id
                      ? 'bg-[#7C5CFF]/15 border-[#7C5CFF] text-[#6D4AFF] dark:text-[#A78BFA]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {series.label}
                </button>
              ))}
            </div>
          </div>

          {/* SVG Line Chart */}
          <div className="rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
            <svg
              viewBox={`0 0 ${trendPlot.W} ${trendPlot.H}`}
              className="w-full h-56 overflow-visible"
              role="img"
              aria-label={`${activeSeries.label} ${metricInfo.label} periodic trend chart`}
            >
              <defs>
                <linearGradient id="inorgTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.30" />
                  <stop offset="100%" stopColor="#7C5CFF" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines */}
              {trendPlot.ticks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={trendPlot.left}
                    y1={tick.y}
                    x2={trendPlot.W - 22}
                    y2={tick.y}
                    stroke="currentColor"
                    strokeOpacity="0.12"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={trendPlot.left - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    fontSize="10"
                    className="fill-[var(--text-muted)] font-mono-tabular"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {/* Area + Polyline */}
              {trendPlot.areaPath && (
                <path d={trendPlot.areaPath} fill="url(#inorgTrendFill)" />
              )}
              {trendPlot.polyline && (
                <polyline
                  points={trendPlot.polyline}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {/* Data Nodes */}
              {trendPlot.coords.map((pt) => {
                const isSel = pt.el.number === selectedElement.number;
                const isAnom = Boolean(pt.metrics?.anomalyTag);
                return (
                  <g
                    key={pt.el.number}
                    onClick={() => setSelectedZ(pt.el.number)}
                    className="cursor-pointer"
                  >
                    {isSel && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={12}
                        fill="#7C5CFF"
                        fillOpacity="0.22"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSel ? 6.5 : 5}
                      fill={isAnom ? '#FB7185' : '#38BDF8'}
                      stroke="#0D1322"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 11}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      className={
                        isAnom
                          ? 'fill-rose-500 dark:fill-[#FB7185] font-mono-tabular'
                          : 'fill-[var(--text-primary)] font-mono-tabular'
                      }
                    >
                      {pt.val}
                    </text>
                    <text
                      x={pt.x}
                      y={trendPlot.H - 14}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight={isSel ? '700' : '600'}
                      className={
                        isSel
                          ? 'fill-[#7C5CFF] dark:fill-[#A78BFA] font-display'
                          : 'fill-[var(--text-secondary)] font-display'
                      }
                    >
                      {pt.el.symbol}
                    </text>
                  </g>
                );
              })}

              {/* Unit label */}
              <text
                x={trendPlot.left}
                y={14}
                fontSize="10"
                className="fill-[var(--text-muted)] font-mono-tabular"
              >
                Unit: {metricInfo.unit} · Coral dots = JEE Anomaly
              </text>
            </svg>
          </div>

          <div className="rounded-xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/25 px-3.5 py-2.5 text-xs text-[var(--text-primary)] leading-relaxed">
            <span className="font-semibold text-[#6D4AFF] dark:text-[#A78BFA] mr-1.5">
              JEE Trend Insight:
            </span>
            {activeSeries.highlightNote}
          </div>
        </section>

        {/* Rich Element Inspector */}
        <section className="lg:col-span-5 ios-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0"
                  style={{
                    borderColor: BLOCK_COLORS[selectedElement.block],
                    backgroundColor: `${BLOCK_COLORS[selectedElement.block]}20`,
                  }}
                >
                  <span className="font-mono-tabular text-[10px] text-[var(--text-secondary)] leading-none">
                    {selectedElement.number}
                  </span>
                  <span className="font-display text-2xl font-bold text-[var(--text-primary)] leading-tight">
                    {selectedElement.symbol}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {selectedElement.name}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {selectedElement.category} · {selectedElement.block}-block · Group {selectedElement.group} · Period {selectedElement.period}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[var(--text-muted)] mt-0.5">
                    Atomic Mass: {selectedElement.mass} u
                  </p>
                </div>
              </div>
            </div>

            {/* Electron Config & Oxidation States */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                  Electron Configuration
                </p>
                <p className="font-mono-tabular text-xs font-semibold text-[var(--text-primary)] mt-1">
                  {selectedElement.electronConfig}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                  Oxidation States
                </p>
                <p className="font-mono-tabular text-xs font-semibold text-[var(--text-primary)] mt-1">
                  {selectedElement.oxidationStates}
                </p>
              </div>
            </div>

            {/* Quantitative 4-Metric Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
                <p className="text-[10px] text-[var(--text-muted)]">Radius</p>
                <p className="font-mono-tabular text-sm font-bold text-sky-600 dark:text-[#38BDF8]">
                  {selectedMetrics?.radiusPm != null ? `${selectedMetrics.radiusPm} pm` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
                <p className="text-[10px] text-[var(--text-muted)]">IE₁</p>
                <p className="font-mono-tabular text-sm font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                  {selectedMetrics?.ie1KjMol != null ? `${selectedMetrics.ie1KjMol}` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
                <p className="text-[10px] text-[var(--text-muted)]">Δ_eg H</p>
                <p className="font-mono-tabular text-sm font-bold text-emerald-600 dark:text-[#34D399]">
                  {selectedMetrics?.electronGainKjMol != null
                    ? `${selectedMetrics.electronGainKjMol}`
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
                <p className="text-[10px] text-[var(--text-muted)]">Pauling EN</p>
                <p className="font-mono-tabular text-sm font-bold text-amber-600 dark:text-[#FBBF24]">
                  {selectedElement.electronegativity != null
                    ? selectedElement.electronegativity.toFixed(2)
                    : '—'}
                </p>
              </div>
            </div>

            {/* JEE Core Note */}
            <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3 space-y-1">
              <p className="text-[11px] font-semibold text-sky-600 dark:text-[#38BDF8] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>JEE Core Fact</span>
              </p>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {selectedElement.jeeNote}
              </p>
            </div>
          </div>

          {/* Anomaly Alert if present */}
          {selectedMetrics?.anomalyTag ? (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-3 space-y-1">
              <p className="text-xs font-bold text-rose-600 dark:text-[#FB7185] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>JEE Exception: {selectedMetrics.anomalyTag}</span>
              </p>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                {selectedMetrics.anomalyReason}
              </p>
            </div>
          ) : (
            <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
              Follows regular periodic trend · Tip: switch heatmap to “JEE Anomalies” or click Cr, Cu, Ga, N, O, F, Cl, Pd, Eu, Hf, or Tl to explore exceptions.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
