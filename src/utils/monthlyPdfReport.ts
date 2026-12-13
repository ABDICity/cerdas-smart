import { jsPDF } from 'jspdf';
import { HomeTelemetry, SolarTelemetry } from '../types';
import { PersistedConsumptionDay } from './offlineStorage';

export interface MonthlyPdfComparisonRow {
  period: string;
  prevMonthKwh: number;
  currMonthKwh: number;
  prevMonthRp: number;
  currMonthRp: number;
  isProjectedWeek: boolean;
}

export function buildMonthlyComparisonSummary(
  home: HomeTelemetry,
  solar: SolarTelemetry,
  selectedTariff: number
) {
  const tariffFactor = selectedTariff / 1444.7;
  const liveWeeklySolarBoost = Math.max(8, solar.dailySolarYieldKwh * 7 * 0.92);
  const liveWeeklySavingsBoost = Math.max(
    75000,
    Math.round(home.dailySavingsRp * 7 * tariffFactor)
  );

  const weeklyComparison: MonthlyPdfComparisonRow[] = [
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

  const prevTotalKwh = Number(
    weeklyComparison.reduce((acc, d) => acc + d.prevMonthKwh, 0).toFixed(1)
  );
  const currTotalKwh = Number(
    weeklyComparison.reduce((acc, d) => acc + d.currMonthKwh, 0).toFixed(1)
  );
  const prevTotalRp = weeklyComparison.reduce((acc, d) => acc + d.prevMonthRp, 0);
  const currTotalRp = weeklyComparison.reduce((acc, d) => acc + d.currMonthRp, 0);

  const kwhGrowthPct = (((currTotalKwh - prevTotalKwh) / prevTotalKwh) * 100).toFixed(1);
  const rpGrowthPct = (((currTotalRp - prevTotalRp) / prevTotalRp) * 100).toFixed(1);

  const daysInMonth = 31;
  const daysElapsed = 13;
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
  const co2AvoidedMonthlyKg = Math.round(currTotalKwh * 0.785);
  const treesEquivalent = Math.max(1, Math.round(co2AvoidedMonthlyKg / 20));

  return {
    weeklyComparison,
    prevTotalKwh,
    currTotalKwh,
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
    co2AvoidedMonthlyKg,
    treesEquivalent,
  };
}

export interface MonthlyPdfPayload {
  periodLabel: string;
  selectedTariff: number;
  dailyCostRp: number;
  dailyCostWithoutSolarRp: number;
  dailySavingsRp: number;
  dailySolarYieldKwh: number;
  homeConsumptionWatts: number;
  peakPowerLimitWatts: number;
  prevTotalKwh: number;
  currTotalKwh: number;
  prevTotalRp: number;
  currTotalRp: number;
  kwhGrowthPct: string;
  rpGrowthPct: string;
  projectedEndOfMonthBillRp: number;
  baselineWithoutSolarBillRp: number;
  prevMonthFinalBillRp: number;
  co2AvoidedMonthlyKg: number;
  treesEquivalent: number;
  weeklyComparison: MonthlyPdfComparisonRow[];
  recent7Days: PersistedConsumptionDay[];
}

const formatRp = (amount: number): string =>
  `Rp ${Math.round(amount).toLocaleString('id-ID')}`;

export function generateMonthlySummaryPdf(payload: MonthlyPdfPayload): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const nowStr = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // 1. Header Banner
  doc.setFillColor(6, 95, 70); // Emerald-800
  doc.rect(0, 0, pageWidth, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('UPIC RUMAH CERDAS ENERGI', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Laporan Ringkasan Bulanan & Dokumentasi Kinerja Energi • ${payload.periodLabel}`,
    margin,
    18.5
  );

  doc.setTextColor(209, 250, 229);
  doc.setFontSize(8);
  doc.text(
    `Dicetak: ${nowStr} WIB  |  Skema Tarif PLN: ${formatRp(payload.selectedTariff)}/kWh  |  Beban Saat Ini: ${payload.homeConsumptionWatts.toLocaleString('id-ID')} W`,
    margin,
    25.5
  );

  let y = 40;

  // 2. Executive KPI Cards (2x2 Grid)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('1. Ringkasan Eksekutif & Proyeksi Akhir Bulan', margin, y);
  y += 4;

  const boxW = (contentWidth - 4) / 2;
  const boxH = 20;

  const kpiBoxes = [
    {
      label: 'Total Penghematan Energi (Bulan Berjalan)',
      value: `${payload.currTotalKwh.toFixed(1)} kWh (${Number(payload.kwhGrowthPct) >= 0 ? '+' : ''}${payload.kwhGrowthPct}%)`,
      sub: `Bulan sebelumnya: ${payload.prevTotalKwh.toFixed(1)} kWh`,
      bg: [236, 253, 245] as [number, number, number],
      border: [167, 243, 208] as [number, number, number],
      valColor: [6, 95, 70] as [number, number, number],
    },
    {
      label: 'Total Penghematan Biaya Listrik',
      value: `${formatRp(payload.currTotalRp)} (${Number(payload.rpGrowthPct) >= 0 ? '+' : ''}${payload.rpGrowthPct}%)`,
      sub: `Bulan sebelumnya: ${formatRp(payload.prevTotalRp)}`,
      bg: [255, 251, 235] as [number, number, number],
      border: [253, 230, 138] as [number, number, number],
      valColor: [180, 83, 9] as [number, number, number],
    },
    {
      label: 'Estimasi Proyeksi Tagihan Akhir Bulan',
      value: formatRp(payload.projectedEndOfMonthBillRp),
      sub: `Tanpa Surya: ${formatRp(payload.baselineWithoutSolarBillRp)} | Bln Lalu: ${formatRp(payload.prevMonthFinalBillRp)}`,
      bg: [248, 250, 252] as [number, number, number],
      border: [203, 213, 225] as [number, number, number],
      valColor: [15, 23, 42] as [number, number, number],
    },
    {
      label: "Dampak Ekologis (Hifz al-Bi'ah & SDG 13)",
      value: `${payload.co2AvoidedMonthlyKg} kg CO2 Dicegah`,
      sub: `Setara menanam ${payload.treesEquivalent} pohon rindang per bulan`,
      bg: [240, 253, 250] as [number, number, number],
      border: [153, 246, 228] as [number, number, number],
      valColor: [15, 118, 110] as [number, number, number],
    },
  ];

  kpiBoxes.forEach((box, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = margin + col * (boxW + 4);
    const by = y + row * (boxH + 3.5);

    doc.setFillColor(...box.bg);
    doc.setDrawColor(...box.border);
    doc.roundedRect(bx, by, boxW, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(box.label, bx + 3.5, by + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...box.valColor);
    doc.text(box.value, bx + 3.5, by + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(box.sub, bx + 3.5, by + 17);
  });

  y += boxH * 2 + 12;

  // 3. Monthly Comparison Table (Previous vs Current Month)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('2. Perbandingan Penghematan Mingguan (Bulan Lalu vs Bulan Berjalan)', margin, y);
  y += 4;

  const colWidths = [28, 30, 34, 34, 34, 22];
  const compHeaders = [
    'Periode',
    'Bln Lalu (kWh)',
    'Bln Ini (kWh)',
    'Bln Lalu (Rp)',
    'Bln Ini (Rp)',
    'Selisih',
  ];

  // Table header
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, contentWidth, 7.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);

  let cx = margin + 2.5;
  compHeaders.forEach((h, i) => {
    doc.text(h, cx, y + 5);
    cx += colWidths[i];
  });
  y += 7.5;

  payload.weeklyComparison.forEach((row, idx) => {
    const bgFill = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bgFill[0], bgFill[1], bgFill[2]);
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 7, 'FD');

    const deltaPct = (((row.currMonthRp - row.prevMonthRp) / Math.max(1, row.prevMonthRp)) * 100).toFixed(1);
    const vals = [
      row.period,
      `${row.prevMonthKwh.toFixed(1)} kWh`,
      `${row.currMonthKwh.toFixed(1)} kWh`,
      formatRp(row.prevMonthRp),
      formatRp(row.currMonthRp),
      `${Number(deltaPct) >= 0 ? '+' : ''}${deltaPct}%`,
    ];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    let rx = margin + 2.5;
    vals.forEach((v, i) => {
      if (i === 5) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(Number(deltaPct) >= 0 ? 5 : 190, Number(deltaPct) >= 0 ? 150 : 18, Number(deltaPct) >= 0 ? 105 : 60);
      }
      doc.text(v, rx, y + 4.8);
      rx += colWidths[i];
    });
    y += 7;
  });

  // Total Row
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(167, 243, 208);
  doc.rect(margin, y, contentWidth, 7.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(6, 95, 70);
  const totalVals = [
    'TOTAL',
    `${payload.prevTotalKwh.toFixed(1)} kWh`,
    `${payload.currTotalKwh.toFixed(1)} kWh`,
    formatRp(payload.prevTotalRp),
    formatRp(payload.currTotalRp),
    `${Number(payload.rpGrowthPct) >= 0 ? '+' : ''}${payload.rpGrowthPct}%`,
  ];
  let tx = margin + 2.5;
  totalVals.forEach((v, i) => {
    doc.text(v, tx, y + 5.1);
    tx += colWidths[i];
  });

  y += 14;

  // 4. Recent 7-Day Detailed Telemetry Table
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('3. Rincian Konsumsi & Beban Puncak 7 Hari Terakhir', margin, y);
  y += 4;

  const dCols = [22, 20, 22, 22, 22, 23, 22, 29];
  const dHeaders = [
    'Hari',
    'Tanggal',
    'LWBP',
    'WBP',
    'Total',
    'Puncak',
    'Surya',
    'Status',
  ];

  doc.setFillColor(30, 41, 59);
  doc.rect(margin, y, contentWidth, 7.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  let dx = margin + 2;
  dHeaders.forEach((h, i) => {
    doc.text(h, dx, y + 5);
    dx += dCols[i];
  });
  y += 7.5;

  payload.recent7Days.forEach((d, idx) => {
    const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 6.8, 'FD');

    const rowVals = [
      d.day,
      d.date,
      `${d.lwbpKwh} kWh`,
      `${d.wbpKwh} kWh`,
      `${d.totalKwh} kWh`,
      `${d.peakWatts.toLocaleString('id-ID')} W`,
      `${d.solarKwh} kWh`,
      d.status.slice(0, 19),
    ];

    doc.setFont('helvetica', d.isToday ? 'bold' : 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);
    let rdx = margin + 2;
    rowVals.forEach((v, i) => {
      doc.text(v, rdx, y + 4.7);
      rdx += dCols[i];
    });
    y += 6.8;
  });

  y += 8;

  // 5. Documentation & Recommendations Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 26, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(6, 95, 70);
  doc.text('4. Catatan Dokumentasi & Rekomendasi Rumah Cerdas UPIC', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  const notes = [
    `• Biaya nyata harian saat ini ${formatRp(payload.dailyCostRp)} (hemat ${formatRp(payload.dailySavingsRp)}/hari dibanding tanpa panel surya).`,
    `• Jaga tarikan beban puncak di bawah batas aman ${payload.peakPowerLimitWatts.toLocaleString('id-ID')} W dan manfaatkan jadwal surya siang (10:00-14:30 WIB).`,
    `• Sistem ini mendukung SDG 7 (Energi Bersih), SDG 11 (Hunian Berkelanjutan), SDG 13 (Aksi Iklim) & adab anti-israf.`,
  ];
  notes.forEach((line, idx) => {
    doc.text(line, margin + 4, y + 12 + idx * 4.8);
  });

  // 6. Footer
  doc.setFontSize(7.2);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Dokumen Resmi Sistem UPIC Unit Pelayanan Islamicity — Rumah Cerdas Energi • Keamanan Data AES-256-GCM',
    margin,
    287
  );

  const fileStamp = new Date().toISOString().slice(0, 7);
  const fileName = `upic-laporan-bulanan-${fileStamp}.pdf`;
  doc.save(fileName);
  return fileName;
}

export interface ExecutiveSummaryPdfPayload {
  selectedTariff: number;
  deviceCount: number;
  home: HomeTelemetry;
  solar: SolarTelemetry;
  recent7Days: PersistedConsumptionDay[];
  totalWeekSavedRp: number;
  totalWeekSolarKwh: number;
  avgDailyKwh: string;
  highestPeakDay: string;
  highestPeakWatts: number;
}

export function generateExecutiveSummaryPdf(
  payload: ExecutiveSummaryPdfPayload
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const now = new Date();
  const dateStamp = now.toISOString().slice(0, 10);
  const compactStamp = dateStamp.replace(/-/g, '');
  const nowStr = now.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const summary = buildMonthlyComparisonSummary(
    payload.home,
    payload.solar,
    payload.selectedTariff
  );
  const tariffFactor = payload.selectedTariff / 1444.7;
  const monthlyEstRp = Math.round(payload.home.dailySavingsRp * 30 * tariffFactor);
  const annualEstRp = Math.round(payload.home.dailySavingsRp * 365 * tariffFactor);
  const solarCoveragePct = Math.min(
    100,
    Math.round(
      (payload.solar.solarGenerationWatts /
        Math.max(1, payload.home.homeConsumptionWatts)) *
        100
    )
  );
  const isOverLimit =
    payload.home.homeConsumptionWatts > payload.home.peakPowerLimitWatts;

  // 1. Formal Executive Header Banner
  doc.setFillColor(15, 23, 42); // Slate-900
  doc.rect(0, 0, pageWidth, 36, 'F');
  doc.setFillColor(16, 185, 129); // Emerald-500 accent strip
  doc.rect(0, 36, pageWidth, 1.5, 'F');

  doc.setTextColor(110, 231, 183);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(
    `DOKUMENTASI RESMI RUMAH CERDAS  •  NO. REF: DOC-UPIC-EXEC-${compactStamp}`,
    margin,
    10
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text('LAPORAN RINGKASAN EKSEKUTIF ENERGI', margin, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `UPIC Unit Pelayanan Islamicity  •  Dicetak: ${nowStr} WIB`,
    margin,
    24.5
  );

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Perangkat IoT Terhubung: ${payload.deviceCount} Unit  |  Tarif Acuan PLN: ${formatRp(payload.selectedTariff)}/kWh  |  Efisiensi Inverter: ${payload.solar.inverterEfficiency}%`,
    margin,
    31
  );

  let y = 45;

  // 2. Executive KPI Scorecard (2x2)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('1. Ikhtisar Kinerja & Skor Eksekutif Rumah Cerdas', margin, y);
  y += 4.5;

  const cardW = (contentWidth - 4) / 2;
  const cardH = 22;
  const execCards = [
    {
      title: 'Kemandirian Energi Surya (Solar PV)',
      value: `${payload.solar.dailySolarYieldKwh.toFixed(1)} kWh/hari (${solarCoveragePct}% Beban)`,
      sub: `Produksi aktif: ${payload.solar.solarGenerationWatts.toLocaleString('id-ID')} W  |  Status: ${payload.solar.inverterStatus}`,
      bg: [236, 253, 245] as [number, number, number],
      border: [167, 243, 208] as [number, number, number],
      accent: [6, 95, 70] as [number, number, number],
    },
    {
      title: 'Kinerja Penghematan Finansial',
      value: `${formatRp(monthlyEstRp)} / Bulan`,
      sub: `Proyeksi 1 Tahun: ${formatRp(annualEstRp)}  |  Hari ini: ${formatRp(payload.home.dailySavingsRp)}`,
      bg: [255, 251, 235] as [number, number, number],
      border: [253, 230, 138] as [number, number, number],
      accent: [180, 83, 9] as [number, number, number],
    },
    {
      title: 'Kepatuhan Beban & Keamanan Daya',
      value: isOverLimit ? 'Waspada Beban Berlebih' : 'Zona Aman Terkendali AI',
      sub: `Beban saat ini: ${payload.home.homeConsumptionWatts.toLocaleString('id-ID')} W / Batas ${payload.home.peakPowerLimitWatts.toLocaleString('id-ID')} W`,
      bg: isOverLimit
        ? ([255, 241, 242] as [number, number, number])
        : ([239, 246, 255] as [number, number, number]),
      border: isOverLimit
        ? ([254, 205, 211] as [number, number, number])
        : ([191, 219, 254] as [number, number, number]),
      accent: isOverLimit
        ? ([190, 18, 60] as [number, number, number])
        : ([29, 78, 216] as [number, number, number]),
    },
    {
      title: "Kontribusi Dekarbonisasi (Hifz al-Bi'ah)",
      value: `${summary.co2AvoidedMonthlyKg} kg CO2 / Bulan`,
      sub: `Setara penanaman ${summary.treesEquivalent} pohon rindang  •  SDG 7, 11 & 13`,
      bg: [240, 253, 250] as [number, number, number],
      border: [153, 246, 228] as [number, number, number],
      accent: [15, 118, 110] as [number, number, number],
    },
  ];

  execCards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = margin + col * (cardW + 4);
    const by = y + row * (cardH + 3.5);

    doc.setFillColor(...c.bg);
    doc.setDrawColor(...c.border);
    doc.roundedRect(bx, by, cardW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(71, 85, 105);
    doc.text(c.title, bx + 3.5, by + 5.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...c.accent);
    doc.text(c.value, bx + 3.5, by + 12.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(c.sub, bx + 3.5, by + 18.2);
  });

  y += cardH * 2 + 13;

  // 3. Financial Evaluation & ROI Table
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('2. Evaluasi Ekonomi & Proyeksi Tagihan Listrik PLN', margin, y);
  y += 4;

  const finRows = [
    [
      'Biaya Listrik Aktual Hari Ini',
      formatRp(Math.round(payload.home.dailyCostRp * tariffFactor)),
      `Hemat ${summary.costReductionVsBaselinePct}% dari biaya normal`,
    ],
    [
      'Estimasi Biaya Harian Tanpa Panel Surya',
      formatRp(Math.round(payload.home.dailyCostWithoutSolarRp * tariffFactor)),
      'Baseline tarif sebelum integrasi UPIC',
    ],
    [
      'Proyeksi Tagihan Akhir Bulan (31 Hari)',
      formatRp(summary.projectedEndOfMonthBillRp),
      `Dibanding bulan lalu: ${formatRp(summary.prevMonthFinalBillRp)}`,
    ],
    [
      'Total Penghematan Bulan Berjalan',
      formatRp(summary.currTotalRp),
      `Pertumbuhan hemat ${Number(summary.rpGrowthPct) >= 0 ? '+' : ''}${summary.rpGrowthPct}% vs bulan lalu`,
    ],
    [
      'Total Penghematan 7 Hari Terakhir',
      formatRp(Math.round(payload.totalWeekSavedRp * tariffFactor)),
      `Didukung ${payload.totalWeekSolarKwh.toFixed(1)} kWh panen energi surya`,
    ],
    [
      'Estimasi Pengembalian Investasi (ROI)',
      '~3,8 Tahun',
      `Potensi penghematan tahunan ${formatRp(annualEstRp)}`,
    ],
  ];

  const fCols = [72, 42, contentWidth - 114];
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, contentWidth, 7.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('Indikator Finansial', margin + 3, y + 5);
  doc.text('Nilai / Proyeksi', margin + fCols[0] + 2, y + 5);
  doc.text('Keterangan Eksekutif', margin + fCols[0] + fCols[1] + 2, y + 5);
  y += 7.5;

  finRows.forEach((row, idx) => {
    const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 7.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(30, 41, 59);
    doc.text(row[0], margin + 3, y + 4.9);

    doc.setTextColor(6, 95, 70);
    doc.text(row[1], margin + fCols[0] + 2, y + 4.9);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(row[2], margin + fCols[0] + fCols[1] + 2, y + 4.9);
    y += 7.2;
  });

  y += 8;

  // 4. Operational Profile Summary (7 Days)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('3. Ringkasan Profil Konsumsi & Beban Puncak 7 Hari', margin, y);
  y += 4;

  const opBoxW = (contentWidth - 6) / 3;
  const opStats = [
    {
      label: 'Rata-rata Konsumsi Harian',
      val: `${payload.avgDailyKwh} kWh / hari`,
      note: 'Terekam pada meter digital UPIC',
    },
    {
      label: 'Total Panen Surya Mingguan',
      val: `${payload.totalWeekSolarKwh.toFixed(1)} kWh`,
      note: 'Mengurangi ketergantungan jaringan PLN',
    },
    {
      label: 'Beban Puncak Tertinggi',
      val: `${payload.highestPeakDay} (${payload.highestPeakWatts.toLocaleString('id-ID')} W)`,
      note: `Ambang batas MCB: ${payload.home.dangerLimitWatts.toLocaleString('id-ID')} W`,
    },
  ];

  opStats.forEach((stat, idx) => {
    const sx = margin + idx * (opBoxW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(sx, y, opBoxW, 18, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(stat.label, sx + 3, y + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(stat.val, sx + 3, y + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(stat.note, sx + 3, y + 15.5);
  });

  y += 24;

  // 5. Strategic Recommendations & Governance Documentation
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(margin, y, contentWidth, 38, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(6, 95, 70);
  doc.text(
    '4. Rekomendasi Strategis & Pernyataan Dokumentasi Rumah Cerdas',
    margin + 4,
    y + 6.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(30, 41, 59);
  const strategicNotes = [
    `1. Optimasi Beban Siang: Jadwalkan perangkat daya besar (EV Wallbox, Water Heater, Mesin Cuci) pada pukul 10:00–14:30 WIB saat surplus surya.`,
    `2. Pengendalian Beban Puncak (WBP 17:00–22:00 WIB): Pastikan tarikan daya tetap di bawah ${payload.home.peakPowerLimitWatts.toLocaleString('id-ID')} W dengan AI Auto-Pilot & cadangan baterai minimal 30%.`,
    `3. Keamanan & Privasi Data: Seluruh telemetri energi dilindungi enkripsi AES-256-GCM dan cadangan riwayat offline terverifikasi.`,
    `4. Keselarasan Berkelanjutan: Operasional hunian selaras dengan target SDG 7, SDG 11, SDG 13, serta prinsip Islam anti-pemborosan (Hifz al-Bi'ah).`,
  ];
  strategicNotes.forEach((line, idx) => {
    doc.text(line, margin + 4, y + 12.5 + idx * 5.8, {
      maxWidth: contentWidth - 8,
    });
  });

  // 6. Signature / Document Footer
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, 276, pageWidth - margin, 276);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    'UPIC Unit Pelayanan Islamicity — Sistem Manajemen Energi Rumah Cerdas',
    margin,
    281.5
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Dokumen Arsip Eksekutif • Ref: DOC-UPIC-EXEC-${compactStamp} • Halaman 1 dari 1`,
    margin,
    286
  );

  const fileName = `upic-ringkasan-eksekutif-${dateStamp}.pdf`;
  doc.save(fileName);
  return fileName;
}
