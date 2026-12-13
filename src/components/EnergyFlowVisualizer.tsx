import React from 'react';
import {
  Sun,
  BatteryCharging,
  Home,
  Shield,
  Activity,
  Sliders,
  Zap,
} from 'lucide-react';
import {
  SolarTelemetry,
  BatteryTelemetry,
  GridTelemetry,
  HomeTelemetry,
} from '../types';

interface EnergyFlowVisualizerProps {
  solar: SolarTelemetry;
  battery: BatteryTelemetry;
  grid: GridTelemetry;
  home: HomeTelemetry;
  onSetScenario: (scenario: 'peak_solar' | 'cloudy' | 'evening_peak' | 'overload' | 'night_eco') => void;
  activeScenario: string;
}

export const EnergyFlowVisualizer: React.FC<EnergyFlowVisualizerProps> = ({
  solar,
  battery,
  grid,
  home,
  onSetScenario,
  activeScenario,
}) => {
  const isSolarGenerating = solar.solarGenerationWatts > 50;
  const isBatteryCharging = battery.batteryPowerWatts > 0;
  const isBatteryDischarging = battery.batteryPowerWatts < 0;
  const isGridExporting = grid.gridPowerWatts < 0;
  const isGridImporting = grid.gridPowerWatts > 0;
  const isOverload = home.homeConsumptionWatts > home.peakPowerLimitWatts;

  // Smooth duration (seconds) proportional to wattage: higher power = brisker smooth flow
  const getFlowDuration = (watts: number, minSec = 1.6, maxSec = 3.4): string => {
    const absW = Math.min(4500, Math.max(200, Math.abs(watts)));
    const ratio = (absW - 200) / 4300;
    return `${(maxSec - ratio * (maxSec - minSec)).toFixed(2)}s`;
  };

  const solarDur = getFlowDuration(solar.solarGenerationWatts, 1.5, 3.0);
  const batteryDur = getFlowDuration(battery.batteryPowerWatts, 1.7, 3.2);
  const homeDur = getFlowDuration(home.homeConsumptionWatts, 1.5, 3.0);
  const gridDur = getFlowDuration(grid.gridPowerWatts, 1.8, 3.4);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 lg:p-6 transition-all">
      {/* Title & Live Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Aliran Daya Energi Real-Time (Interactive Power Flow)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Integrasi dinamis antara panel surya, inverter hybrid, baterai ESS, beban rumah tangga, dan jaringan PLN
          </p>
        </div>

        {/* Live Scenario Simulator Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-400 mr-1 flex items-center gap-1">
            <Sliders className="w-3 h-3" /> Simulasi:
          </span>
          <button
            onClick={() => onSetScenario('peak_solar')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
              activeScenario === 'peak_solar'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Siang Cerah (Surplus)
          </button>
          <button
            onClick={() => onSetScenario('evening_peak')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
              activeScenario === 'evening_peak'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Sore WBP (ESS Baterai)
          </button>
          <button
            onClick={() => onSetScenario('overload')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
              activeScenario === 'overload'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Uji Beban Lebih (Overload)
          </button>
          <button
            onClick={() => onSetScenario('night_eco')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
              activeScenario === 'night_eco'
                ? 'bg-slate-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Malam Mode Hemat
          </button>
        </div>
      </div>

      {/* Main Flow Diagram Matrix */}
      <div className="relative py-6 my-2">
        {/* Background Decorative Grid */}
        <div className="absolute inset-0 bg-radial from-emerald-50/40 via-transparent to-transparent pointer-events-none rounded-xl"></div>

        {/* Desktop Smooth Glowing Particle Power Flow SVG Layer */}
        <svg
          viewBox="0 0 1000 440"
          preserveAspectRatio="none"
          className="hidden md:block absolute inset-0 w-full h-full pointer-events-none z-0"
          aria-hidden="true"
        >
          <defs>
            <filter id="particleGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <linearGradient id="solarTrackGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.4" />
            </linearGradient>

            <linearGradient id="batteryTrackGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.75" />
            </linearGradient>

            <linearGradient id="homeTrackGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
              <stop offset="100%" stopColor={isOverload ? '#f43f5e' : '#0d9488'} stopOpacity="0.65" />
            </linearGradient>

            <linearGradient id="gridTrackGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#64748b" stopOpacity="0.5" />
            </linearGradient>

            {/* Path definitions */}
            <path id="path-solar-to-inv" d="M 275 162 C 325 162, 330 162, 375 162" />
            <path id="path-inv-to-bat" d="M 500 245 L 500 345" />
            <path id="path-bat-to-inv" d="M 500 345 L 500 245" />
            <path id="path-inv-to-home" d="M 625 148 C 680 148, 690 95, 745 95" />
            <path id="path-inv-to-grid" d="M 625 178 C 680 178, 690 248, 745 248" />
            <path id="path-grid-to-inv" d="M 745 248 C 690 248, 680 178, 625 178" />
          </defs>

          {/* 1. Solar Rooftop -> Inverter */}
          <use
            href="#path-solar-to-inv"
            fill="none"
            stroke="url(#solarTrackGrad)"
            strokeWidth={isSolarGenerating ? 4 : 2}
            strokeLinecap="round"
            opacity={isSolarGenerating ? 0.9 : 0.35}
          />
          {isSolarGenerating && (
            <>
              <use
                href="#path-solar-to-inv"
                fill="none"
                stroke="#fde68a"
                strokeWidth="2"
                strokeLinecap="round"
                className="animate-energy-flow"
              />
              {[0, 0.33, 0.66].map((offsetRatio, idx) => (
                <g key={`solar-p-${idx}`} filter="url(#particleGlow)">
                  <circle r="6.5" fill="#f59e0b" opacity="0.45">
                    <animateMotion
                      dur={solarDur}
                      repeatCount="indefinite"
                      begin={`${-(parseFloat(solarDur) * offsetRatio)}s`}
                    >
                      <mpath href="#path-solar-to-inv" />
                    </animateMotion>
                  </circle>
                  <circle r="3.4" fill="#fef08a">
                    <animateMotion
                      dur={solarDur}
                      repeatCount="indefinite"
                      begin={`${-(parseFloat(solarDur) * offsetRatio)}s`}
                    >
                      <mpath href="#path-solar-to-inv" />
                    </animateMotion>
                  </circle>
                  <circle r="1.6" fill="#ffffff">
                    <animateMotion
                      dur={solarDur}
                      repeatCount="indefinite"
                      begin={`${-(parseFloat(solarDur) * offsetRatio)}s`}
                    >
                      <mpath href="#path-solar-to-inv" />
                    </animateMotion>
                  </circle>
                </g>
              ))}
            </>
          )}

          {/* 2. Inverter <-> Battery ESS */}
          <use
            href="#path-inv-to-bat"
            fill="none"
            stroke="url(#batteryTrackGrad)"
            strokeWidth={isBatteryCharging || isBatteryDischarging ? 4 : 2}
            strokeLinecap="round"
            opacity={isBatteryCharging || isBatteryDischarging ? 0.9 : 0.35}
          />
          {(isBatteryCharging || isBatteryDischarging) && (
            <>
              <use
                href={isBatteryCharging ? '#path-inv-to-bat' : '#path-bat-to-inv'}
                fill="none"
                stroke={isBatteryCharging ? '#6ee7b7' : '#5eead4'}
                strokeWidth="2"
                strokeLinecap="round"
                className="animate-energy-flow"
              />
              {[0, 0.33, 0.66].map((offsetRatio, idx) => {
                const targetPath = isBatteryCharging ? '#path-inv-to-bat' : '#path-bat-to-inv';
                const glowColor = isBatteryCharging ? '#10b981' : '#0ea5e9';
                const coreColor = isBatteryCharging ? '#a7f3d0' : '#bae6fd';
                return (
                  <g key={`bat-p-${idx}`} filter="url(#particleGlow)">
                    <circle r="6.5" fill={glowColor} opacity="0.48">
                      <animateMotion
                        dur={batteryDur}
                        repeatCount="indefinite"
                        begin={`${-(parseFloat(batteryDur) * offsetRatio)}s`}
                      >
                        <mpath href={targetPath} />
                      </animateMotion>
                    </circle>
                    <circle r="3.4" fill={coreColor}>
                      <animateMotion
                        dur={batteryDur}
                        repeatCount="indefinite"
                        begin={`${-(parseFloat(batteryDur) * offsetRatio)}s`}
                      >
                        <mpath href={targetPath} />
                      </animateMotion>
                    </circle>
                    <circle r="1.6" fill="#ffffff">
                      <animateMotion
                        dur={batteryDur}
                        repeatCount="indefinite"
                        begin={`${-(parseFloat(batteryDur) * offsetRatio)}s`}
                      >
                        <mpath href={targetPath} />
                      </animateMotion>
                    </circle>
                  </g>
                );
              })}
            </>
          )}

          {/* 3. Inverter -> Home Load */}
          <use
            href="#path-inv-to-home"
            fill="none"
            stroke="url(#homeTrackGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.85"
          />
          {home.homeConsumptionWatts > 20 &&
            [0, 0.5].map((offsetRatio, idx) => (
              <g key={`home-p-${idx}`} filter="url(#particleGlow)">
                <circle r="5.5" fill={isOverload ? '#f43f5e' : '#14b8a6'} opacity="0.45">
                  <animateMotion
                    dur={homeDur}
                    repeatCount="indefinite"
                    begin={`${-(parseFloat(homeDur) * offsetRatio)}s`}
                  >
                    <mpath href="#path-inv-to-home" />
                  </animateMotion>
                </circle>
                <circle r="2.8" fill={isOverload ? '#fecdd3' : '#99f6e4'}>
                  <animateMotion
                    dur={homeDur}
                    repeatCount="indefinite"
                    begin={`${-(parseFloat(homeDur) * offsetRatio)}s`}
                  >
                    <mpath href="#path-inv-to-home" />
                  </animateMotion>
                </circle>
              </g>
            ))}

          {/* 4. Inverter <-> Grid PLN */}
          <use
            href="#path-inv-to-grid"
            fill="none"
            stroke="url(#gridTrackGrad)"
            strokeWidth={isGridExporting || isGridImporting ? 3.5 : 2}
            strokeLinecap="round"
            opacity={isGridExporting || isGridImporting ? 0.8 : 0.3}
          />
          {(isGridExporting || isGridImporting) &&
            [0, 0.5].map((offsetRatio, idx) => {
              const gridPath = isGridExporting ? '#path-inv-to-grid' : '#path-grid-to-inv';
              const gColor = isGridExporting ? '#10b981' : '#f59e0b';
              return (
                <g key={`grid-p-${idx}`} filter="url(#particleGlow)">
                  <circle r="5" fill={gColor} opacity="0.45">
                    <animateMotion
                      dur={gridDur}
                      repeatCount="indefinite"
                      begin={`${-(parseFloat(gridDur) * offsetRatio)}s`}
                    >
                      <mpath href={gridPath} />
                    </animateMotion>
                  </circle>
                  <circle r="2.5" fill="#ffffff">
                    <animateMotion
                      dur={gridDur}
                      repeatCount="indefinite"
                      begin={`${-(parseFloat(gridDur) * offsetRatio)}s`}
                    >
                      <mpath href={gridPath} />
                    </animateMotion>
                  </circle>
                </g>
              );
            })}
        </svg>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center relative z-10">
          {/* LEFT COLUMN: SOLAR ROOFTOP */}
          <div className="flex flex-col items-center">
            <div className="w-full max-w-xs bg-gradient-to-b from-amber-50 to-orange-50/40 rounded-2xl p-4 border border-amber-200/80 shadow-xs text-center transition-transform hover:scale-[1.02]">
              <div className="inline-flex p-3 rounded-2xl bg-amber-500 text-white shadow-md shadow-amber-500/20 mb-2">
                <Sun className={`w-7 h-7 ${isSolarGenerating ? 'animate-spin-slow' : 'opacity-40'}`} />
              </div>
              <h3 className="text-xs uppercase font-extrabold tracking-wider text-amber-900">
                Panel Surya PV UPIC
              </h3>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">
                {solar.solarGenerationWatts.toLocaleString('id-ID')} <span className="text-sm font-semibold">W</span>
              </p>
              <div className="mt-2.5 pt-2 border-t border-amber-200/60 flex items-center justify-between text-[11px] text-amber-800">
                <span>Panen Hari Ini:</span>
                <span className="font-bold">{solar.dailySolarYieldKwh.toFixed(1)} kWh</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-amber-800">
                <span>Efisiensi MPPT:</span>
                <span className="font-bold text-emerald-700">{solar.inverterEfficiency}%</span>
              </div>
            </div>

            {/* Mobile Vertical Particle Stream: Solar -> Inverter */}
            <div className="flex md:hidden flex-col items-center my-2">
              <svg width="36" height="44" viewBox="0 0 36 44" aria-hidden="true">
                <path id="m-solar-path" d="M 18 2 L 18 42" stroke="#fcd34d" strokeWidth="3" strokeLinecap="round" />
                {isSolarGenerating && (
                  <circle r="4.5" fill="#f59e0b">
                    <animateMotion dur="1.6s" repeatCount="indefinite">
                      <mpath href="#m-solar-path" />
                    </animateMotion>
                  </circle>
                )}
              </svg>
              <span className="bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                +{solar.solarGenerationWatts} W ke Inverter
              </span>
            </div>
          </div>

          {/* CENTER COLUMN: HYBRID INVERTER BRAIN */}
          <div className="flex flex-col items-center justify-center">
            {/* Upper Transfer Pill (Solar -> Inverter) */}
            <div className="hidden md:flex flex-col items-center mb-2 text-xs font-semibold text-amber-700">
              <span className="bg-amber-100/95 border border-amber-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-2xs">
                {isSolarGenerating ? `+${solar.solarGenerationWatts.toLocaleString('id-ID')} W Surya → Inverter` : '0 W (Malam / Standby)'}
              </span>
            </div>

            <div className="w-full max-w-sm bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-5 shadow-xl border border-emerald-500/30 text-center relative overflow-hidden group">
              <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                <Shield className="w-3 h-3 text-emerald-400" />
                <span>AI Controller</span>
              </div>

              <div className="inline-flex p-3 rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30 mb-2">
                <Zap className="w-7 h-7 text-amber-300 animate-pulse" />
              </div>

              <h4 className="text-xs uppercase font-extrabold tracking-wider text-emerald-300">
                Inverter Cerdas UPIC Hybrid
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                Pengendali Arus Otomatis Berbasis AI
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2 text-left bg-white/5 p-2.5 rounded-xl border border-white/10 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">Tegangan Bus:</span>
                  <span className="font-bold text-slate-200">{solar.string1Voltage} V</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Suhu Operasional:</span>
                  <span className="font-bold text-slate-200">{solar.inverterTemp}°C (Aman)</span>
                </div>
              </div>
            </div>

            {/* Lower Transfer Pill (Inverter <-> Battery) */}
            <div className="hidden md:flex flex-col items-center mt-2 text-xs font-semibold text-emerald-700">
              <span className="bg-teal-100/95 border border-teal-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-teal-800 shadow-2xs">
                {isBatteryCharging
                  ? `Mengisi ESS: +${battery.batteryPowerWatts.toLocaleString('id-ID')} W ↓`
                  : isBatteryDischarging
                  ? `Pelepasan ESS: ${Math.abs(battery.batteryPowerWatts).toLocaleString('id-ID')} W ↑`
                  : 'Baterai Siaga (0 W)'}
              </span>
            </div>

            {/* Mobile Vertical Particle Stream: Inverter <-> Battery */}
            <div className="flex md:hidden flex-col items-center my-2">
              <svg width="36" height="44" viewBox="0 0 36 44" aria-hidden="true">
                <path id="m-bat-down" d="M 18 2 L 18 42" stroke="#6ee7b7" strokeWidth="3" strokeLinecap="round" />
                <path id="m-bat-up" d="M 18 42 L 18 2" stroke="#6ee7b7" strokeWidth="3" strokeLinecap="round" />
                {(isBatteryCharging || isBatteryDischarging) && (
                  <circle r="4.5" fill={isBatteryCharging ? '#10b981' : '#0ea5e9'}>
                    <animateMotion dur="1.7s" repeatCount="indefinite">
                      <mpath href={isBatteryCharging ? '#m-bat-down' : '#m-bat-up'} />
                    </animateMotion>
                  </circle>
                )}
              </svg>
              <span className="bg-teal-100 text-teal-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                {isBatteryCharging
                  ? `Mengisi ESS: +${battery.batteryPowerWatts} W`
                  : isBatteryDischarging
                  ? `Pelepasan ESS: ${battery.batteryPowerWatts} W`
                  : 'ESS Siaga'}
              </span>
            </div>
          </div>

          {/* RIGHT COLUMN: HOME LOAD & GRID */}
          <div className="flex flex-col gap-4 items-center">
            {/* Home Consumption Card */}
            <div
              className={`w-full max-w-xs rounded-2xl p-4 border shadow-xs transition-transform hover:scale-[1.02] ${
                isOverload
                  ? 'bg-rose-50/80 border-rose-300 text-rose-950'
                  : 'bg-gradient-to-b from-teal-50 to-emerald-50/40 border-teal-200/80 text-teal-950'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="inline-flex p-2.5 rounded-xl bg-teal-600 text-white shadow-xs">
                  <Home className="w-5 h-5" />
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isOverload
                      ? 'bg-rose-200 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {isOverload ? 'Beban Berlebih!' : 'Konsumsi Normal'}
                </span>
              </div>

              <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-700 mt-2">
                Beban Rumah Tangga
              </h3>
              <p
                className={`text-2xl font-extrabold mt-0.5 ${
                  isOverload ? 'text-rose-600' : 'text-teal-700'
                }`}
              >
                {home.homeConsumptionWatts.toLocaleString('id-ID')} <span className="text-sm font-semibold">W</span>
              </p>

              <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                <span>Batas Aman:</span>
                <span className="font-bold">{home.peakPowerLimitWatts} W</span>
              </div>
            </div>

            {/* Grid Net-Metering Card */}
            <div className="w-full max-w-xs bg-gradient-to-b from-slate-50 to-slate-100/60 rounded-2xl p-4 border border-slate-200 shadow-xs transition-transform hover:scale-[1.02]">
              <div className="flex items-center justify-between">
                <div className="inline-flex p-2.5 rounded-xl bg-slate-800 text-white shadow-xs">
                  <Activity className="w-5 h-5 text-amber-300" />
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isGridExporting
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {grid.gridStatus}
                </span>
              </div>

              <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-700 mt-2">
                Jaringan Grid PLN (Net-Metering)
              </h3>
              <p className="text-2xl font-extrabold text-slate-800 mt-0.5">
                {Math.abs(grid.gridPowerWatts).toLocaleString('id-ID')}{' '}
                <span className="text-sm font-semibold">
                  W {isGridExporting ? '(Ekspor)' : isGridImporting ? '(Impor)' : ''}
                </span>
              </p>

              <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
                <span>Tarif:</span>
                <span className="font-semibold text-slate-800">Rp 1.444,70 / kWh</span>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: BATTERY STORAGE ESS (Full Width Card) */}
        <div className="mt-6 pt-4 border-t border-slate-100 relative z-10">
          <div className="bg-gradient-to-r from-teal-900 via-emerald-900 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 w-full md:w-auto">
              <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
                <BatteryCharging className="w-7 h-7 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold tracking-tight text-white">
                    Penyimpanan Energi Cerdas (Smart ESS LiFePO4)
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                    10.0 kWh Bank
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Menyimpan surplus tenaga surya siang hari untuk cadangan malam hari & proteksi mati lampu
                </p>
              </div>
            </div>

            {/* Battery SoC Progress & Stats */}
            <div className="flex items-center gap-5 w-full md:w-auto justify-between md:justify-end">
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
                  Daya Tersimpan (SoC)
                </span>
                <span className="text-2xl font-black text-emerald-400">
                  {battery.batterySoC}%
                </span>
                <span className="text-[11px] text-slate-300 ml-1.5 font-medium">
                  ({(battery.batteryCapacityKwh * (battery.batterySoC / 100)).toFixed(1)} kWh)
                </span>
              </div>

              {/* Graphical SoC Bar */}
              <div className="w-28 sm:w-36 bg-slate-800 rounded-full h-3.5 p-0.5 border border-slate-700 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-300 h-full rounded-full transition-all duration-500"
                  style={{ width: `${battery.batterySoC}%` }}
                ></div>
              </div>

              <div className="text-right border-l border-slate-700/80 pl-4 hidden sm:block">
                <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
                  Cadangan Waktu
                </span>
                <span className="text-sm font-bold text-slate-200">
                  ~{battery.backupReserveHours} Jam
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
