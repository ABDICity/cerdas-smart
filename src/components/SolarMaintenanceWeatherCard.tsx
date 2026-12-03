import React, { useState, useEffect } from 'react';
import {
  Sun,
  CloudSun,
  CloudRain,
  Wind,
  Droplets,
  Sparkles,
  Wrench,
  CheckCircle2,
  Calendar,
  Clock,
  ShieldCheck,
  RefreshCw,
  Award,
  Thermometer,
} from 'lucide-react';
import { WeatherForecast3Day, WeatherDayForecast } from '../types';
import { soundFx } from '../utils/soundEffects';
import {
  saveWeather3DayCache,
  loadWeather3DayCache,
} from '../utils/offlineStorage';

interface SolarMaintenanceWeatherCardProps {
  onScheduleMaintenance?: (day: WeatherDayForecast) => void;
}

export const SolarMaintenanceWeatherCard: React.FC<SolarMaintenanceWeatherCardProps> = ({
  onScheduleMaintenance,
}) => {
  const [seasonProfile, setSeasonProfile] = useState<'normal' | 'dry_dusty' | 'rainy_transition'>('normal');
  const [forecast, setForecast] = useState<WeatherForecast3Day | null>(() =>
    loadWeather3DayCache('normal')
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [scheduledDayId, setScheduledDayId] = useState<string | null>(null);

  const loadForecast = async (profile = seasonProfile, manual = false) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/solar/weather-3day', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seasonProfile: profile, currentSoilingLossPct: 3.4 }),
      });
      const json = await res.json();
      if (json?.data) {
        setForecast(json.data);
        saveWeather3DayCache(profile, json.data);
        setScheduledDayId(null);
        if (manual) soundFx.playSuccessChime();
      }
    } catch (err) {
      const cached = loadWeather3DayCache(profile);
      if (cached) {
        setForecast(cached);
      }
      console.warn('Using offline cached 3-day weather forecast:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadForecast(seasonProfile, false);
  }, [seasonProfile]);

  const handleScheduleDay = (day: WeatherDayForecast) => {
    setScheduledDayId(day.id);
    soundFx.playSuccessChime();
    if (onScheduleMaintenance) {
      onScheduleMaintenance(day);
    }
  };

  const renderWeatherIcon = (icon: WeatherDayForecast['weatherIcon'], isBest: boolean) => {
    const baseClass = isBest ? 'w-7 h-7' : 'w-6 h-6';
    switch (icon) {
      case 'sun':
        return <Sun className={`${baseClass} text-amber-500`} />;
      case 'cloud-rain':
        return <CloudRain className={`${baseClass} text-sky-600`} />;
      case 'wind':
        return <Wind className={`${baseClass} text-teal-600`} />;
      default:
        return <CloudSun className={`${baseClass} text-amber-400`} />;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-sm relative overflow-hidden space-y-5">
      {/* Subtle Ambient Glow */}
      <div className="absolute top-0 right-0 -translate-y-10 translate-x-10 w-72 h-72 bg-radial from-emerald-100/50 via-amber-50/30 to-transparent pointer-events-none rounded-full blur-2xl"></div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-3 relative z-10">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-teal-600 via-emerald-600 to-amber-500 text-white shadow-md shadow-emerald-700/15">
            <CloudSun className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Prakiraan Cuaca 3 Hari & Penjadwal Perawatan Panel Surya
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Sorotan Hari Terbaik Otomatis
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Menganalisis peluang hujan, kecepatan angin, dan indeks debu 3 hari ke depan untuk menentukan waktu pembersihan panel surya paling optimal.
            </p>
          </div>
        </div>

        {/* Season / Weather Scenario Switcher */}
        <div className="flex items-center gap-2 self-start md:self-center flex-wrap">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
            {[
              { id: 'normal', label: 'Tropis Normal' },
              { id: 'dry_dusty', label: 'Kemarau Berdebu' },
              { id: 'rainy_transition', label: 'Peralihan Hujan' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setSeasonProfile(item.id as any)}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  seasonProfile === item.id
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadForecast(seasonProfile, true)}
            disabled={isLoading}
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors disabled:opacity-50"
            title="Perbarui prakiraan cuaca 3 hari"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 3-Day Forecast Cards Grid */}
      {forecast && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
          {forecast.days.map((day) => {
            const isBest = day.isBestForMaintenance;
            const isScheduled = scheduledDayId === day.id;

            return (
              <div
                key={day.id}
                className={`rounded-2xl p-4.5 border transition-all flex flex-col justify-between relative ${
                  isBest
                    ? 'bg-gradient-to-br from-emerald-50 via-teal-50/70 to-amber-50/40 border-emerald-400 ring-2 ring-emerald-500/20 shadow-md'
                    : 'bg-slate-50/70 border-slate-200/90 hover:bg-white'
                }`}
              >
                {/* Automatic Best Day Highlight Ribbon */}
                {isBest && (
                  <div className="mb-3 -mt-1 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                      <Award className="w-3 h-3 text-amber-300" />
                      Hari Terbaik Perawatan Panel
                    </span>
                    <span className="text-[11px] font-black text-emerald-800 bg-emerald-200/70 px-2 py-0.5 rounded-md">
                      Skor {day.maintenanceScore}/100
                    </span>
                  </div>
                )}

                {!isBest && (
                  <div className="mb-3 -mt-1 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-600">
                      {day.rainProbability >= 50 ? 'Kurang Kondusif (Hujan)' : 'Opsi Sekunder'}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      Skor {day.maintenanceScore}/100
                    </span>
                  </div>
                )}

                {/* Day Top Info */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {day.dayName}{' '}
                      <span className="text-xs font-semibold text-slate-500">• {day.dateLabel}</span>
                    </h3>
                    <p className={`text-xs font-bold mt-0.5 ${isBest ? 'text-emerald-800' : 'text-slate-700'}`}>
                      {day.condition}
                    </p>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border ${
                      isBest
                        ? 'bg-white border-emerald-200 shadow-xs'
                        : 'bg-white border-slate-200/80'
                    }`}
                  >
                    {renderWeatherIcon(day.weatherIcon, isBest)}
                  </div>
                </div>

                {/* Weather Telemetry Grid */}
                <div className="grid grid-cols-2 gap-2 my-3.5 text-[11px]">
                  <div className="bg-white/90 p-2 rounded-lg border border-slate-200/70 flex items-center gap-1.5">
                    <Thermometer className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block">Suhu</span>
                      <span className="font-bold text-slate-800">
                        {day.tempMin}°–{day.tempMax}°C
                      </span>
                    </div>
                  </div>

                  <div className="bg-white/90 p-2 rounded-lg border border-slate-200/70 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block">Peluang Hujan</span>
                      <span className="font-bold text-slate-800">{day.rainProbability}%</span>
                    </div>
                  </div>

                  <div className="bg-white/90 p-2 rounded-lg border border-slate-200/70 flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block">Angin & Debu</span>
                      <span className="font-bold text-slate-800">
                        {day.windSpeedKmh} km/j ({day.dustIndex})
                      </span>
                    </div>
                  </div>

                  <div className="bg-white/90 p-2 rounded-lg border border-slate-200/70 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block">Potensi Surya</span>
                      <span className="font-bold text-emerald-700">
                        {day.expectedSolarYieldKwh} kWh
                      </span>
                    </div>
                  </div>
                </div>

                {/* Maintenance Guidance & Window */}
                <div className="space-y-2 pt-2 border-t border-slate-200/70">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                    <Clock className={`w-3.5 h-3.5 ${isBest ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span>Jam Saran: {day.recommendedWindow}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {day.maintenanceNote}
                  </p>
                </div>

                {/* Action Button */}
                <div className="mt-3.5 pt-2">
                  {isBest ? (
                    <button
                      onClick={() => handleScheduleDay(day)}
                      className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-xs ${
                        isScheduled
                          ? 'bg-emerald-800 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {isScheduled ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                          <span>Jadwal Pembersihan Dipasang</span>
                        </>
                      ) : (
                        <>
                          <Wrench className="w-3.5 h-3.5 text-amber-300" />
                          <span>Jadwalkan Pembersihan Debu (+{forecast.estimatedEfficiencyGainPct}%)</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleScheduleDay(day)}
                      className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-[11px] font-semibold border transition-colors ${
                        isScheduled
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      <Calendar className="w-3 h-3" />
                      <span>{isScheduled ? 'Dipilih Manual' : 'Pilih Hari Ini'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Automatic Recommendation Footer */}
      {forecast && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50/70 to-slate-50 p-3.5 rounded-xl border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700 relative z-10">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 mt-0.5 flex-shrink-0" />
            <p className="leading-relaxed">
              <strong>Rekomendasi Otomatis UPIC:</strong> {forecast.bestDaySummary} Pembersihan pagi hari saat suhu kaca dingin mencegah <em>thermal shock</em> dan memulihkan efisiensi daya hingga{' '}
              <strong className="text-emerald-800">+{forecast.estimatedEfficiencyGainPct}%</strong>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
