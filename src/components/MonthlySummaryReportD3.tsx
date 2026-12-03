import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  FileBarChart2,
  TrendingUp,
  Coins,
  CalendarClock,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { HomeTelemetry, SolarTelemetry } from '../types';

interface MonthlySummaryReportD3Props {
  home: HomeTelemetry;
  solar: SolarTelemetry;
  selectedTariff: number;
}

interface WeeklyComparisonPoint {
  period: string;
  prevMonthKwh: number;
  currMonthKwh: number;
  prevMonthRp: number;
  currMonthRp: number;
  isProjectedWeek: boolean;
}

export const MonthlySummaryReportD3: React.FC<MonthlySummaryReportD3Props> = ({
  home,
  solar,
  selectedTariff,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [metricMode, setMetricMode] = useState<'rupiah' | 'kwh'>('rupiah');
  const [hoveredPeriod, setHoveredPeriod] = useState<WeeklyComparisonPoint | null>(null);

  const tariffFactor = selectedTariff / 1444.7;

  // Build comparison dataset: Previous Month vs Current Month (with real-time telemetry pacing)
  const comparisonData: WeeklyComparisonPoint[] = useMemo(() => {
    const liveWeeklySolarBoost = Math.max(8, solar.dailySolarYieldKwh * 7 * 0.92);
    const liveWeeklySavingsBoost = Math.max(
      75000,
      Math.round(home.dailySavingsRp * 7 * tariffFactor)
    );

    return [
      {
        period: 'Minggu 1',
        prevMonthKwh: 82.4,
        currMonthKwh: Number((liveWeeklySolarBoost * 0.96).toFixed(1)),
        prevMonthRp: Math.round(134500 * tariffFactor),
        currMonthRp: Math.round(liveWeeklySavingsBoost * 0.97),
        isProjectedWeek: false,
      },
      {
        period: 'Minggu 2',
        prevMonthKwh: 86.1,
        currMonthKwh: Number((liveWeeklySolarBoost * 1.03).toFixed(1)),
        prevMonthRp: Math.round(142000 * tariffFactor),
        currMonthRp: Math.round(liveWeeklySavingsBoost * 1.04),
        isProjectedWeek: true,
      },
      {
        period: 'Minggu 3',
        prevMonthKwh: 89.5,
        currMonthKwh: Number((liveWeeklySolarBoost * 1.08).toFixed(1)),
        prevMonthRp: Math.round(148200 * tariffFactor),
        currMonthRp: Math.round(liveWeeklySavingsBoost * 1.09),
        isProjectedWeek: true,
      },
      {
        period: 'Minggu 4',
        prevMonthKwh: 94.0,
        currMonthKwh: Number((liveWeeklySolarBoost * 1.12).toFixed(1)),
        prevMonthRp: Math.round(156800 * tariffFactor),
        currMonthRp: Math.round(liveWeeklySavingsBoost * 1.13),
        isProjectedWeek: true,
      },
    ];
  }, [home.dailySavingsRp, solar.dailySolarYieldKwh, tariffFactor]);

  // Monthly totals & End-of-Month Cost Projection
  const summaryStats = useMemo(() => {
    const prevTotalKwh = comparisonData.reduce((acc, d) => acc + d.prevMonthKwh, 0);
    const currTotalKwh = comparisonData.reduce((acc, d) => acc + d.currMonthKwh, 0);
    const prevTotalRp = comparisonData.reduce((acc, d) => acc + d.prevMonthRp, 0);
    const currTotalRp = comparisonData.reduce((acc, d) => acc + d.currMonthRp, 0);

    const kwhGrowthPct = (((currTotalKwh - prevTotalKwh) / prevTotalKwh) * 100).toFixed(1);
    const rpGrowthPct = (((currTotalRp - prevTotalRp) / prevTotalRp) * 100).toFixed(1);

    // End-of-month cost projection (31-day month pacing)
    const daysInMonth = 31;
    const daysElapsed = 3; // Current date: Dec 3
    const projectedEndOfMonthBillRp = Math.round(home.dailyCostRp * daysInMonth * tariffFactor);
    const baselineWithoutSolarBillRp = Math.round(
      home.dailyCostWithoutSolarRp * daysInMonth * tariffFactor
    );
    const prevMonthFinalBillRp = Math.round(198400 * tariffFactor);
    const costReductionVsBaselinePct = Math.max(
      0,
      Math.round(
        ((baselineWithoutSolarBillRp - projectedEndOfMonthBillRp) /
          Math.max(1, baselineWithoutSolarBillRp)) *
          100
      )
    );
    const billDiffVsPrevMonthRp = prevMonthFinalBillRp - projectedEndOfMonthBillRp;

    return {
      prevTotalKwh: Number(prevTotalKwh.toFixed(1)),
      currTotalKwh: Number(currTotalKwh.toFixed(1)),
      prevTotalRp,
      currTotalRp,
      kwhGrowthPct,
      rpGrowthPct,
      daysInMonth,
      daysElapsed,
      projectedEndOfMonthBillRp,
      baselineWithoutSolarBillRp,
      prevMonthFinalBillRp,
      costReductionVsBaselinePct,
      billDiffVsPrevMonthRp,
    };
  }, [comparisonData, home.dailyCostRp, home.dailyCostWithoutSolarRp, tariffFactor]);

  // Render D3 Grouped Bar Chart
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const totalWidth = 640;
    const totalHeight = 300;
    const margin = { top: 28, right: 20, bottom: 42, left: 66 };
    const width = totalWidth - margin.left - margin.right;
    const height = totalHeight - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${totalWidth} ${totalHeight}`);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const periods = comparisonData.map((d) => d.period);
    const subKeys = ['prev', 'curr'] as const;

    const x0 = d3
      .scaleBand<string>()
      .domain(periods)
      .range([0, width])
      .paddingInner(0.26)
      .paddingOuter(0.12);

    const x1 = d3
      .scaleBand<string>()
      .domain(subKeys)
      .range([0, x0.bandwidth()])
      .padding(0.14);

    const getVal = (d: WeeklyComparisonPoint, key: 'prev' | 'curr') => {
      if (metricMode === 'rupiah') {
        return key === 'prev' ? d.prevMonthRp : d.currMonthRp;
      }
      return key === 'prev' ? d.prevMonthKwh : d.currMonthKwh;
    };

    const maxVal =
      d3.max(comparisonData, (d) => Math.max(getVal(d, 'prev'), getVal(d, 'curr'))) || 100;

    const y = d3
      .scaleLinear()
      .domain([0, maxVal * 1.18])
      .nice()
      .range([height, 0]);

    // Horizontal grid lines
    g.append('g')
      .attr('class', 'grid-lines')
      .selectAll('line')
      .data(y.ticks(5))
      .join('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', (t: number) => y(t))
      .attr('y2', (t: number) => y(t))
      .attr('stroke', '#e2e8f0')
      .attr('stroke-dasharray', '3 3');

    // X Axis
    const xAxisGroup = g
      .append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x0).tickSizeOuter(0));

    xAxisGroup.select('.domain').attr('stroke', '#cbd5e1');
    xAxisGroup.selectAll('.tick line').remove();
    xAxisGroup
      .selectAll('.tick text')
      .attr('fill', '#475569')
      .attr('font-size', '11.5px')
      .attr('font-weight', '700')
      .attr('dy', '1.1em');

    // Y Axis
    const yAxis = d3
      .axisLeft(y)
      .ticks(5)
      .tickFormat((val: d3.NumberValue) => {
        const n = Number(val);
        if (metricMode === 'rupiah') {
          return `Rp ${Math.round(n / 1000)}rb`;
        }
        return `${n} kWh`;
      });

    const yAxisGroup = g.append('g').call(yAxis);
    yAxisGroup.select('.domain').remove();
    yAxisGroup.selectAll('.tick line').remove();
    yAxisGroup
      .selectAll('.tick text')
      .attr('fill', '#64748b')
      .attr('font-size', '10.5px')
      .attr('font-weight', '600');

    // Grouped bars
    const periodGroups = g
      .selectAll('g.period-group')
      .data(comparisonData)
      .join('g')
      .attr('class', 'period-group')
      .attr('transform', (d: WeeklyComparisonPoint) => `translate(${x0(d.period) ?? 0},0)`)
      .style('cursor', 'pointer')
      .on('mouseenter', (_event: MouseEvent, d: WeeklyComparisonPoint) => setHoveredPeriod(d))
      .on('mouseleave', () => setHoveredPeriod(null));

    subKeys.forEach((key) => {
      const barColor = key === 'prev' ? '#94a3b8' : metricMode === 'rupiah' ? '#059669' : '#0d9488';

      const bars = periodGroups
        .append('rect')
        .attr('x', x1(key) ?? 0)
        .attr('width', x1.bandwidth())
        .attr('y', height)
        .attr('height', 0)
        .attr('rx', 6)
        .attr('fill', barColor)
        .attr('opacity', (d: WeeklyComparisonPoint) =>
          key === 'curr' && d.isProjectedWeek ? 0.86 : 0.96
        );

      bars
        .transition()
        .duration(480)
        .attr('y', (d: WeeklyComparisonPoint) => y(getVal(d, key)))
        .attr('height', (d: WeeklyComparisonPoint) => Math.max(0, height - y(getVal(d, key))));

      // Value labels above bars
      periodGroups
        .append('text')
        .attr('x', (x1(key) ?? 0) + x1.bandwidth() / 2)
        .attr('y', (d: WeeklyComparisonPoint) => y(getVal(d, key)) - 6)
        .attr('text-anchor', 'middle')
        .attr('font-size', '9.5px')
        .attr('font-weight', '700')
        .attr('fill', key === 'prev' ? '#64748b' : '#065f46')
        .text((d: WeeklyComparisonPoint) => {
          const val = getVal(d, key);
          return metricMode === 'rupiah' ? `${Math.round(val / 1000)}rb` : `${val}`;
        });
    });
  }, [comparisonData, metricMode]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-800 text-white shadow-sm">
            <FileBarChart2 className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Laporan Ringkasan Bulanan (Perbandingan D3 & Proyeksi Biaya)
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Bulan Berjalan vs Bulan Lalu
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan penghematan listrik (kWh & Rupiah) antara bulan sebelumnya dan bulan berjalan menggunakan chart batang D3, disertai proyeksi tagihan akhir bulan.
            </p>
          </div>
        </div>

        {/* Metric Toggle */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start md:self-center">
          <button
            onClick={() => setMetricMode('rupiah')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              metricMode === 'rupiah'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Penghematan (Rupiah)
          </button>
          <button
            onClick={() => setMetricMode('kwh')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              metricMode === 'kwh'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Energi Dihemat (kWh)
          </button>
        </div>
      </div>

      {/* Main Split: D3 Bar Chart + End-of-Month Projection Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: D3 Grouped Bar Chart */}
        <div className="lg:col-span-7 bg-slate-50/70 rounded-2xl border border-slate-200/80 p-4 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-xs bg-slate-400 inline-block" />
                Bulan Sebelumnya (Nov)
              </span>
              <span className="flex items-center gap-1.5 text-emerald-800">
                <span
                  className={`w-3 h-3 rounded-xs inline-block ${
                    metricMode === 'rupiah' ? 'bg-emerald-600' : 'bg-teal-600'
                  }`}
                />
                Bulan Berjalan (Des)
              </span>
            </div>

            {hoveredPeriod ? (
              <span className="text-[11px] font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                {hoveredPeriod.period}:{' '}
                {metricMode === 'rupiah'
                  ? `Rp ${hoveredPeriod.currMonthRp.toLocaleString('id-ID')} vs Rp ${hoveredPeriod.prevMonthRp.toLocaleString('id-ID')}`
                  : `${hoveredPeriod.currMonthKwh} kWh vs ${hoveredPeriod.prevMonthKwh} kWh`}
              </span>
            ) : (
              <span className="text-[11px] text-slate-400 font-medium">
                Arahkan kursor ke batang untuk detail
              </span>
            )}
          </div>

          <div className="w-full overflow-hidden">
            <svg
              ref={svgRef}
              className="w-full h-auto max-h-[300px]"
              role="img"
              aria-label="Chart batang D3 perbandingan penghematan energi bulanan"
            />
          </div>

          {/* Comparison Delta Summary Strip */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/80">
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Total Hemat Energi (kWh)
                </span>
                <span className="text-sm font-extrabold text-slate-900">
                  {summaryStats.currTotalKwh} kWh
                </span>
                <span className="text-[10px] text-slate-500 block">
                  Bulan lalu: {summaryStats.prevTotalKwh} kWh
                </span>
              </div>
              <span
                className={`text-xs font-extrabold px-2 py-1 rounded-lg flex items-center gap-0.5 ${
                  Number(summaryStats.kwhGrowthPct) >= 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                {Number(summaryStats.kwhGrowthPct) >= 0 ? '+' : ''}
                {summaryStats.kwhGrowthPct}%
              </span>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Total Hemat Biaya (Rp)
                </span>
                <span className="text-sm font-extrabold text-emerald-700">
                  Rp {summaryStats.currTotalRp.toLocaleString('id-ID')}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  Bulan lalu: Rp {summaryStats.prevTotalRp.toLocaleString('id-ID')}
                </span>
              </div>
              <span
                className={`text-xs font-extrabold px-2 py-1 rounded-lg flex items-center gap-0.5 ${
                  Number(summaryStats.rpGrowthPct) >= 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                {Number(summaryStats.rpGrowthPct) >= 0 ? '+' : ''}
                {summaryStats.rpGrowthPct}%
              </span>
            </div>
          </div>
        </div>

        {/* Right: End-of-Month Cost Projection Card */}
        <div className="lg:col-span-5 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/40 rounded-2xl border border-emerald-200/90 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-700 text-white">
                <CalendarClock className="w-3.5 h-3.5 text-amber-300" />
                Proyeksi Akhir Bulan ({summaryStats.daysInMonth} Hari)
              </span>
              <span className="text-[11px] font-bold text-slate-500">
                Hari ke-{summaryStats.daysElapsed}/{summaryStats.daysInMonth}
              </span>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-500 block">
                Estimasi Tagihan PLN Akhir Bulan (Dengan Surya & AI)
              </span>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="text-3xl font-black text-slate-900 tracking-tight">
                  Rp {summaryStats.projectedEndOfMonthBillRp.toLocaleString('id-ID')}
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                  -{summaryStats.costReductionVsBaselinePct}% dari Baseline
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Tanpa panel surya & otomatisasi AI, estimasi biaya akhir bulan mencapai{' '}
                <span className="line-through font-semibold text-slate-700">
                  Rp {summaryStats.baselineWithoutSolarBillRp.toLocaleString('id-ID')}
                </span>
                .
              </p>
            </div>

            {/* Visual Cost Comparison Meter */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-500" />
                  Perbandingan Tagihan Bulanan
                </span>
                <span className="font-bold text-emerald-700">
                  {summaryStats.billDiffVsPrevMonthRp >= 0
                    ? `Lebih hemat Rp ${summaryStats.billDiffVsPrevMonthRp.toLocaleString('id-ID')}`
                    : `Naik Rp ${Math.abs(summaryStats.billDiffVsPrevMonthRp).toLocaleString('id-ID')}`}
                </span>
              </div>

              <div className="space-y-2 text-[11px]">
                <div>
                  <div className="flex justify-between text-slate-600 font-semibold mb-1">
                    <span>Proyeksi Bulan Ini (Des)</span>
                    <span className="text-emerald-700 font-bold">
                      Rp {summaryStats.projectedEndOfMonthBillRp.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (summaryStats.projectedEndOfMonthBillRp /
                              Math.max(1, summaryStats.baselineWithoutSolarBillRp)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 font-semibold mb-1">
                    <span>Tagihan Aktual Bulan Lalu (Nov)</span>
                    <span className="text-slate-800 font-bold">
                      Rp {summaryStats.prevMonthFinalBillRp.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-400 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (summaryStats.prevMonthFinalBillRp /
                              Math.max(1, summaryStats.baselineWithoutSolarBillRp)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actionable Footer Note */}
          <div className="p-3 rounded-xl bg-emerald-900 text-white text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 flex-shrink-0" />
            <p className="leading-relaxed text-[11px] text-emerald-50">
              Proyeksi dihitung real-time berdasarkan beban harian saat ini dan skema tarif{' '}
              <strong>Rp {selectedTariff.toLocaleString('id-ID')}/kWh</strong>. Menjaga beban puncak tetap di bawah 3.500 W mempertahankan efisiensi hingga akhir bulan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
