import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingDown,
  Coins,
  Leaf,
  TreeDeciduous,
  DollarSign,
  Calendar,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle,
  Activity,
  AlertTriangle,
  Zap,
  Info,
  Layers,
  BarChart3,
  HardDrive,
  RotateCcw,
  Save,
  Download,
  Clock,
  FileText,
  FileCheck2,
  LayoutGrid,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
} from 'recharts';
import { HomeTelemetry, SolarTelemetry, SmartDevice } from '../types';
import { INITIAL_DEVICES } from '../data/mockData';
import {
  MonthlyEfficiencyTrendChart,
  build30DayEfficiencyHistory,
} from './MonthlyEfficiencyTrendChart';
import { MonthlySummaryReportD3 } from './MonthlySummaryReportD3';
import {
  STORAGE_KEYS,
  PersistedConsumptionDay,
  AutoCsvExportConfig,
  readOfflineJson,
  writeOfflineJson,
  loadOfflineMeta,
} from '../utils/offlineStorage';
import {
  buildMonthlyComparisonSummary,
  generateMonthlySummaryPdf,
  generateExecutiveSummaryPdf,
} from '../utils/monthlyPdfReport';
import { soundFx } from '../utils/soundEffects';

interface CostSavingsAnalyticsProps {
  home: HomeTelemetry;
  solar: SolarTelemetry;
  devices?: SmartDevice[];
  deviceCount?: number;
  onResetOfflineData?: () => void;
}

