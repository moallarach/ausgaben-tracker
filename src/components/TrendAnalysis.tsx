import React, { useState, useMemo, useRef } from 'react';
import { TrendingUp } from 'lucide-react';
import { Expense, Settings, CATEGORIES, CATEGORY_LIST, CategoryId, ThemeMode } from '../types';
import { formatCurrency, formatMonthYearHeader } from '../utils/formatters';

interface TrendAnalysisProps {
  allExpenses: Expense[];
  settings: Settings;
  currentSelectedMonth: string;
  theme?: ThemeMode;
}

export const TrendAnalysis: React.FC<TrendAnalysisProps> = ({
  allExpenses,
  settings,
  theme = 'light',
}) => {
  const [viewMode, setViewMode] = useState<'total' | 'byCategory'>('total');
  const [monthsCount, setMonthsCount] = useState<number>(6);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';

  // Group all expenses by month "YYYY-MM"
  const trendData = useMemo(() => {
    const monthMap: Record<
      string,
      {
        month: string;
        label: string;
        Gesamtausgaben: number;
        rent: number;
        groceries: number;
        transport: number;
        leisure: number;
        health: number;
        other: number;
      }
    > = {};

    allExpenses.forEach((exp) => {
      const ym = exp.date.substring(0, 7);
      if (!monthMap[ym]) {
        monthMap[ym] = {
          month: ym,
          label: formatMonthYearHeader(ym),
          Gesamtausgaben: 0,
          rent: 0,
          groceries: 0,
          transport: 0,
          leisure: 0,
          health: 0,
          other: 0,
        };
      }
      monthMap[ym].Gesamtausgaben += exp.amount;
      if (exp.category in monthMap[ym]) {
        monthMap[ym][exp.category] += exp.amount;
      }
    });

    const sortedMonths = Object.keys(monthMap).sort();
    const sliced = monthsCount > 0 ? sortedMonths.slice(-monthsCount) : sortedMonths;

    return sliced.map((ym) => ({
      ...monthMap[ym],
      Gesamtausgaben: Number(monthMap[ym].Gesamtausgaben.toFixed(2)),
      rent: Number(monthMap[ym].rent.toFixed(2)),
      groceries: Number(monthMap[ym].groceries.toFixed(2)),
      transport: Number(monthMap[ym].transport.toFixed(2)),
      leisure: Number(monthMap[ym].leisure.toFixed(2)),
      health: Number(monthMap[ym].health.toFixed(2)),
      other: Number(monthMap[ym].other.toFixed(2)),
    }));
  }, [allExpenses, monthsCount]);

  // Chart dimensions & scaling calculations
  const chartWidth = 650;
  const chartHeight = 240;
  const padding = { top: 20, right: 30, bottom: 40, left: 60 };
  const innerWidth = chartWidth - padding.left - padding.right;
  const innerHeight = chartHeight - padding.top - padding.bottom;

  const maxVal = useMemo(() => {
    if (trendData.length === 0) return 100;
    if (viewMode === 'total') {
      const highest = Math.max(...trendData.map((d) => d.Gesamtausgaben));
      return Math.max(highest * 1.15, 100);
    } else {
      let highest = 0;
      trendData.forEach((d) => {
        CATEGORY_LIST.forEach((cat) => {
          if (d[cat.id] > highest) highest = d[cat.id];
        });
      });
      return Math.max(highest * 1.15, 100);
    }
  }, [trendData, viewMode]);

  // Y-axis ticks
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxVal * ratio));

  // Compute points
  const pointsTotal = useMemo(() => {
    if (trendData.length === 0) return [];
    return trendData.map((d, index) => {
      const x =
        trendData.length === 1
          ? padding.left + innerWidth / 2
          : padding.left + (index / (trendData.length - 1)) * innerWidth;
      const y = padding.top + innerHeight - (d.Gesamtausgaben / maxVal) * innerHeight;
      return { x, y, data: d };
    });
  }, [trendData, innerWidth, innerHeight, padding, maxVal]);

  // Generate SVG area path & line path
  const areaPath = useMemo(() => {
    if (pointsTotal.length === 0) return '';
    const lineCoords = pointsTotal.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const lastX = pointsTotal[pointsTotal.length - 1].x;
    const firstX = pointsTotal[0].x;
    const bottomY = padding.top + innerHeight;
    return `${lineCoords} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  }, [pointsTotal, padding.top, innerHeight]);

  const linePath = useMemo(() => {
    if (pointsTotal.length === 0) return '';
    return pointsTotal.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  }, [pointsTotal]);

  // Handle mouse over for hover tooltip
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgContainerRef.current || pointsTotal.length === 0) return;
    const rect = svgContainerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const scaleX = chartWidth / rect.width;
    const svgMouseX = mouseX * scaleX;

    let closestIdx = 0;
    let minDiff = Infinity;
    pointsTotal.forEach((p, idx) => {
      const diff = Math.abs(p.x - svgMouseX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });
    setHoveredIndex(closestIdx);
  };

  if (trendData.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs text-center transition-colors duration-200">
        <TrendingUp className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Noch keine Trenddaten verfügbar</h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-md mx-auto">
          Sobald Ausgaben über mehrere Monate erfasst oder per CSV importiert werden, wird hier der historische Verlauf sichtbar.
        </p>
      </div>
    );
  }

  const activeHoverData = hoveredIndex !== null ? trendData[hoveredIndex] : null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Verlaufsdiagramm über mehrere Monate
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Monatliche Ausgabenentwicklung im Zeitverlauf
            </p>
          </div>
        </div>

        {/* View Mode & Range Switchers */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700 text-xs">
            <button
              onClick={() => setViewMode('total')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                viewMode === 'total'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Gesamt
            </button>
            <button
              onClick={() => setViewMode('byCategory')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                viewMode === 'byCategory'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Nach Kategorie
            </button>
          </div>

          <select
            value={monthsCount}
            onChange={(e) => setMonthsCount(Number(e.target.value))}
            aria-label="Zeitraum auswählen"
            className="text-xs bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-hidden cursor-pointer"
          >
            <option value={3}>3 Monate</option>
            <option value={6}>6 Monate</option>
            <option value={12}>12 Monate</option>
            <option value={0}>Alle</option>
          </select>
        </div>
      </div>

      {/* Responsive SVG Chart */}
      <div className="relative w-full" ref={svgContainerRef}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-64 sm:h-72 select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id="totalTrendGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {yTicks.map((val) => {
            const y = padding.top + innerHeight - (val / maxVal) * innerHeight;
            return (
              <g key={val}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={chartWidth - padding.right}
                  y2={y}
                  stroke={isDark ? '#334155' : '#f1f5f9'}
                  strokeDasharray="4 4"
                  strokeWidth={1}
                />
                <text
                  x={padding.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize={10}
                  fill={isDark ? '#94a3b8' : '#64748b'}
                  className="font-mono"
                >
                  {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                </text>
              </g>
            );
          })}

          {/* X-axis labels */}
          {trendData.map((d, index) => {
            const x =
              trendData.length === 1
                ? padding.left + innerWidth / 2
                : padding.left + (index / (trendData.length - 1)) * innerWidth;
            return (
              <text
                key={d.month}
                x={x}
                y={chartHeight - 12}
                textAnchor="middle"
                fontSize={10}
                fill={isDark ? '#94a3b8' : '#64748b'}
                className="font-medium"
              >
                {d.label}
              </text>
            );
          })}

          {/* Mode 1: Total Area Chart */}
          {viewMode === 'total' ? (
            <>
              <path d={areaPath} fill="url(#totalTrendGradient)" />
              <path
                d={linePath}
                fill="none"
                stroke="#3b82f6"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {pointsTotal.map((p, i) => (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r={hoveredIndex === i ? 5 : 3.5}
                  fill="#ffffff"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  className="transition-all duration-100"
                />
              ))}
            </>
          ) : (
            /* Mode 2: By Category Multi-line Chart */
            CATEGORY_LIST.map((cat) => {
              const points = trendData.map((d, index) => {
                const x =
                  trendData.length === 1
                    ? padding.left + innerWidth / 2
                    : padding.left + (index / (trendData.length - 1)) * innerWidth;
                const val = d[cat.id] || 0;
                const y = padding.top + innerHeight - (val / maxVal) * innerHeight;
                return { x, y };
              });
              const pathStr = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

              return (
                <g key={cat.id}>
                  <path
                    d={pathStr}
                    fill="none"
                    stroke={cat.color}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {points.map((p, idx) => (
                    <circle
                      key={idx}
                      cx={p.x}
                      cy={p.y}
                      r={hoveredIndex === idx ? 4.5 : 2.5}
                      fill="#ffffff"
                      stroke={cat.color}
                      strokeWidth={1.5}
                    />
                  ))}
                </g>
              );
            })
          )}

          {/* Hover indicator line */}
          {hoveredIndex !== null && pointsTotal[hoveredIndex] && (
            <line
              x1={pointsTotal[hoveredIndex].x}
              y1={padding.top}
              x2={pointsTotal[hoveredIndex].x}
              y2={padding.top + innerHeight}
              stroke={isDark ? '#64748b' : '#94a3b8'}
              strokeDasharray="3 3"
              strokeWidth={1.5}
            />
          )}
        </svg>

        {/* Hover Tooltip Overlay */}
        {activeHoverData && hoveredIndex !== null && pointsTotal[hoveredIndex] && (
          <div
            className="absolute pointer-events-none z-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-3 text-xs min-w-44 -translate-x-1/2 -translate-y-full transition-transform duration-75"
            style={{
              left: `${(pointsTotal[hoveredIndex].x / chartWidth) * 100}%`,
              top: '25%',
            }}
          >
            <div className="font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-1 mb-1.5 flex items-center justify-between">
              <span>{activeHoverData.label}</span>
              <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                {formatCurrency(activeHoverData.Gesamtausgaben, settings.currency)}
              </span>
            </div>
            {viewMode === 'total' ? (
              <div className="text-slate-600 dark:text-slate-300 flex justify-between">
                <span>Gesamtausgaben:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(activeHoverData.Gesamtausgaben, settings.currency)}
                </span>
              </div>
            ) : (
              <div className="space-y-1">
                {CATEGORY_LIST.map((cat) => (
                  <div key={cat.id} className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.label}:
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(activeHoverData[cat.id] || 0, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Category Legend (when viewMode is 'byCategory') */}
      {viewMode === 'byCategory' && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
          {CATEGORY_LIST.map((cat) => (
            <div key={cat.id} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                {cat.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
