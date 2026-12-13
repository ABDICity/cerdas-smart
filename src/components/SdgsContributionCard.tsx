import React, { useState } from 'react';
import {
  Globe,
  Sun,
  Building2,
  Leaf,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  TreeDeciduous,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { SolarTelemetry, HomeTelemetry, BatteryTelemetry, SmartDevice } from '../types';
import { soundFx } from '../utils/soundEffects';

interface SdgsContributionCardProps {
  solar: SolarTelemetry;
  home: HomeTelemetry;
  battery: BatteryTelemetry;
  devices: SmartDevice[];
  onNavigateTab?: (tabId: string) => void;
}

type SdgId = 'sdg7' | 'sdg11' | 'sdg13';

export const SdgsContributionCard: React.FC<SdgsContributionCardProps> = ({
  solar,
  home,
  battery,
  devices,
  onNavigateTab,
}) => {
  const [selectedSdg, setSelectedSdg] = useState<SdgId>('sdg7');

  const solarSelfSufficiencyPct = Math.min(
    100,
    Math.round(
      (solar.solarGenerationWatts / Math.max(1, home.homeConsumptionWatts)) * 100
    )
  );
  const aiManagedCount = devices.filter((d) => d.isAiManaged).length;
  const dailyCo2AvoidedKg = (solar.dailySolarYieldKwh * 0.785).toFixed(1);
  const monthlyCo2AvoidedKg = Math.round(solar.dailySolarYieldKwh * 30 * 0.785);
  const monthlyTreesEquiv = Math.max(1, Math.round(monthlyCo2AvoidedKg / 20));

  const sdgItems = [
    {
      id: 'sdg7' as SdgId,
      number: 'SDG 7',
      title: 'Energi Bersih & Terjangkau',
      subtitle: 'Affordable & Clean Energy',
      icon: Sun,
      accentBadge: 'bg-amber-500 text-white',
      borderActive: 'border-amber-400 bg-gradient-to-br from-amber-50 to-white ring-2 ring-amber-400/25',
      iconColor: 'text-amber-600',
      liveMetricLabel: 'Swasembada Surya Saat Ini',
      liveMetricValue: `${solarSelfSufficiencyPct}% (${solar.dailySolarYieldKwh} kWh)`,
      description:
        'UPIC mempercepat transisi rumah tangga menuju energi terbarukan melalui pemantauan panel surya real-time, prediksi produksi matahari 24 jam, manajemen baterai ESS, serta penjadwalan perawatan panel agar efisiensi pembangkitan selalu maksimal.',
      contributions: [
        'Memaksimalkan panen energi surya bersih hingga 18,5+ kWh/hari',
        'Menggeser beban peralatan berat ke jam puncak radiasi matahari',
        'Menjaga efisiensi hardware panel & inverter jangka panjang (>95%)',
      ],
      islamicReflection:
        'Mensyukuri nikmat cahaya matahari (QS. Yunus: 5) sebagai sumber energi bersih nir-polusi yang terjangkau bagi keluarga.',
      targetTab: 'solar',
      ctaLabel: 'Lihat Panel Surya & ESS',
    },
    {
      id: 'sdg11' as SdgId,
      number: 'SDG 11',
      title: 'Kota & Permukiman Berkelanjutan',
      subtitle: 'Sustainable Cities & Communities',
      icon: Building2,
      accentBadge: 'bg-orange-600 text-white',
      borderActive: 'border-orange-400 bg-gradient-to-br from-orange-50 to-white ring-2 ring-orange-400/25',
      iconColor: 'text-orange-600',
      liveMetricLabel: 'Perangkat Terkelola Cerdas',
      liveMetricValue: `${aiManagedCount}/${devices.length} IoT • Cadangan ${battery.backupReserveHours}j`,
      description:
        'Mewujudkan hunian cerdas yang tangguh dan hemat daya lewat pemetaan konsumsi energi 3D tiap ruangan, otomatisasi Mode Liburan satu klik, proteksi beban puncak listrik PLN, dan penyimpanan data offline agar sistem tetap andal tanpa internet.',
      contributions: [
        'Deteksi dini pemakaian listrik tidak wajar per ruangan pada Peta 3D',
        'Ketahanan daya cadangan ESS 30% & akses riwayat konsumsi offline',
        'Komunikasi sensor rumah tangga terenkripsi aman AES-256-GCM',
      ],
      islamicReflection:
        'Menghindari pemborosan sumber daya di dalam rumah (QS. Al-Isra: 26-27) demi hunian yang tertib, aman, dan berkelanjutan.',
      targetTab: 'ai-efficiency',
      ctaLabel: 'Kelola Otomatisasi AI',
    },
    {
      id: 'sdg13' as SdgId,
      number: 'SDG 13',
      title: 'Penanganan Perubahan Iklim',
      subtitle: 'Climate Action',
      icon: Leaf,
      accentBadge: 'bg-emerald-700 text-white',
      borderActive: 'border-emerald-400 bg-gradient-to-br from-emerald-50 to-white ring-2 ring-emerald-500/25',
      iconColor: 'text-emerald-700',
      liveMetricLabel: 'Emisi Karbon Dicegah',
      liveMetricValue: `${dailyCo2AvoidedKg} kg CO₂/hr (~${monthlyTreesEquiv} pohon/bln)`,
      description:
        'Setiap kWh listrik surya dan penghematan beban puncak (WBP) secara langsung menurunkan konsumsi pembangkit listrik berbahan bakar fosil, lengkap dengan pelacakan jejak karbon harian, tren gaya hidup 30 hari, serta laporan ekologis berkala.',
      contributions: [
        `Menghindari ~${monthlyCo2AvoidedKg} kg emisi CO₂ setiap bulan dari grid fosil`,
        'Analisis jam beban puncak & tips Islami harian untuk aksi anti-israf',
        'Evaluasi dampak jangka panjang perubahan gaya hidup hemat energi',
      ],
      islamicReflection:
        'Menunaikan amanah Khalifah fil-Ardh dan prinsip Hifz al-Bi’ah (QS. Ar-Rum: 41) untuk mencegah kerusakan iklim di bumi.',
      targetTab: 'analytics',
      ctaLabel: 'Lihat Analitik Dampak Iklim',
    },
  ];

  const activeItem = sdgItems.find((item) => item.id === selectedSdg) || sdgItems[0];
  const ActiveIcon = activeItem.icon;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-sm space-y-5 relative overflow-hidden">
      {/* Subtle Decorative Background */}
      <div className="absolute -right-12 -top-12 w-56 h-56 bg-radial from-emerald-100/50 via-amber-50/30 to-transparent rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-3 relative z-10">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-700 via-teal-700 to-sky-700 text-white shadow-md shadow-emerald-800/15">
            <Globe className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Peranan SDGs dalam UPIC Rumah Cerdas Energi
              </h2>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Selaras SDGs & Hifz al-Bi'ah
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik kartu SDG di bawah ini untuk melihat kontribusi nyata platform terhadap transisi energi bersih, hunian berkelanjutan, dan aksi mitigasi perubahan iklim.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80 self-start md:self-center">
          <TreeDeciduous className="w-4 h-4 text-emerald-600" />
          <span className="text-slate-700">
            Dampak Bulan Ini:{' '}
            <span className="text-emerald-700 font-extrabold">
              ~{monthlyCo2AvoidedKg} kg CO₂ Dicegah
            </span>
          </span>
        </div>
      </div>

      {/* Interactive 3-Pillar SDG Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 relative z-10">
        {sdgItems.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedSdg === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedSdg(item.id);
                soundFx.playSuccessChime();
              }}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                isSelected
                  ? item.borderActive + ' shadow-sm'
                  : 'bg-slate-50/70 border-slate-200/90 hover:bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${item.accentBadge}`}
                >
                  {item.number}
                </span>
                <Icon className={`w-5 h-5 ${item.iconColor}`} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <span className="text-[11px] font-medium text-slate-500 block">
                  {item.subtitle}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-medium">{item.liveMetricLabel}:</span>
                <span className="font-extrabold text-slate-800">{item.liveMetricValue}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected SDG Interactive Detail Panel */}
      <div className="bg-slate-50/80 rounded-2xl border border-slate-200/90 p-5 relative z-10 transition-all">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Left: Explanation & Contributions */}
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${activeItem.accentBadge}`}
              >
                {activeItem.number}
              </span>
              <h4 className="text-base font-extrabold text-slate-900">
                {activeItem.title}
              </h4>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              {activeItem.description}
            </p>

            <div className="space-y-1.5 pt-1">
              {activeItem.contributions.map((point, index) => (
                <div
                  key={index}
                  className="flex items-start gap-2 text-xs text-slate-700"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Islamic Stewardship Alignment + Direct Navigation */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-emerald-200/80 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider">
                Sinergi Nilai Islami & SDGs
              </span>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed italic bg-emerald-50/70 p-3 rounded-lg border border-emerald-100">
              "{activeItem.islamicReflection}"
            </p>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span className="flex items-center gap-1 font-semibold">
                <ActiveIcon className={`w-3.5 h-3.5 ${activeItem.iconColor}`} />
                {activeItem.liveMetricLabel}
              </span>
              <span className="font-extrabold text-slate-900 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-500" />
                {activeItem.liveMetricValue}
              </span>
            </div>

            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab(activeItem.targetTab)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs active:scale-95 transition-transform cursor-pointer"
              >
                <span>{activeItem.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
