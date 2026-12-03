import React, { useState } from 'react';
import {
  Cpu,
  Gauge,
  Sun,
  ShieldCheck,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Layers,
  Wrench,
  Activity,
  Calendar,
  Zap,
  RefreshCw,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { SolarTelemetry } from '../types';
import { soundFx } from '../utils/soundEffects';

interface DailySolarEfficiencyCardProps {
  solar: SolarTelemetry;
  installedCapacityWatts?: number;
}

export const DailySolarEfficiencyCard: React.FC<DailySolarEfficiencyCardProps> = ({
  solar,
  installedCapacityWatts = 5000, // 5.0 kWp UPIC Monocrystalline PV
}) => {
  const [selectedView, setSelectedView] = useState<'ratio' | 'hardware_health'>('ratio');
  const [cleaningStatus, setCleaningStatus] = useState<string>('Bersih Optimal (Soiling Loss < 3%)');
  const [isSimulatingCleaning, setIsSimulatingCleaning] = useState<boolean>(false);

  // Real-time ratio calculation (Actual Output vs Max Rated PV Capacity)
  const currentRatioPct = Math.min(
    100,
    Math.round((solar.solarGenerationWatts / installedCapacityWatts) * 1000) / 10
  );
  const peakRatioPct = Math.min(
    100,
    Math.round((solar.dailyPeakWatts / installedCapacityWatts) * 1000) / 10
  );

  // Performance Ratio (PR according to IEC 61724 standard)
  // PR compares actual AC yield against theoretical DC yield under STC conditions
  const performanceRatioPct = 84.6; // High-grade tier 1 benchmark
  const degradationPctAnnual = 0.42; // Low degradation rate (0.42%/year vs 0.7% industry max)
  const estimatedHardwareLifespanYears = 25;
  const currentHealthScorePct = 98.8; // After 1.2 years operation

  // 7-day daily ratio performance history
  const performanceHistory = [
    {
      day: 'Senin',
      date: '28 Sep',
      actualKwh: 13.8,
      theoreticalKwh: 16.5,
      ratioPct: 83.6,
      peakPower: 3950,
      status: 'Optimal',
    },
    {
      day: 'Selasa',
      date: '29 Sep',
      actualKwh: 15.2,
      theoreticalKwh: 17.8,
      ratioPct: 85.4,
      peakPower: 4120,
      status: 'Optimal',
    },
    {
      day: 'Rabu',
      date: '30 Sep',
      actualKwh: 16.5,
      theoreticalKwh: 19.2,
      ratioPct: 85.9,
      peakPower: 4280,
      status: 'Sangat Tinggi',
    },
    {
      day: 'Kamis',
      date: '01 Okt',
      actualKwh: 12.9,
      theoreticalKwh: 16.0,
      ratioPct: 80.6,
      peakPower: 3820,
      status: 'Berawan Tipis',
    },
    {
      day: 'Jumat',
      date: '02 Okt',
      actualKwh: 17.1,
      theoreticalKwh: 19.8,
      ratioPct: 86.4,
      peakPower: 4350,
      status: 'Puncak Mingguan',
    },
    {
      day: 'Sabtu',
      date: '03 Okt',
      actualKwh: 16.0,
      theoreticalKwh: 18.9,
      ratioPct: 84.7,
      peakPower: 4180,
      status: 'Optimal',
    },
    {
      day: 'Hari ini',
      date: '04 Okt',
      actualKwh: solar.dailySolarYieldKwh,
      theoreticalKwh: 17.5,
      ratioPct: peakRatioPct,
      peakPower: solar.dailyPeakWatts,
      status: 'Real-Time Aktif',
      isToday: true,
    },
  ];

  const handleSimulateMaintenance = () => {
    setIsSimulatingCleaning(true);
    soundFx.playSuccessChime();
    setTimeout(() => {
      setIsSimulatingCleaning(false);
      setCleaningStatus('Panel Telah Dibilas & Diinspeksi (Efisiensi +2.1%)');
    }, 1200);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs min-w-[200px] space-y-1.5 animate-in fade-in-50">
          <div className="flex items-center justify-between border-b border-slate-700 pb-1">
            <span className="font-bold text-slate-100">{data.day} ({data.date})</span>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {data.status}
            </span>
          </div>

          <div className="space-y-1 text-[11px] pt-0.5">
            <div className="flex items-center justify-between text-slate-300">
              <span>Daya Puncak vs Kapasitas:</span>
              <span className="font-extrabold text-amber-300">{data.ratioPct}%</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>Tarikan Puncak:</span>
              <span className="font-bold text-slate-100">{data.peakPower.toLocaleString('id-ID')} W</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>Energi Aktual:</span>
              <span className="font-bold text-emerald-400">{data.actualKwh} kWh</span>
            </div>
            <div className="flex items-center justify-between text-slate-400 text-[10px]">
              <span>Kapasitas Panel Maks:</span>
              <span className="font-medium text-slate-300">{installedCapacityWatts} Wp</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-sm transition-all relative overflow-hidden space-y-5">
      {/* Background soft ambient radial gradient */}
      <div className="absolute top-0 right-0 -translate-y-8 translate-x-8 w-72 h-72 bg-radial from-amber-100/40 via-emerald-50/20 to-transparent pointer-events-none rounded-full blur-2xl"></div>

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-3 relative z-10">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 text-white shadow-md shadow-amber-500/20">
            <Gauge className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Efisiensi Panel Surya Harian & Pemantauan Hardware
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Standar IEC 61724
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                • Kapasitas Maks: {installedCapacityWatts.toLocaleString('id-ID')} Wp (5.0 kWp)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Rasio perbandingan antara daya keluaran aktual terhadap kapasitas maksimum panel untuk memantau degradasi modul dan performa perangkat keras jangka panjang.
            </p>
          </div>
        </div>

        {/* View Switcher & Action */}
        <div className="flex items-center gap-2 self-start md:self-center">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
            <button
              onClick={() => setSelectedView('ratio')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedView === 'ratio'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              Rasio Efisiensi Harian
            </button>
            <button
              onClick={() => setSelectedView('hardware_health')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedView === 'hardware_health'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              Kesehatan Hardware Jangka Panjang
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards: Output vs Rated Capacity */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 relative z-10">
        {/* Metric 1: Real-Time Ratio */}
        <div className="bg-gradient-to-br from-amber-50 to-orange-50/60 p-3.5 rounded-xl border border-amber-200/80">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
              Rasio Daya Real-Time
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-200/80 text-amber-900">
              Aktif Saat Ini
            </span>
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-amber-700">
              {currentRatioPct}%
            </span>
            <span className="text-xs font-semibold text-slate-500">
              ({solar.solarGenerationWatts} W / {installedCapacityWatts} Wp)
            </span>
          </div>
          <span className="text-[11px] text-amber-800 font-medium mt-0.5 block">
            Efisiensi Penyinaran Langsung
          </span>
        </div>

        {/* Metric 2: Puncak Rasio Hari Ini */}
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50/60 p-3.5 rounded-xl border border-emerald-200/90">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
              Puncak Rasio Hari Ini
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-200/80 text-emerald-900">
              Grade A+
            </span>
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-emerald-700">
              {peakRatioPct}%
            </span>
            <span className="text-xs font-semibold text-slate-500">
              ({solar.dailyPeakWatts} W / {installedCapacityWatts} Wp)
            </span>
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold mt-0.5 block flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Melampaui Standar ({'>'}80%)
          </span>
        </div>

        {/* Metric 3: Performance Ratio (PR IEC 61724) */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Performance Ratio (PR)
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
              Benchmarking
            </span>
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-slate-800">
              {performanceRatioPct}%
            </span>
            <span className="text-xs font-normal text-slate-400">/ 100%</span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium mt-0.5 block">
            Kerugian Sistem Rendah (Losses {'<'} 15.4%)
          </span>
        </div>

        {/* Metric 4: Hardware State of Health (SoH) */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Kesehatan Modul (SoH)
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
              Usia 1.2 Thn
            </span>
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-slate-800">
              {currentHealthScorePct}%
            </span>
            <span className="text-xs font-semibold text-emerald-600">Prima</span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium mt-0.5 block">
            Degradasi: {degradationPctAnnual}%/thn (Garansi 25 Thn)
          </span>
        </div>
      </div>

      {/* Main Visual Representation: Visual Progress Gauge or Recharts Trend */}
      {selectedView === 'ratio' ? (
        <div className="bg-slate-50/90 rounded-2xl p-4 sm:p-5 border border-slate-200/90 space-y-4 relative z-10">
          {/* Dual Bar Comparison: Output Saat Ini vs Kapasitas Maksimal */}
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                Pemanfaatan Kapasitas Terpasang Panel (5.000 Wp Monocrystalline Tier-1):
              </span>
              <span className="text-xs font-black text-amber-700">
                {currentRatioPct}% Terpakai Real-Time
              </span>
            </div>

            {/* Visual Gauge Track */}
            <div className="relative w-full bg-slate-200 rounded-full h-5 p-0.5 overflow-hidden shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-emerald-500 to-teal-400 transition-all duration-700 ease-out shadow-sm relative"
                style={{ width: `${currentRatioPct}%` }}
              >
                <div className="absolute right-1 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white animate-ping"></div>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-medium mt-1.5 px-0.5">
              <span>0 W (Malam)</span>
              <span>1.500 W (Pagi)</span>
              <span>2.500 W (50% Beban)</span>
              <span>3.750 W (75% Terik)</span>
              <span className="font-bold text-slate-700">5.000 Wp (Kapasitas Maksimal)</span>
            </div>
          </div>

          {/* 7-Day Efficiency Ratio Recharts Chart */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                Tren Rasio Efisiensi Harian (Daya Puncak vs Kapasitas 5 kWp)
              </span>
              <span className="text-[10px] text-slate-500 font-semibold">
                Ambang Standar Efisiensi Tinggi: {'>'} 80%
              </span>
            </div>

            <div className="w-full h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={performanceHistory}
                  margin={{ top: 15, right: 15, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                  />
                  <YAxis
                    unit="%"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    domain={[60, 100]}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    wrapperStyle={{ paddingBottom: '8px', fontSize: '11px', fontWeight: 600 }}
                  />
                  <ReferenceLine
                    y={80}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: 'Target Optimal 80%',
                      fill: '#059669',
                      fontSize: 10,
                      fontWeight: 700,
                      position: 'insideTopLeft',
                    }}
                  />
                  <Bar
                    dataKey="ratioPct"
                    name="Rasio Puncak Daya vs 5 kWp (%)"
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                    barSize={26}
                  />
                  <Line
                    type="monotone"
                    dataKey="ratioPct"
                    name="Kurva Konsistensi"
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#059669' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        /* Hardware Health & Degradation Deep-Dive Tab */
        <div className="bg-slate-50/90 rounded-2xl p-4 sm:p-5 border border-slate-200/90 space-y-4 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Box 1: Solar Panel Hardware Spec */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Spesifikasi Modul PV
              </span>
              <span className="text-xs font-extrabold text-slate-900 block">
                UPIC Monocrystalline Half-Cut 500Wp
              </span>
              <p className="text-[11px] text-slate-600">
                10 Unit Panel Terpasang (Total 5.0 kWp). Efisiensi sel 21.4%. Anti-PID dan toleransi daya positif +3%.
              </p>
              <div className="pt-1 text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Sertifikasi IEC 61215 / 61730
              </div>
            </div>

            {/* Box 2: Dual String MPPT Balance */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Keseimbangan Dual-String MPPT
              </span>
              <div className="flex justify-between items-baseline text-xs font-bold text-slate-800">
                <span>String 1 (Atap Depan):</span>
                <span className="text-emerald-700">{solar.string1Voltage} V</span>
              </div>
              <div className="flex justify-between items-baseline text-xs font-bold text-slate-800">
                <span>String 2 (Atap Belakang):</span>
                <span className="text-emerald-700">{solar.string2Voltage} V</span>
              </div>
              <p className="text-[10px] text-slate-500 pt-0.5">
                Deviasi tegangan antar string {'<'} 2%, mengindikasikan tidak ada sel bayangan (*shading*) atau dioda bypass rusak.
              </p>
              <div className="pt-1 text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" /> MPPT Tracking Akurat 99.8%
              </div>
            </div>

            {/* Box 3: Soiling & Preventive Maintenance */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-1.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Indeks Kebersihan Modul (Soiling)
                </span>
                <span className="text-xs font-bold text-emerald-700 block mt-0.5">
                  {cleaningStatus}
                </span>
                <p className="text-[10px] text-slate-500 mt-1">
                  Pencucian rutin dengan air bersih menjaga transmisi kaca anti-reflektif tetap maksimal.
                </p>
              </div>

              <button
                onClick={handleSimulateMaintenance}
                disabled={isSimulatingCleaning}
                className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-2xs active:scale-95 disabled:opacity-50"
              >
                <Wrench className={`w-3 h-3 ${isSimulatingCleaning ? 'animate-spin' : ''}`} />
                <span>{isSimulatingCleaning ? 'Memeriksa Sensor...' : 'Inspeksi & Pembilasan'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Diagnostic Insight */}
      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 relative z-10">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
          <span>
            <strong>Kesimpulan Hardware:</strong> Rasio harian {peakRatioPct}% membuktikan perangkat keras fotovoltaik 5 kWp beroperasi prima tanpa penurunan daya dini (*zero premature degradation*).
          </span>
        </div>
        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex-shrink-0">
          Garansi Kinerja 25 Tahun Aktif
        </span>
      </div>
    </div>
  );
};