export const CostSavingsAnalytics: React.FC<CostSavingsAnalyticsProps> = ({
  home,
  solar,
  devices = INITIAL_DEVICES,
  deviceCount = devices.length,
  onResetOfflineData,
}) => {
  const [selectedTariff, setSelectedTariff] = useState<number>(() =>
    readOfflineJson<number>(STORAGE_KEYS.SELECTED_TARIFF, 1444.7)
  ); // Rp / kWh
  const [chartViewMode, setChartViewMode] = useState<'stacked_wbp' | 'peak_demand' | 'total_kwh'>('stacked_wbp');
  const [offlineSavedBanner, setOfflineSavedBanner] = useState<string | null>(null);
  const [csvExportBanner, setCsvExportBanner] = useState<string | null>(null);
  const [csvScope, setCsvScope] = useState<'7d' | '30d' | 'all'>('all');
  const [selectedAuditRoom, setSelectedAuditRoom] = useState<string>('ALL');
  const [autoCsvConfig, setAutoCsvConfig] = useState<AutoCsvExportConfig>(() =>
    readOfflineJson<AutoCsvExportConfig>(STORAGE_KEYS.AUTO_CSV_EXPORT, {
      enabled: false,
      frequency: 'weekend',
      exportTime: '23:55',
      lastExportDate: null,
      lastExportLabel: null,
    })
  );

  // Dynamic values for today based on real-time home load
  const isOverloadNow = home.homeConsumptionWatts > home.peakPowerLimitWatts;
  const todayPeakWatts = Math.max(
    isOverloadNow ? home.homeConsumptionWatts : 3350,
    home.homeConsumptionWatts
  );
  const todayTotalKwh = Math.round(((home.homeConsumptionWatts * 6.5) / 1000 + 7.8) * 10) / 10;
  const todayWbpKwh = Math.round((todayTotalKwh * 0.32) * 10) / 10;
  const todayLwbpKwh = Math.round((todayTotalKwh - todayWbpKwh) * 10) / 10;

  const consumptionData: PersistedConsumptionDay[] = useMemo(() => {
    const cachedHistory = readOfflineJson<PersistedConsumptionDay[] | null>(
      STORAGE_KEYS.CONSUMPTION_HISTORY,
      null
    );

    const baseHistory: PersistedConsumptionDay[] =
      cachedHistory && cachedHistory.length === 7
        ? cachedHistory.slice(0, 6)
        : [
            {
              day: 'Senin',
              date: '28 Sep',
              lwbpKwh: 12.8,
              wbpKwh: 5.4,
              totalKwh: 18.2,
              peakWatts: 3150,
              savedRp: 19800,
              solarKwh: 13.8,
              status: 'Normal',
              isPeakDay: false,
            },
            {
              day: 'Selasa',
              date: '29 Sep',
              lwbpKwh: 13.9,
              wbpKwh: 5.9,
              totalKwh: 19.8,
              peakWatts: 3320,
              savedRp: 21500,
              solarKwh: 15.2,
              status: 'Normal',
              isPeakDay: false,
            },
            {
              day: 'Rabu',
              date: '30 Sep',
              lwbpKwh: 14.6,
              wbpKwh: 6.8,
              totalKwh: 21.4,
              peakWatts: 3650,
              savedRp: 23400,
              solarKwh: 16.5,
              status: 'Beban Puncak Tinggi',
              isPeakDay: false,
            },
            {
              day: 'Kamis',
              date: '01 Okt',
              lwbpKwh: 12.7,
              wbpKwh: 4.8,
              totalKwh: 17.5,
              peakWatts: 2980,
              savedRp: 18200,
              solarKwh: 12.9,
              status: 'Efisien',
              isPeakDay: false,
            },
            {
              day: 'Jumat',
              date: '02 Okt',
              lwbpKwh: 15.2,
              wbpKwh: 7.6,
              totalKwh: 22.8,
              peakWatts: 4120,
              savedRp: 24100,
              solarKwh: 17.1,
              status: 'Puncak Mingguan (Waspada)',
              isPeakDay: true,
            },
            {
              day: 'Sabtu',
              date: '03 Okt',
              lwbpKwh: 14.1,
              wbpKwh: 6.0,
              totalKwh: 20.1,
              peakWatts: 3480,
              savedRp: 22800,
              solarKwh: 16.0,
              status: 'Normal',
              isPeakDay: false,
            },
          ];

    return [
      ...baseHistory,
      {
        day: 'Minggu',
        date: 'Hari ini',
        lwbpKwh: todayLwbpKwh,
        wbpKwh: todayWbpKwh,
        totalKwh: todayTotalKwh,
        peakWatts: todayPeakWatts,
        savedRp: home.dailySavingsRp,
        solarKwh: solar.dailySolarYieldKwh,
        status: isOverloadNow ? 'Beban Lebih Aktif!' : 'Terkendali AI',
        isToday: true,
        isPeakDay: isOverloadNow,
      },
    ];
  }, [todayLwbpKwh, todayWbpKwh, todayTotalKwh, todayPeakWatts, home.dailySavingsRp, solar.dailySolarYieldKwh, isOverloadNow]);

  useEffect(() => {
    writeOfflineJson(STORAGE_KEYS.CONSUMPTION_HISTORY, consumptionData);
  }, [consumptionData]);

  useEffect(() => {
    writeOfflineJson(STORAGE_KEYS.SELECTED_TARIFF, selectedTariff);
  }, [selectedTariff]);

  const handleSaveSnapshotNow = () => {
    writeOfflineJson(STORAGE_KEYS.CONSUMPTION_HISTORY, consumptionData);
    writeOfflineJson(STORAGE_KEYS.SELECTED_TARIFF, selectedTariff);
    soundFx.playSuccessChime();
    const timeLabel = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setOfflineSavedBanner(`Snapshot historis 7 hari & status ${deviceCount} perangkat disimpan ke localStorage (${timeLabel} WIB).`);
    setTimeout(() => setOfflineSavedBanner(null), 4000);
  };

  const triggerCsvDownload = (mode: 'manual' | 'daily_auto' | 'daily_now') => {
    const tariffFactor = selectedTariff / 1444.7;
    const escapeCsv = (value: string | number) => {
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'Hari',
      'Tanggal',
      'Konsumsi LWBP (kWh)',
      'Konsumsi WBP Puncak (kWh)',
      'Total Konsumsi (kWh)',
      'Daya Puncak (Watt)',
      'Panen Surya (kWh)',
      'Pengeluaran PLN Aktual (Rp)',
      'Estimasi Biaya Tanpa Surya (Rp)',
      'Penghematan Harian (Rp)',
      'Tarif PLN Acuan (Rp/kWh)',
      'Status Beban',
    ];

    const targetRows =
      mode === 'daily_auto' || mode === 'daily_now'
        ? consumptionData.filter((d) => d.isToday)
        : consumptionData;

    let totalExpRp = 0;
    let totalBaselineRp = 0;
    let totalSavedRp = 0;

    const rows = targetRows.map((item) => {
      const baselineCostRp = Math.round(item.totalKwh * selectedTariff);
      const savedScaledRp = Math.round(item.savedRp * tariffFactor);
      const expenditureRp = item.isToday
        ? Math.round(home.dailyCostRp * tariffFactor)
        : Math.max(2500, baselineCostRp - savedScaledRp);

      totalExpRp += expenditureRp;
      totalBaselineRp += baselineCostRp;
      totalSavedRp += savedScaledRp;

      return [
        item.day,
        item.isToday ? new Date().toLocaleDateString('id-ID') : item.date,
        item.lwbpKwh.toFixed(1),
        item.wbpKwh.toFixed(1),
        item.totalKwh.toFixed(1),
        item.peakWatts,
        item.solarKwh.toFixed(1),
        expenditureRp,
        baselineCostRp,
        savedScaledRp,
        selectedTariff,
        item.status,
      ];
    });

    const summaryRows =
      mode === 'manual'
        ? [
            [
              'TOTAL 7 HARI',
              '-',
              consumptionData.reduce((s, d) => s + d.lwbpKwh, 0).toFixed(1),
              consumptionData.reduce((s, d) => s + d.wbpKwh, 0).toFixed(1),
              totalWeekKwh.toFixed(1),
              highestPeakRecord.peakWatts,
              totalWeekSolar.toFixed(1),
              totalExpRp,
              totalBaselineRp,
              totalSavedRp,
              selectedTariff,
              'Ringkasan Mingguan',
            ],
          ]
        : [];

    let csvLines: (string | number)[][] = [];

    if (mode === 'daily_auto' || mode === 'daily_now' || csvScope === '7d' || csvScope === 'all') {
      csvLines.push(headers, ...rows, ...summaryRows);
    }

    if (mode === 'manual' && (csvScope === '30d' || csvScope === 'all')) {
      const history30 = build30DayEfficiencyHistory(home.dailySavingsRp);
      if (csvLines.length > 0) {
        csvLines.push([]);
      }
      csvLines.push([
        'Hari Ke-',
        'Tanggal',
        'Skor Efisiensi (%)',
        'Swasembada Surya (%)',
        'Estimasi Konsumsi Harian (kWh)',
        'Pengeluaran PLN Aktual (Rp)',
        'Penghematan Harian (Rp)',
        'Tarif PLN Acuan (Rp/kWh)',
        'Catatan Perubahan Gaya Hidup',
      ]);

      let sum30Kwh = 0;
      let sum30ExpRp = 0;
      let sum30SavedRp = 0;

      history30.forEach((h) => {
        const estKwh = Number((22.5 - ((h.score - 65) / 30) * 5.2).toFixed(1));
        const savedScaled = Math.round(h.savingsRp * tariffFactor);
        const baselineRp = Math.round(estKwh * selectedTariff);
        const expRp = Math.max(2500, baselineRp - savedScaled);

        sum30Kwh += estKwh;
        sum30ExpRp += expRp;
        sum30SavedRp += savedScaled;

        csvLines.push([
          h.day,
          h.date,
          h.score,
          h.selfSufficiency,
          estKwh.toFixed(1),
          expRp,
          savedScaled,
          selectedTariff,
          h.note,
        ]);
      });

      csvLines.push([
        'TOTAL 30 HARI',
        '-',
        '-',
        '-',
        sum30Kwh.toFixed(1),
        sum30ExpRp,
        sum30SavedRp,
        selectedTariff,
        'Ringkasan Historis 30 Hari',
      ]);
    }

    const csvContent =
      '\uFEFF' +
      csvLines.map((row) => row.map(escapeCsv).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    const fileName =
      mode === 'manual'
        ? `upic-historis-energi-pengeluaran-${csvScope}-${dateStamp}.csv`
        : `upic-data-harian-energi-${dateStamp}.csv`;
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    soundFx.playSuccessChime();

    if (mode === 'daily_auto' || mode === 'daily_now') {
      const nowLabel = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setAutoCsvConfig((prev) => ({
        ...prev,
        lastExportDate: dateStamp,
        lastExportLabel: `${dateStamp}, ${nowLabel} WIB`,
      }));
      setCsvExportBanner(
        mode === 'daily_auto'
          ? `Ekspor otomatis data harian CSV selesai (${fileName}).`
          : `Data harian hari ini berhasil diekspor ke ${fileName}.`
      );
    } else {
      const scopeLabel =
        csvScope === '7d'
          ? '7 hari rinci'
          : csvScope === '30d'
          ? '30 hari historis'
          : 'lengkap (7 hari + 30 hari)';
      setCsvExportBanner(
        `File CSV ${scopeLabel} berhasil diunduh (${fileName}).`
      );
    }
    setTimeout(() => setCsvExportBanner(null), 4000);
  };

  const handleExportCsv = () => triggerCsvDownload('manual');

  const handleExportMonthlyPdfFromBanner = () => {
    const summary = buildMonthlyComparisonSummary(home, solar, selectedTariff);
    const fileName = generateMonthlySummaryPdf({
      periodLabel: 'Desember 2026 (vs November 2026)',
      selectedTariff,
      dailyCostRp: home.dailyCostRp,
      dailyCostWithoutSolarRp: home.dailyCostWithoutSolarRp,
      dailySavingsRp: home.dailySavingsRp,
      dailySolarYieldKwh: solar.dailySolarYieldKwh,
      homeConsumptionWatts: home.homeConsumptionWatts,
      peakPowerLimitWatts: home.peakPowerLimitWatts,
      prevTotalKwh: summary.prevTotalKwh,
      currTotalKwh: summary.currTotalKwh,
      prevTotalRp: summary.prevTotalRp,
      currTotalRp: summary.currTotalRp,
      kwhGrowthPct: summary.kwhGrowthPct,
      rpGrowthPct: summary.rpGrowthPct,
      projectedEndOfMonthBillRp: summary.projectedEndOfMonthBillRp,
      baselineWithoutSolarBillRp: summary.baselineWithoutSolarBillRp,
      prevMonthFinalBillRp: summary.prevMonthFinalBillRp,
      co2AvoidedMonthlyKg: summary.co2AvoidedMonthlyKg,
      treesEquivalent: summary.treesEquivalent,
      weeklyComparison: summary.weeklyComparison,
      recent7Days: consumptionData,
    });
    soundFx.playSuccessChime();
    setCsvExportBanner(`Laporan bulanan ringkas PDF berhasil diunduh (${fileName}).`);
    setTimeout(() => setCsvExportBanner(null), 4000);
  };

  const handleExportExecutivePdf = () => {
    const fileName = generateExecutiveSummaryPdf({
      selectedTariff,
      deviceCount,
      home,
      solar,
      recent7Days: consumptionData,
      totalWeekSavedRp: totalWeekSaved,
      totalWeekSolarKwh: totalWeekSolar,
      avgDailyKwh,
      highestPeakDay: highestPeakRecord.day,
      highestPeakWatts: highestPeakRecord.peakWatts,
    });
    soundFx.playSuccessChime();
    setCsvExportBanner(`Laporan ringkasan eksekutif PDF berhasil diunduh (${fileName}).`);
    setTimeout(() => setCsvExportBanner(null), 4000);
  };

  const roomAuditSummary = useMemo(() => {
    const grouped = new Map<string, SmartDevice[]>();
    devices.forEach((dev) => {
      const list = grouped.get(dev.room) ?? [];
      list.push(dev);
      grouped.set(dev.room, list);
    });

    const rawRooms = Array.from(grouped.entries()).map(([room, roomDevices]) => {
      const loadDevices = roomDevices.filter((d) => d.category !== 'solar');
      const solarDevices = roomDevices.filter((d) => d.category === 'solar');
      const activeLoadDevices = loadDevices.filter((d) => d.isOn);

      const activeWatts = activeLoadDevices.reduce((s, d) => s + d.currentWatts, 0);
      const maxWatts = loadDevices.reduce((s, d) => s + d.maxWatts, 0);
      const dailyKwh = Number(
        loadDevices.reduce((s, d) => s + d.dailyKwh, 0).toFixed(1)
      );
      const solarDailyKwh = Number(
        solarDevices.reduce((s, d) => s + d.dailyKwh, 0).toFixed(1)
      );
      const estimatedDailyCostRp = Math.round(dailyKwh * selectedTariff);
      const estimatedMonthlyCostRp = Math.round(dailyKwh * 30 * selectedTariff);
      const hasAnomaly = roomDevices.some((d) => Boolean(d.isSuspicious));
      const statusLabel = hasAnomaly
        ? 'Anomali Terdeteksi'
        : activeLoadDevices.length > 0
        ? 'Aktif'
        : 'Siaga Eco';

      return {
        room,
        totalDevices: roomDevices.length,
        activeDeviceCount: activeLoadDevices.length,
        activeWatts,
        maxWatts,
        dailyKwh,
        solarDailyKwh,
        estimatedDailyCostRp,
        estimatedMonthlyCostRp,
        hasAnomaly,
        statusLabel,
        deviceNames: roomDevices.map((d) => d.name).join(' | '),
        devices: roomDevices,
      };
    });

    const totalDailyKwhAllRooms = Math.max(
      0.1,
      rawRooms.reduce((sum, r) => sum + r.dailyKwh, 0)
    );

    return rawRooms
      .map((r) => ({
        ...r,
        sharePct: Math.round((r.dailyKwh / totalDailyKwhAllRooms) * 100),
      }))
      .sort((a, b) => b.dailyKwh - a.dailyKwh || b.activeWatts - a.activeWatts);
  }, [devices, selectedTariff]);

  const filteredRoomAuditSummary = useMemo(
    () =>
      selectedAuditRoom === 'ALL'
        ? roomAuditSummary
        : roomAuditSummary.filter((r) => r.room === selectedAuditRoom),
    [roomAuditSummary, selectedAuditRoom]
  );

  const handleExportRoomAuditCsv = (roomFilterOverride?: string) => {
    const activeFilter = roomFilterOverride ?? selectedAuditRoom;
    const targetRooms =
      activeFilter === 'ALL'
        ? roomAuditSummary
        : roomAuditSummary.filter((r) => r.room === activeFilter);
    const targetDevices =
      activeFilter === 'ALL'
        ? devices
        : devices.filter((d) => d.room === activeFilter);

    const escapeCsv = (value: string | number) => {
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const totalWatts = targetRooms.reduce((s, r) => s + r.activeWatts, 0);
    const totalMaxWatts = targetRooms.reduce((s, r) => s + r.maxWatts, 0);
    const totalKwh = targetRooms.reduce((s, r) => s + r.dailyKwh, 0);
    const totalSolarKwh = targetRooms.reduce((s, r) => s + r.solarDailyKwh, 0);
    const totalDailyRp = targetRooms.reduce((s, r) => s + r.estimatedDailyCostRp, 0);
    const totalMonthlyRp = targetRooms.reduce((s, r) => s + r.estimatedMonthlyCostRp, 0);
    const totalSharePct = targetRooms.reduce((s, r) => s + r.sharePct, 0);

    const csvLines: (string | number)[][] = [
      ['AUDIT DETAIL KONSUMSI ENERGI PER RUANGAN — UPIC RUMAH CERDAS ENERGI'],
      [
        'Cakupan Ekspor',
        activeFilter === 'ALL' ? 'Semua Ruangan' : activeFilter,
        'Tanggal Audit',
        new Date().toLocaleString('id-ID'),
        'Tarif Acuan PLN (Rp/kWh)',
        selectedTariff,
      ],
      [],
      [
        'Ruangan',
        'Jumlah Perangkat',
        'Perangkat Aktif',
        'Daya Aktif Saat Ini (Watt)',
        'Kapasitas Beban Maks (Watt)',
        'Konsumsi Energi Harian (kWh)',
        'Produksi Surya Ruangan (kWh)',
        'Porsi Konsumsi (%)',
        'Estimasi Biaya Harian (Rp)',
        'Proyeksi Biaya 30 Hari (Rp)',
        'Status Audit Ruangan',
        'Daftar Perangkat Terpasang',
      ],
      ...targetRooms.map((r) => [
        r.room,
        r.totalDevices,
        r.activeDeviceCount,
        r.activeWatts,
        r.maxWatts,
        r.dailyKwh.toFixed(1),
        r.solarDailyKwh.toFixed(1),
        `${r.sharePct}%`,
        r.estimatedDailyCostRp,
        r.estimatedMonthlyCostRp,
        r.statusLabel,
        r.deviceNames,
      ]),
      [
        activeFilter === 'ALL' ? 'TOTAL SELURUH RUANGAN' : `TOTAL (${activeFilter})`,
        targetDevices.length,
        targetRooms.reduce((s, r) => s + r.activeDeviceCount, 0),
        totalWatts,
        totalMaxWatts,
        totalKwh.toFixed(1),
        totalSolarKwh.toFixed(1),
        `${totalSharePct}%`,
        totalDailyRp,
        totalMonthlyRp,
        'Ringkasan Audit Ruangan',
        '-',
      ],
      [],
      ['ESTIMASI DISTRIBUSI KONSUMSI HARIAN PER RUANGAN (7 HARI TERAKHIR)'],
      ['Hari', 'Tanggal', ...targetRooms.map((r) => `${r.room} (kWh)`), 'Total Harian (kWh)'],
      ...consumptionData.map((dayItem) => {
        const roomValues = targetRooms.map((r) =>
          Number(((dayItem.totalKwh * r.sharePct) / 100).toFixed(2))
        );
        const rowSum = roomValues.reduce((acc, v) => acc + v, 0);
        return [
          dayItem.day,
          dayItem.isToday ? new Date().toLocaleDateString('id-ID') : dayItem.date,
          ...roomValues.map((v) => v.toFixed(2)),
          rowSum.toFixed(2),
        ];
      }),
      [],
      ['RINCIAN AUDIT PERANGKAT IOT PER RUANGAN'],
      [
        'Ruangan',
        'ID Perangkat',
        'Nama Perangkat',
        'Kategori',
        'Status Operasi',
        'Daya Aktif (Watt)',
        'Daya Maksimal (Watt)',
        'Konsumsi / Panen Harian (kWh)',
        'Estimasi Biaya Harian (Rp)',
        'Dikelola AI',
        'Prioritas',
        'Jadwal Operasi',
        'Alamat MAC',
        'Indikasi Anomali',
      ],
      ...targetDevices.map((d) => [
        d.room,
        d.id,
        d.name,
        d.category,
        d.isOn ? 'Aktif (Online)' : d.status === 'eco_standby' ? 'Siaga Eco' : 'Mati (Offline)',
        d.currentWatts,
        d.maxWatts,
        d.dailyKwh.toFixed(1),
        d.category === 'solar' ? 0 : Math.round(d.dailyKwh * selectedTariff),
        d.isAiManaged ? 'Ya' : 'Tidak',
        d.priority,
        d.schedule,
        d.macAddress,
        d.isSuspicious ? 'ANOMALI TERDETEKSI' : 'Normal',
      ]),
    ];

    const csvContent =
      '\uFEFF' + csvLines.map((row) => row.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    const roomSlug =
      activeFilter === 'ALL'
        ? 'semua-ruangan'
        : activeFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const fileName = `upic-konsumsi-${roomSlug}-${dateStamp}.csv`;
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    soundFx.playSuccessChime();
    setCsvExportBanner(
      `Data konsumsi energi per ruangan (${targetRooms.length} ruangan, ${targetDevices.length} perangkat) berhasil diunduh ke ${fileName}.`
    );
    setTimeout(() => setCsvExportBanner(null), 4500);
  };

  useEffect(() => {
    writeOfflineJson(STORAGE_KEYS.AUTO_CSV_EXPORT, autoCsvConfig);
  }, [autoCsvConfig]);

  useEffect(() => {
    if (!autoCsvConfig.enabled) return;

    const checkAndRunDailyExport = () => {
      const now = new Date();
      const dayOfWeek = now.getDay(); // 0 = Minggu, 6 = Sabtu
      const freq = autoCsvConfig.frequency || 'daily';
      const isDayEligible =
        freq === 'daily' ||
        (freq === 'weekend' && (dayOfWeek === 0 || dayOfWeek === 6)) ||
        (freq === 'saturday' && dayOfWeek === 6) ||
        (freq === 'sunday' && dayOfWeek === 0);

      if (!isDayEligible) return;

      const todayKey = now.toISOString().slice(0, 10);
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      if (
        autoCsvConfig.lastExportDate !== todayKey &&
        currentHHMM >= autoCsvConfig.exportTime
      ) {
        triggerCsvDownload('daily_auto');
      }
    };

    checkAndRunDailyExport();
    const timer = setInterval(checkAndRunDailyExport, 30000);
    return () => clearInterval(timer);
  }, [
    autoCsvConfig.enabled,
    autoCsvConfig.frequency,
    autoCsvConfig.exportTime,
    autoCsvConfig.lastExportDate,
  ]);

  const totalWeekSaved = consumptionData.reduce((acc, cur) => acc + cur.savedRp, 0);
  const totalWeekSolar = consumptionData.reduce((acc, cur) => acc + cur.solarKwh, 0);
  const totalWeekKwh = consumptionData.reduce((acc, cur) => acc + cur.totalKwh, 0);
  const avgDailyKwh = (totalWeekKwh / 7).toFixed(1);
  const highestPeakRecord = consumptionData.reduce((max, cur) => (cur.peakWatts > max.peakWatts ? cur : max), consumptionData[0]);

  const monthlyEst = home.dailySavingsRp * 30;
  const annualEst = home.dailySavingsRp * 365;
  const co2AvoidedKg = (totalWeekSolar * 0.785).toFixed(1); // 0.785 kg CO2 per kWh grid baseline
  const treesEquiv = Math.max(1, Math.round(Number(co2AvoidedKg) / 20));

  // Custom Tooltip for Recharts
  const CustomChartTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-xl shadow-xl border border-slate-700 text-xs min-w-[210px] space-y-1.5 animate-in fade-in-50">
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-1.5">
            <span className="font-bold text-slate-200">
              {data.day} ({data.date})
            </span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                data.peakWatts >= 3500
                  ? 'bg-rose-500/30 text-rose-300 border border-rose-500/40'
                  : 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
              }`}
            >
              {data.status}
            </span>
          </div>

          <div className="space-y-1 text-[11px] pt-0.5">
            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500"></span>
                Luar Beban Puncak (LWBP):
              </span>
              <span className="font-semibold text-slate-100">{data.lwbpKwh} kWh</span>
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span>
                Beban Puncak (WBP 17-22):
              </span>
              <span className="font-semibold text-rose-300">{data.wbpKwh} kWh</span>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-slate-200">
              <span className="font-bold">Total Konsumsi Harian:</span>
              <span className="font-extrabold text-amber-300">{data.totalKwh} kWh</span>
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span>Tarikan Daya Puncak:</span>
              <span
                className={`font-bold ${
                  data.peakWatts >= 3500 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {data.peakWatts.toLocaleString('id-ID')} Watt
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-400 text-[10px] pt-0.5">
              <span>Panen Mandiri Surya:</span>
              <span className="text-emerald-300 font-medium">{data.solarKwh} kWh</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold mb-2">
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              <span>Efisiensi Finansial & Keberkahan Energi Berkelanjutan</span>
            </div>
            <h2 className="text-xl font-black tracking-tight text-white">
              Dasbor Analitik Konsumsi Listrik & Penghematan
            </h2>
            <p className="text-xs text-slate-300 max-w-xl mt-0.5">
              Pemantauan komparatif konsumsi listrik 7 hari terakhir, deteksi tren beban puncak (WBP), serta optimasi biaya operasional harian.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/15 text-right">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">
                Penghematan Hari Ini
              </span>
              <span className="text-2xl font-black text-amber-300">
                Rp {home.dailySavingsRp.toLocaleString('id-ID')}
              </span>
            </div>

            <div className="flex items-center bg-white/10 rounded-xl border border-white/15 p-1 gap-1">
              <select
                value={csvScope}
                onChange={(e) => setCsvScope(e.target.value as '7d' | '30d' | 'all')}
                aria-label="Pilih rentang data ekspor CSV"
                className="bg-transparent text-xs font-bold text-slate-100 px-2.5 py-2 focus:outline-none cursor-pointer"
              >
                <option value="all" className="text-slate-900">Lengkap (7 + 30 Hari)</option>
                <option value="7d" className="text-slate-900">7 Hari Rinci</option>
                <option value="30d" className="text-slate-900">30 Hari Historis</option>
              </select>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-extrabold shadow-md active:scale-95 transition-all cursor-pointer"
                title="Unduh riwayat konsumsi energi dan pengeluaran listrik dalam format CSV"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportRoomAuditCsv('ALL')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all cursor-pointer"
                title="Unduh data audit konsumsi listrik per ruangan dan rincian perangkat ke CSV"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-amber-300" />
                <span>CSV Per Ruangan</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportMonthlyPdfFromBanner}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold shadow-md active:scale-95 transition-all cursor-pointer"
              title="Unduh laporan ringkasan bulanan dalam format PDF ringkas untuk dokumentasi"
            >
              <FileText className="w-4 h-4" />
              <span>Ekspor PDF Bulanan</span>
            </button>

            <button
              type="button"
              onClick={handleExportExecutivePdf}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 border border-emerald-200 text-xs font-extrabold shadow-md active:scale-95 transition-all cursor-pointer"
              title="Unduh laporan ringkasan eksekutif berformat PDF untuk dokumentasi resmi rumah cerdas"
            >
              <FileCheck2 className="w-4 h-4 text-emerald-700" />
              <span>Unduh Ringkasan Eksekutif (PDF)</span>
            </button>
          </div>
        </div>
        {/* Automatic Daily CSV Export Controls */}
        <div className="mt-4 pt-4 border-t border-white/15 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={autoCsvConfig.enabled}
                onClick={() => {
                  const nextEnabled = !autoCsvConfig.enabled;
                  setAutoCsvConfig((prev) => ({ ...prev, enabled: nextEnabled }));
                  soundFx.playSuccessChime();
                }}
                className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${
                  autoCsvConfig.enabled ? 'bg-amber-400' : 'bg-white/25'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-slate-900 transition-transform ${
                    autoCsvConfig.enabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="font-bold text-white">
                Ekspor Otomatis Data Harian (CSV)
              </span>
            </label>

            <div className="flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">
              <Calendar className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-[11px] text-slate-200">Frekuensi:</span>
              <select
                value={autoCsvConfig.frequency || 'weekend'}
                onChange={(e) =>
                  setAutoCsvConfig((prev) => ({
                    ...prev,
                    frequency: e.target.value as AutoCsvExportConfig['frequency'],
                  }))
                }
                aria-label="Frekuensi penjadwalan ekspor CSV"
                className="bg-transparent text-amber-300 font-bold text-[11px] focus:outline-none cursor-pointer"
              >
                <option value="weekend" className="text-slate-900">
                  Setiap Akhir Pekan (Sabtu & Minggu)
                </option>
                <option value="saturday" className="text-slate-900">
                  Akhir Pekan (Setiap Sabtu)
                </option>
                <option value="sunday" className="text-slate-900">
                  Akhir Pekan (Setiap Minggu)
                </option>
                <option value="daily" className="text-slate-900">
                  Setiap Hari (Senin–Minggu)
                </option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">
              <Clock className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-[11px] text-slate-200">Jam:</span>
              <select
                value={autoCsvConfig.exportTime}
                onChange={(e) =>
                  setAutoCsvConfig((prev) => ({ ...prev, exportTime: e.target.value }))
                }
                className="bg-transparent text-amber-300 font-bold text-[11px] focus:outline-none cursor-pointer"
              >
                <option value="07:00" className="text-slate-900">07:00 WIB</option>
                <option value="18:00" className="text-slate-900">18:00 WIB</option>
                <option value="21:00" className="text-slate-900">21:00 WIB</option>
                <option value="23:55" className="text-slate-900">23:55 WIB</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] text-slate-300">
              {autoCsvConfig.lastExportLabel
                ? `Ekspor terakhir: ${autoCsvConfig.lastExportLabel}`
                : autoCsvConfig.enabled
                ? `Aktif • ${
                    (autoCsvConfig.frequency || 'weekend') === 'weekend'
                      ? 'Setiap Akhir Pekan (Sabtu & Minggu)'
                      : autoCsvConfig.frequency === 'saturday'
                      ? 'Setiap Sabtu'
                      : autoCsvConfig.frequency === 'sunday'
                      ? 'Setiap Minggu'
                      : 'Setiap Hari'
                  } pukul ${autoCsvConfig.exportTime} WIB`
                : 'Aktifkan penjadwalan ekspor CSV otomatis'}
            </span>
            <button
              type="button"
              onClick={() => triggerCsvDownload('daily_now')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/20 text-[11px] font-bold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-300" />
              <span>Unduh Data Harian</span>
            </button>
          </div>
        </div>

        {csvExportBanner && (
          <div className="mt-3 pt-3 border-t border-white/15 text-xs font-semibold text-emerald-200 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-300 flex-shrink-0" />
            <span>{csvExportBanner}</span>
          </div>
        )}
      </div>

      {/* KPI Cards: Daily, Monthly, Annual Savings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Hari Ini */}
        <div className="bg-white rounded-2xl p-4.5 border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Biaya Nyata Hari Ini</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              -81% Lebih Murah
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold text-emerald-700">
              Rp {home.dailyCostRp.toLocaleString('id-ID')}
            </span>
            <span className="text-xs text-slate-400 line-through">
              Rp {home.dailyCostWithoutSolarRp.toLocaleString('id-ID')}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Tanpa solar & AI: Rp {home.dailyCostWithoutSolarRp.toLocaleString('id-ID')}
          </p>
        </div>

        {/* Card 2: Proyeksi Bulanan */}
        <div className="bg-white rounded-2xl p-4.5 border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Estimasi Hemat 30 Hari</span>
            <TrendingDown className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-2xl font-extrabold text-slate-800 mt-1 block">
            Rp {monthlyEst.toLocaleString('id-ID')}
          </span>
          <p className="text-[11px] text-emerald-600 mt-2 font-medium flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> Mengurangi 75% tagihan bulanan PLN
          </p>
        </div>

        {/* Card 3: Proyeksi Tahunan */}
        <div className="bg-white rounded-2xl p-4.5 border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Estimasi Hemat 1 Tahun</span>
            <Coins className="w-4 h-4 text-amber-500" />
          </div>
          <span className="text-2xl font-extrabold text-slate-800 mt-1 block">
            Rp {annualEst.toLocaleString('id-ID')}
          </span>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            ROI Sistem Solar PV: ~3.8 Tahun
          </p>
        </div>

        {/* Card 4: Jejak Karbon & Pohon */}
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-4.5 border border-emerald-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-800 mb-1">
            <span className="text-xs font-bold">Dampak Ekologis (Hifz al-Bi'ah)</span>
            <Leaf className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold text-emerald-800">
              {co2AvoidedKg} <span className="text-sm">kg CO₂</span>
            </span>
          </div>
          <p className="text-[11px] text-emerald-700 mt-2 font-medium flex items-center gap-1">
            <TreeDeciduous className="w-3.5 h-3.5 text-emerald-600" />
            Setara menanam {treesEquiv} pohon rindang
          </p>
        </div>
      </div>

      {/* RECHARTS BAR CHART: 7-DAY ELECTRICITY CONSUMPTION & PEAK LOAD ANALYSIS */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-xs space-y-4">
        {/* Header Bar with View Mode Selectors */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                <BarChart3 className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  Perbandingan Konsumsi Listrik Harian & Tren Beban Puncak (7 Hari)
                </h3>
                <p className="text-xs text-slate-500">
                  Visualisasi grafik batang interaktif untuk mengidentifikasi lonjakan beban puncak (Waktu Beban Puncak 17:00 - 22:00 WIB)
                </p>
              </div>
            </div>
          </div>

          {/* Mode Switcher Buttons */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start md:self-center">
            <button
              onClick={() => setChartViewMode('stacked_wbp')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                chartViewMode === 'stacked_wbp'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Komposisi Beban (WBP vs LWBP)
            </button>
            <button
              onClick={() => setChartViewMode('peak_demand')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                chartViewMode === 'peak_demand'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tarikan Daya Puncak (Watt)
            </button>
            <button
              onClick={() => setChartViewMode('total_kwh')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                chartViewMode === 'total_kwh'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Total Konsumsi (kWh)
            </button>
          </div>
        </div>

        {/* Quick Analytical Highlights Pill Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">
                Rata-rata Konsumsi Harian
              </span>
              <span className="text-base font-extrabold text-slate-800">{avgDailyKwh} kWh / hari</span>
            </div>
            <Activity className="w-5 h-5 text-indigo-500" />
          </div>

          <div className="bg-rose-50/70 p-3 rounded-xl border border-rose-200/80 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-rose-800 block font-bold uppercase tracking-wider">
                Lonjakan Puncak Tertinggi
              </span>
              <span className="text-base font-extrabold text-rose-700">
                {highestPeakRecord.day} ({highestPeakRecord.peakWatts.toLocaleString('id-ID')} W)
              </span>
            </div>
            <AlertTriangle className="w-5 h-5 text-rose-500" />
          </div>

          <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200/80 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-emerald-800 block font-bold uppercase tracking-wider">
                Mitigasi Beban AI
              </span>
              <span className="text-base font-extrabold text-emerald-700">Terkendali Mandiri</span>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        {/* Main Recharts Container */}
        <div className="pt-4 pb-2 w-full h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            {chartViewMode === 'stacked_wbp' ? (
              /* Stacked Bar Chart: LWBP (Off-Peak) + WBP (Peak) */
              <BarChart
                data={consumptionData}
                margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  unit=" kWh"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  domain={[0, 26]}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 600 }}
                />
                <Bar
                  dataKey="lwbpKwh"
                  name="Luar Waktu Beban Puncak (LWBP - Siang/Malam)"
                  stackId="a"
                  fill="#6366f1"
                  radius={[0, 0, 4, 4]}
                />
                <Bar
                  dataKey="wbpKwh"
                  name="Waktu Beban Puncak (WBP 17:00-22:00 WIB)"
                  stackId="a"
                  fill="#f43f5e"
                  radius={[6, 6, 0, 0]}
                >
                  {consumptionData.map((entry, index) => (
                    <Cell
                      key={`cell-wbp-${index}`}
                      fill={entry.isPeakDay ? '#e11d48' : '#f43f5e'}
                    />
                  ))}
                </Bar>
                <ReferenceLine
                  y={20}
                  stroke="#f59e0b"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Batas Peringatan 20 kWh',
                    fill: '#d97706',
                    fontSize: 10,
                    fontWeight: 600,
                    position: 'insideTopRight',
                  }}
                />
              </BarChart>
            ) : chartViewMode === 'peak_demand' ? (
              /* Bar Chart: Daily Peak Power Watts with Threshold Reference Lines */
              <BarChart
                data={consumptionData}
                margin={{ top: 20, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  unit=" W"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  domain={[0, 5000]}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 600 }}
                />
                <ReferenceLine
                  y={3500}
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  label={{
                    value: 'Batas Peringatan Puncak: 3.500 W',
                    fill: '#d97706',
                    fontSize: 10,
                    fontWeight: 700,
                    position: 'insideTopLeft',
                  }}
                />
                <ReferenceLine
                  y={4400}
                  stroke="#ef4444"
                  strokeWidth={1.5}
                  strokeDasharray="2 2"
                  label={{
                    value: 'Kapasitas Kritis MCB PLN: 4.400 W',
                    fill: '#dc2626',
                    fontSize: 10,
                    fontWeight: 700,
                    position: 'insideTopLeft',
                  }}
                />
                <Bar
                  dataKey="peakWatts"
                  name="Tarikan Daya Puncak Tertinggi (Watt)"
                  radius={[6, 6, 0, 0]}
                >
                  {consumptionData.map((entry, index) => (
                    <Cell
                      key={`cell-peak-${index}`}
                      fill={
                        entry.peakWatts >= 4000
                          ? '#e11d48'
                          : entry.peakWatts >= 3500
                          ? '#f59e0b'
                          : '#059669'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              /* Bar Chart: Total Daily Consumption (kWh) */
              <BarChart
                data={consumptionData}
                margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  unit=" kWh"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  domain={[0, 26]}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 600 }}
                />
                <Bar
                  dataKey="totalKwh"
                  name="Total Konsumsi Listrik Harian (kWh)"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                >
                  {consumptionData.map((entry, index) => (
                    <Cell
                      key={`cell-total-${index}`}
                      fill={entry.isToday ? '#10b981' : '#059669'}
                    />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Footer Insight & Explanation */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
            <span>
              <strong>Keterangan:</strong> Beban puncak (WBP) bertarif lebih tinggi dan memicu risiko trip sekering jika melampaui 3.500 W secara terus-menerus.
            </span>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Terintegrasi Recharts Visual Engine
          </span>
        </div>
      </div>

      {/* Monthly Summary Report: D3 Bar Chart Comparison & End-of-Month Cost Projection */}
      <MonthlySummaryReportD3
        home={home}
        solar={solar}
        selectedTariff={selectedTariff}
        recent7Days={consumptionData}
      />

      {/* 30-Day Daily Energy Efficiency Trend Line Chart (Lifestyle Long-term Impact) */}
      <MonthlyEfficiencyTrendChart currentDailySavingsRp={home.dailySavingsRp} />

      {/* Weekly Savings Bar Chart & Tariff Calculator */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Riwayat Penghematan Finansial 7 Hari Terakhir (Rupiah)
            </h3>
            <p className="text-xs text-slate-500">
              Total Penghematan Mingguan:{' '}
              <span className="font-bold text-emerald-700">
                Rp {totalWeekSaved.toLocaleString('id-ID')}
              </span>{' '}
              ({totalWeekSolar.toFixed(1)} kWh Panen Surya)
            </p>
          </div>

          {/* Tariff Selector */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-semibold">Skema Tarif PLN:</span>
            <select
              value={selectedTariff}
              onChange={(e) => setSelectedTariff(Number(e.target.value))}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:outline-emerald-600"
            >
              <option value={1444.7}>R-1/TR 1.300 - 2.200 VA (Rp 1.444,70/kWh)</option>
              <option value={1699.53}>R-2/TR 3.500 - 5.500 VA (Rp 1.699,53/kWh)</option>
              <option value={1444.7}>B-1 Bisnis Kecil (Rp 1.444,70/kWh)</option>
            </select>
          </div>
        </div>

        {/* 7-Day Savings Columns */}
        <div className="pt-6 pb-2">
          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44">
            {consumptionData.map((item, idx) => {
              const heightPercent = Math.min(100, Math.round((item.savedRp / 26000) * 100));
              return (
                <div key={idx} className="flex flex-col items-center h-full justify-end group">
                  <span className="text-[10px] font-bold text-emerald-700 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    Rp {Math.round(item.savedRp / 1000)}rb
                  </span>
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 relative ${
                      item.isToday
                        ? 'bg-gradient-to-t from-emerald-600 to-teal-400 shadow-md ring-2 ring-emerald-500/30'
                        : 'bg-emerald-200 hover:bg-emerald-300'
                    }`}
                    style={{ height: `${heightPercent}%` }}
                  >
                    {item.isToday && (
                      <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-white"></span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-slate-700 mt-2">
                    {item.day}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    {item.solarKwh.toFixed(1)} kWh
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Room-by-Room Energy Consumption Audit Card & CSV Export */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div className="flex items-start gap-2.5">
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/80">
              <LayoutGrid className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Audit Detail Konsumsi Energi Per Ruangan
              </h3>
              <p className="text-xs text-slate-500">
                Rincian beban aktif, konsumsi harian (kWh), porsi daya, dan estimasi biaya listrik tiap ruangan untuk audit energi rumah cerdas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <select
              value={selectedAuditRoom}
              onChange={(e) => setSelectedAuditRoom(e.target.value)}
              aria-label="Filter ruangan untuk audit dan ekspor CSV"
              className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-emerald-600 cursor-pointer"
            >
              <option value="ALL">Semua Ruangan ({roomAuditSummary.length})</option>
              {roomAuditSummary.map((r) => (
                <option key={r.room} value={r.room}>
                  {r.room}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleExportRoomAuditCsv()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold shadow-xs active:scale-95 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-amber-300" />
              <span>Ekspor Audit Ruangan (CSV)</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/80">
                <th className="py-2.5 px-3 font-bold">Ruangan</th>
                <th className="py-2.5 px-3 font-bold">Perangkat</th>
                <th className="py-2.5 px-3 font-bold">Daya Aktif</th>
                <th className="py-2.5 px-3 font-bold">Konsumsi Harian</th>
                <th className="py-2.5 px-3 font-bold">Porsi Beban</th>
                <th className="py-2.5 px-3 font-bold">Est. Biaya / Hari</th>
                <th className="py-2.5 px-3 font-bold">Status Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRoomAuditSummary.map((row) => (
                <tr key={row.room} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-800">
                    {row.room}
                    {row.solarDailyKwh > 0 && (
                      <span className="block text-[10px] font-medium text-emerald-700">
                        + Panen Surya {row.solarDailyKwh.toFixed(1)} kWh
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {row.activeDeviceCount}/{row.totalDevices} aktif
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">
                    {row.activeWatts.toLocaleString('id-ID')} W
                  </td>
                  <td className="py-2.5 px-3 font-bold text-indigo-700">
                    {row.dailyKwh.toFixed(1)} kWh
                  </td>
                  <td className="py-2.5 px-3 min-w-[120px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.hasAnomaly ? 'bg-rose-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, row.sharePct)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-600 w-8 text-right">
                        {row.sharePct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">
                    Rp {row.estimatedDailyCostRp.toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        row.hasAnomaly
                          ? 'bg-rose-100 text-rose-700'
                          : row.activeDeviceCount > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {row.statusLabel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Offline Storage Archive & Backup Controls (localStorage) */}
      <div className="bg-slate-50/90 rounded-2xl border border-slate-200/90 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Penyimpanan Data Offline (localStorage)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
              Riwayat konsumsi listrik ({consumptionData.length} hari), status perangkat IoT ({deviceCount} unit), target penghematan, serta cache prakiraan surya tersimpan otomatis di browser agar tetap dapat diakses meski koneksi internet terputus.
            </p>
            {offlineSavedBanner ? (
              <p className="text-[11px] font-bold text-emerald-700 mt-1.5">
                {offlineSavedBanner}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 mt-1">
                Pembaruan lokal terakhir: {loadOfflineMeta()?.lastSavedAt || 'Otomatis real-time'}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-center">
          <button
            onClick={handleSaveSnapshotNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs active:scale-95 transition-transform cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-emerald-200" />
            <span>Simpan Snapshot Offline</span>
          </button>
          {onResetOfflineData && (
            <button
              onClick={onResetOfflineData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data Lokal</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
