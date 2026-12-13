import {
  SolarTelemetry,
  BatteryTelemetry,
  GridTelemetry,
  HomeTelemetry,
  SmartDevice,
  NotificationAlert,
  WeeklyReportData,
  MonthlySavingsTarget,
  Solar24hForecast,
  WeatherForecast3Day,
} from '../types';

export const STORAGE_KEYS = {
  DEVICES: 'upic_offline_devices_v1',
  TELEMETRY: 'upic_offline_telemetry_v1',
  MONTHLY_TARGET: 'upic_offline_monthly_target_v1',
  WEEKLY_REPORT: 'upic_offline_weekly_report_v1',
  ALERTS: 'upic_offline_alerts_v1',
  CONSUMPTION_HISTORY: 'upic_offline_consumption_history_v1',
  SELECTED_TARIFF: 'upic_offline_selected_tariff_v1',
  FORECAST_24H: 'upic_offline_forecast_24h_v1',
  WEATHER_3DAY: 'upic_offline_weather_3day_v1',
  DAILY_TIP: 'upic_offline_daily_tip_v1',
  AUTO_CSV_EXPORT: 'upic_offline_auto_csv_v1',
  WHATSAPP_ALERTS: 'upic_offline_whatsapp_alerts_v1',
  META: 'upic_offline_meta_v1',
} as const;

export function normalizeIndonesianWhatsApp(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function isValidIndonesianWhatsApp(raw: string): boolean {
  const normalized = normalizeIndonesianWhatsApp(raw);
  return /^628\d{7,12}$/.test(normalized);
}

export function formatIndonesianWhatsAppDisplay(raw: string): string {
  const normalized = normalizeIndonesianWhatsApp(raw);
  if (!normalized) return '';
  if (!normalized.startsWith('62')) return raw.trim();
  const local = normalized.slice(2);
  const part1 = local.slice(0, 3);
  const part2 = local.slice(3, 7);
  const part3 = local.slice(7);
  return ['+62', [part1, part2, part3].filter(Boolean).join('-')].join(' ');
}

export interface AutoCsvExportConfig {
  enabled: boolean;
  frequency?: 'daily' | 'weekend' | 'saturday' | 'sunday';
  exportTime: string;
  lastExportDate: string | null;
  lastExportLabel: string | null;
}

export interface PersistedTelemetryState {
  solar: SolarTelemetry;
  battery: BatteryTelemetry;
  grid: GridTelemetry;
  home: HomeTelemetry;
  isAiAutoPilot: boolean;
  isVacationMode: boolean;
  activeScenario: string;
  updatedAt: string;
}

export interface PersistedConsumptionDay {
  day: string;
  date: string;
  lwbpKwh: number;
  wbpKwh: number;
  totalKwh: number;
  peakWatts: number;
  savedRp: number;
  solarKwh: number;
  status: string;
  isToday?: boolean;
  isPeakDay: boolean;
}

export interface OfflineStorageMeta {
  lastSavedAt: string;
  deviceCount: number;
  historyDaysCount: number;
}

const isStorageAvailable = (): boolean => {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
};

export function readOfflineJson<T>(key: string, fallback: T): T {
  if (!isStorageAvailable()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeOfflineJson<T>(key: string, value: T): boolean {
  if (!isStorageAvailable()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function saveOfflineMeta(meta: OfflineStorageMeta): void {
  writeOfflineJson(STORAGE_KEYS.META, meta);
}

export function loadOfflineMeta(): OfflineStorageMeta | null {
  return readOfflineJson<OfflineStorageMeta | null>(STORAGE_KEYS.META, null);
}

export function clearAllOfflineData(): void {
  if (!isStorageAvailable()) return;
  try {
    Object.values(STORAGE_KEYS).forEach((key) => {
      window.localStorage.removeItem(key);
    });
  } catch {
    // ignore storage errors
  }
}

export function saveForecast24hCache(condition: string, data: Solar24hForecast): void {
  const existing = readOfflineJson<Record<string, Solar24hForecast>>(
    STORAGE_KEYS.FORECAST_24H,
    {}
  );
  writeOfflineJson(STORAGE_KEYS.FORECAST_24H, {
    ...existing,
    [condition]: data,
  });
}

export function loadForecast24hCache(condition: string): Solar24hForecast | null {
  const existing = readOfflineJson<Record<string, Solar24hForecast>>(
    STORAGE_KEYS.FORECAST_24H,
    {}
  );
  return existing[condition] || null;
}

export function saveWeather3DayCache(profile: string, data: WeatherForecast3Day): void {
  const existing = readOfflineJson<Record<string, WeatherForecast3Day>>(
    STORAGE_KEYS.WEATHER_3DAY,
    {}
  );
  writeOfflineJson(STORAGE_KEYS.WEATHER_3DAY, {
    ...existing,
    [profile]: data,
  });
}

export function loadWeather3DayCache(profile: string): WeatherForecast3Day | null {
  const existing = readOfflineJson<Record<string, WeatherForecast3Day>>(
    STORAGE_KEYS.WEATHER_3DAY,
    {}
  );
  return existing[profile] || null;
}
