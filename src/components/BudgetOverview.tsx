import React, { useState, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Home,
  ShoppingCart,
  Car,
  Smile,
  HeartPulse,
  MoreHorizontal,
  ShieldAlert,
  Repeat,
} from 'lucide-react';
import {
  Expense,
  Settings,
  CategoryId,
  CATEGORY_LIST,
  ThemeMode,
} from '../types';
import { formatCurrency } from '../utils/formatters';

interface BudgetOverviewProps {
  expenses: Expense[];
  settings: Settings;
  theme?: ThemeMode;
  onOpenBudgetModal: () => void;
  onSelectCategoryFilter?: (category: CategoryId | null) => void;
}

const CATEGORY_ICONS: Record<CategoryId, React.ComponentType<{ className?: string }>> = {
  rent: Home,
  groceries: ShoppingCart,
  transport: Car,
  leisure: Smile,
  health: HeartPulse,
  other: MoreHorizontal,
};

export const BudgetOverview: React.FC<BudgetOverviewProps> = ({
  expenses,
  settings,
  theme = 'light',
  onOpenBudgetModal,
  onSelectCategoryFilter,
}) => {
  const currency = settings.currency;
  const isDark = theme === 'dark';
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);
  const barChartRef = useRef<HTMLDivElement>(null);

  // Compute spend per category
  const categorySpending = useMemo(() => {
    const map: Record<CategoryId, { total: number; count: number; recurring: number }> = {
      rent: { total: 0, count: 0, recurring: 0 },
      groceries: { total: 0, count: 0, recurring: 0 },
      transport: { total: 0, count: 0, recurring: 0 },
      leisure: { total: 0, count: 0, recurring: 0 },
      health: { total: 0, count: 0, recurring: 0 },
      other: { total: 0, count: 0, recurring: 0 },
    };

    expenses.forEach((exp) => {
      if (map[exp.category]) {
        map[exp.category].total += exp.amount;
        map[exp.category].count += 1;
        if (exp.isRecurring) {
          map[exp.category].recurring += exp.amount;
        }
      }
    });

    return map;
  }, [expenses]);

  // Totals
  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const totalRecurring = useMemo(
    () => expenses.filter((e) => e.isRecurring).reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const totalBudget = useMemo(
    () =>
      Object.values(settings.budgetLimits).reduce<number>((sum: number, limit: number) => sum + (limit || 0), 0),
    [settings.budgetLimits]
  );

  // Check how many categories exceeded or are near limit
  const alertCategories = useMemo(() => {
    const exceeded: CategoryId[] = [];
    const nearLimit: CategoryId[] = [];

    CATEGORY_LIST.forEach((cat) => {
      const limit = settings.budgetLimits[cat.id] || 0;
      const spent = categorySpending[cat.id]?.total || 0;
      if (limit > 0) {
        if (spent >= limit) {
          exceeded.push(cat.id);
        } else if (spent >= limit * 0.8) {
          nearLimit.push(cat.id);
        }
      }
    });

    return { exceeded, nearLimit };
  }, [settings.budgetLimits, categorySpending]);

  // Data for BarChart (Ist vs Limit)
  const chartData = useMemo(() => {
    return CATEGORY_LIST.map((cat) => {
      const spent = categorySpending[cat.id]?.total || 0;
      const limit = settings.budgetLimits[cat.id] || 0;
      return {
        name: cat.label,
        id: cat.id,
        Ausgaben: Number(spent.toFixed(2)),
        Budget: limit > 0 ? Number(limit.toFixed(2)) : 0,
        color: cat.color,
      };
    });
  }, [categorySpending, settings.budgetLimits]);

  // Responsive SVG Bar Chart coordinates
  const svgWidth = 650;
  const svgHeight = 240;
  const padding = { top: 20, right: 20, bottom: 45, left: 60 };
  const innerWidth = svgWidth - padding.left - padding.right;
  const innerHeight = svgHeight - padding.top - padding.bottom;

  const maxVal = useMemo(() => {
    const highest = Math.max(
      ...chartData.map((d) => Math.max(d.Ausgaben, d.Budget)),
      50
    );
    return Math.max(highest * 1.15, 100);
  }, [chartData]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxVal * ratio));
  const categoryCount = chartData.length;
  const slotWidth = innerWidth / categoryCount;
  const barWidth = Math.min(slotWidth * 0.32, 28);

  const activeHoverData = hoveredBarIndex !== null ? chartData[hoveredBarIndex] : null;

  return (
    <div className="space-y-6">
      {/* Top Level KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Spend */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs transition-colors duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Gesamtausgaben
            </span>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
              {expenses.length} Einträge
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {formatCurrency(totalSpent, currency)}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Gesamtbudget: {formatCurrency(totalBudget, currency)}
            </span>
            {totalBudget > 0 && (
              <span
                className={`font-semibold ${
                  totalSpent > totalBudget
                    ? 'text-rose-600 dark:text-rose-400'
                    : totalSpent >= totalBudget * 0.8
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {Math.round((totalSpent / totalBudget) * 100)}%
              </span>
            )}
          </div>
          {/* Progress Bar */}
          {totalBudget > 0 && (
            <div className="mt-2 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  totalSpent > totalBudget
                    ? 'bg-rose-500'
                    : totalSpent >= totalBudget * 0.8
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min((totalSpent / totalBudget) * 100, 100)}%` }}
              />
            </div>
          )}
        </div>

        {/* Remaining Budget */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs transition-colors duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Verbleibendes Budget
            </span>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
              Monatsüberschuss
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold ${
                totalBudget === 0
                  ? 'text-slate-400 dark:text-slate-500'
                  : totalBudget - totalSpent < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {totalBudget > 0 ? formatCurrency(totalBudget - totalSpent, currency) : 'Kein Limit'}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {totalBudget > 0
              ? totalSpent > totalBudget
                ? 'Monatsbudget überschritten'
                : 'Noch verfügbar für diesen Monat'
              : 'Definiere Limits in den Einstellungen'}
          </p>
        </div>

        {/* Recurring Fixkosten */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs transition-colors duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5 text-blue-500" />
              Fixkosten (Abos / Miete)
            </span>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
              Wiederkehrend
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {formatCurrency(totalRecurring, currency)}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {totalSpent > 0
              ? `${Math.round((totalRecurring / totalSpent) * 100)}% der Gesamtausgaben`
              : 'Keine Fixkosten erfasst'}
          </p>
        </div>

        {/* Budget Status / Warnings */}
        <div
          className={`rounded-xl border p-4 shadow-xs transition-colors duration-200 ${
            alertCategories.exceeded.length > 0
              ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
              : alertCategories.nearLimit.length > 0
              ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
              : 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1">
              {alertCategories.exceeded.length > 0 ? (
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              ) : alertCategories.nearLimit.length > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              )}
              Budget-Ampel
            </span>
          </div>
          <div className="mt-2 text-xl font-bold">
            {alertCategories.exceeded.length > 0
              ? `${alertCategories.exceeded.length} Limit(s) überschritten`
              : alertCategories.nearLimit.length > 0
              ? `${alertCategories.nearLimit.length} Kategorie${
                  alertCategories.nearLimit.length === 1 ? '' : 'n'
                } bei ≥ 80%`
              : 'Alles im Plan'}
          </div>
          <p className="mt-1 text-xs opacity-85">
            {alertCategories.exceeded.length > 0
              ? 'Sofortige Prüfung der Limits empfohlen'
              : 'Keine Überschreitungen im Monat'}
          </p>
        </div>
      </div>

      {/* Primary Focus Chart: Balkendiagramm Ist vs Limit */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs transition-colors duration-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Budget-Status je Kategorie (Ist-Ausgaben vs. Limit)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Vergleich der tatsächlichen Monatsausgaben mit dem definierten Budget
            </p>
          </div>
          <div className="flex items-center gap-4">
            {/* Legend */}
            <div className="flex items-center gap-3 text-xs font-medium">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-blue-600 inline-block" />
                <span className="text-slate-600 dark:text-slate-300">Ausgaben</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-slate-300 dark:bg-slate-600 inline-block" />
                <span className="text-slate-600 dark:text-slate-300">Budget</span>
              </div>
            </div>
            <button
              onClick={onOpenBudgetModal}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 px-2.5 py-1.5 rounded-lg self-start sm:self-auto transition-colors cursor-pointer"
            >
              Budget anpassen
            </button>
          </div>
        </div>

        {/* Native Responsive SVG Bar Chart */}
        <div className="relative w-full" ref={barChartRef}>
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-64 sm:h-72 select-none"
            onMouseLeave={() => setHoveredBarIndex(null)}
          >
            {/* Grid lines */}
            {yTicks.map((val) => {
              const y = padding.top + innerHeight - (val / maxVal) * innerHeight;
              return (
                <g key={val}>
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={svgWidth - padding.right}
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

            {/* Bars for each category */}
            {chartData.map((d, index) => {
              const slotCenter = padding.left + index * slotWidth + slotWidth / 2;
              const spendHeight = (d.Ausgaben / maxVal) * innerHeight;
              const budgetHeight = (d.Budget / maxVal) * innerHeight;
              const bottomY = padding.top + innerHeight;
              const isHovered = hoveredBarIndex === index;

              const spendX = slotCenter - barWidth - 2;
              const budgetX = slotCenter + 2;

              return (
                <g
                  key={d.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredBarIndex(index)}
                  onClick={() => onSelectCategoryFilter?.(d.id as CategoryId)}
                >
                  {/* Hover background highlighting */}
                  {isHovered && (
                    <rect
                      x={slotCenter - slotWidth / 2 + 4}
                      y={padding.top}
                      width={slotWidth - 8}
                      height={innerHeight}
                      fill={isDark ? '#334155' : '#f8fafc'}
                      opacity={0.6}
                      rx={6}
                    />
                  )}

                  {/* Ausgaben Bar */}
                  <rect
                    x={spendX}
                    y={bottomY - spendHeight}
                    width={barWidth}
                    height={Math.max(spendHeight, 2)}
                    fill={d.Ausgaben > d.Budget && d.Budget > 0 ? '#ef4444' : '#3b82f6'}
                    rx={4}
                    className="transition-all duration-150"
                  />

                  {/* Budget Limit Bar */}
                  <rect
                    x={budgetX}
                    y={bottomY - budgetHeight}
                    width={barWidth}
                    height={Math.max(budgetHeight, 2)}
                    fill={isDark ? '#475569' : '#cbd5e1'}
                    rx={4}
                    className="transition-all duration-150"
                  />

                  {/* Category Label */}
                  <text
                    x={slotCenter}
                    y={svgHeight - 14}
                    textAnchor="middle"
                    fontSize={10}
                    fill={isHovered ? (isDark ? '#f8fafc' : '#0f172a') : isDark ? '#94a3b8' : '#64748b'}
                    fontWeight={isHovered ? 'bold' : 'normal'}
                    className="transition-colors"
                  >
                    {d.name.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Bar Chart Tooltip */}
          {activeHoverData && hoveredBarIndex !== null && (
            <div
              className="absolute pointer-events-none z-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-3 text-xs min-w-44 -translate-x-1/2 -translate-y-full transition-transform duration-75"
              style={{
                left: `${
                  ((padding.left + hoveredBarIndex * slotWidth + slotWidth / 2) / svgWidth) * 100
                }%`,
                top: '30%',
              }}
            >
              <div className="font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-1 mb-1.5 flex items-center justify-between">
                <span>{activeHoverData.name}</span>
                {activeHoverData.Budget > 0 && (
                  <span
                    className={`text-[10px] font-bold ${
                      activeHoverData.Ausgaben >= activeHoverData.Budget
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {Math.round((activeHoverData.Ausgaben / activeHoverData.Budget) * 100)}%
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    Ausgaben:
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {formatCurrency(activeHoverData.Ausgaben, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                    Budget-Limit:
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {activeHoverData.Budget > 0
                      ? formatCurrency(activeHoverData.Budget, currency)
                      : 'Nicht festgelegt'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Breakdown Cards Grid with Warnings */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Kategorien-Detailauswertung & Warnstatus
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Klicke auf eine Kategorie, um Ausgaben zu filtern
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {CATEGORY_LIST.map((cat) => {
            const spent = categorySpending[cat.id]?.total || 0;
            const count = categorySpending[cat.id]?.count || 0;
            const limit = settings.budgetLimits[cat.id] || 0;
            const hasLimit = limit > 0;
            const percentage = hasLimit ? Math.round((spent / limit) * 100) : 0;
            const isExceeded = hasLimit && spent >= limit;
            const isNear = hasLimit && !isExceeded && spent >= limit * 0.8;

            const IconComponent = CATEGORY_ICONS[cat.id] || MoreHorizontal;

            return (
              <div
                key={cat.id}
                onClick={() => onSelectCategoryFilter?.(cat.id)}
                className={`bg-white dark:bg-slate-900 rounded-xl border p-4 transition-all hover:shadow-md cursor-pointer relative ${
                  isExceeded
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50/20 dark:bg-rose-950/20'
                    : isNear
                    ? 'border-amber-300 dark:border-amber-800 bg-amber-50/20 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {cat.label}
                      </h4>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        {count} Buchung{count === 1 ? '' : 'en'}
                      </span>
                    </div>
                  </div>

                  {/* Warning Badge / Status */}
                  {hasLimit ? (
                    isExceeded ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                        <span>{percentage}% (Überschritten)</span>
                      </span>
                    ) : isNear ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        <AlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                        <span>{percentage}%</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>{percentage}%</span>
                      </span>
                    )
                  ) : (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                      Kein Limit
                    </span>
                  )}
                </div>

                {/* Numbers */}
                <div className="mt-3 flex items-baseline justify-between">
                  <div>
                    <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {formatCurrency(spent, currency)}
                    </span>
                    {hasLimit && (
                      <span className="text-xs text-slate-400 dark:text-slate-500 ml-1">
                        / {formatCurrency(limit, currency)}
                      </span>
                    )}
                  </div>
                  {hasLimit && (
                    <span
                      className={`text-xs font-semibold ${
                        isExceeded
                          ? 'text-rose-600 dark:text-rose-400'
                          : isNear
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {isExceeded
                        ? `+${formatCurrency(spent - limit, currency)}`
                        : `${formatCurrency(limit - spent, currency)} übrig`}
                    </span>
                  )}
                </div>

                {/* Progress Bar */}
                {hasLimit && (
                  <div className="mt-2 w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isExceeded
                          ? 'bg-rose-500'
                          : isNear
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
