import React, { useEffect, useState } from 'react';
import {
  X,
  Bell,
  CheckCheck,
  ShieldAlert,
  Sun,
  Zap,
  Info,
  ArrowRight,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Send,
  Save,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { NotificationAlert, WhatsAppAlertConfig } from '../types';
import {
  formatIndonesianWhatsAppDisplay,
  isValidIndonesianWhatsApp,
} from '../utils/offlineStorage';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: NotificationAlert[];
  onMarkAllAsRead: () => void;
  onActionClick: (alert: NotificationAlert) => void;
  whatsappConfig: WhatsAppAlertConfig;
  onSaveWhatsAppConfig: (config: WhatsAppAlertConfig) => void;
  onSendTestWhatsAppAlert: (phoneOverride?: string) => void;
  defaultExpandWhatsApp?: boolean;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  alerts,
  onMarkAllAsRead,
  onActionClick,
  whatsappConfig,
  onSaveWhatsAppConfig,
  onSendTestWhatsAppAlert,
  defaultExpandWhatsApp = false,
}) => {
  const [isWhatsAppExpanded, setIsWhatsAppExpanded] = useState(
    defaultExpandWhatsApp || !whatsappConfig.phoneNumber
  );
  const [draftEnabled, setDraftEnabled] = useState(whatsappConfig.enabled);
  const [draftPhone, setDraftPhone] = useState(whatsappConfig.phoneNumber);
  const [draftOverconsumption, setDraftOverconsumption] = useState(
    whatsappConfig.notifyOnOverconsumption
  );
  const [draftAnomaly, setDraftAnomaly] = useState(
    whatsappConfig.notifyOnDeviceAnomaly
  );
  const [draftThreshold, setDraftThreshold] = useState(
    whatsappConfig.wattThreshold
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setDraftEnabled(whatsappConfig.enabled);
    setDraftPhone(whatsappConfig.phoneNumber);
    setDraftOverconsumption(whatsappConfig.notifyOnOverconsumption);
    setDraftAnomaly(whatsappConfig.notifyOnDeviceAnomaly);
    setDraftThreshold(whatsappConfig.wattThreshold);
    setValidationError(null);
  }, [whatsappConfig, isOpen]);

  useEffect(() => {
    if (defaultExpandWhatsApp) {
      setIsWhatsAppExpanded(true);
    }
  }, [defaultExpandWhatsApp]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftPhone.trim();

    if (draftEnabled && !trimmed) {
      setValidationError('Masukkan nomor WhatsApp aktif terlebih dahulu.');
      return;
    }

    if (trimmed && !isValidIndonesianWhatsApp(trimmed)) {
      setValidationError(
        'Format nomor tidak valid. Gunakan nomor Indonesia seperti 0812-3456-7890 atau +6281234567890.'
      );
      return;
    }

    if (draftEnabled && !draftOverconsumption && !draftAnomaly) {
      setValidationError(
        'Pilih minimal satu pemicu peringatan (Pemborosan Daya atau Anomali Perangkat).'
      );
      return;
    }

    setValidationError(null);
    onSaveWhatsAppConfig({
      ...whatsappConfig,
      enabled: draftEnabled,
      phoneNumber: trimmed ? formatIndonesianWhatsAppDisplay(trimmed) : '',
      notifyOnOverconsumption: draftOverconsumption,
      notifyOnDeviceAnomaly: draftAnomaly,
      wattThreshold: draftThreshold,
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
  };

  const handleTestSend = () => {
    const trimmed = draftPhone.trim();
    if (!trimmed || !isValidIndonesianWhatsApp(trimmed)) {
      setValidationError(
        'Masukkan nomor WhatsApp yang valid terlebih dahulu sebelum mengirim uji peringatan.'
      );
      return;
    }
    setValidationError(null);
    const formatted = formatIndonesianWhatsAppDisplay(trimmed);
    onSaveWhatsAppConfig({
      ...whatsappConfig,
      enabled: true,
      phoneNumber: formatted,
      notifyOnOverconsumption: draftOverconsumption,
      notifyOnDeviceAnomaly: draftAnomaly,
      wattThreshold: draftThreshold,
    });
    setDraftEnabled(true);
    setDraftPhone(formatted);
    onSendTestWhatsAppAlert(formatted);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col border-l border-slate-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Pusat Notifikasi & Peringatan
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onMarkAllAsRead}
              className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 px-2 py-1 rounded hover:bg-emerald-50 transition-colors"
            >
              Tandai Dibaca
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200"
              aria-label="Tutup panel notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* WhatsApp Automatic Alert Settings Card */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setIsWhatsAppExpanded((prev) => !prev)}
              className="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-emerald-50/80 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-600 text-white">
                  <MessageSquare className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Peringatan Otomatis WhatsApp
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        whatsappConfig.enabled && whatsappConfig.phoneNumber
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {whatsappConfig.enabled && whatsappConfig.phoneNumber
                        ? 'Aktif'
                        : 'Nonaktif'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {whatsappConfig.phoneNumber
                      ? `Tujuan: ${whatsappConfig.phoneNumber}`
                      : 'Atur nomor WhatsApp untuk alarm beban berlebih & anomali'}
                  </p>
                </div>
              </div>
              {isWhatsAppExpanded ? (
                <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
              )}
            </button>

            {isWhatsAppExpanded && (
              <form
                onSubmit={handleSave}
                className="px-3.5 pb-3.5 pt-2 border-t border-emerald-100 bg-white space-y-3"
              >
                {/* Enable Switch */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Kirim Peringatan Otomatis
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftEnabled}
                    onClick={() => setDraftEnabled((prev) => !prev)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      draftEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        draftEnabled ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Phone Number Input */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nomor WhatsApp Penerima
                  </label>
                  <input
                    type="tel"
                    value={draftPhone}
                    onChange={(e) => {
                      setDraftPhone(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Contoh: 0812-3456-7890 atau +62812..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Tersimpan lokal untuk peringatan otomatis meski tanpa konfigurasi ulang.
                  </p>
                </div>

                {/* Trigger Options */}
                <div className="space-y-2 pt-1">
                  <span className="block text-[11px] font-bold text-slate-700">
                    Kondisi Pemicu Peringatan
                  </span>

                  <label className="flex items-start gap-2 cursor-pointer text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={draftOverconsumption}
                      onChange={(e) => setDraftOverconsumption(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="leading-snug">
                      <strong className="font-semibold text-slate-800">Pemborosan Daya</strong>{' '}
                      <span className="text-[11px] text-slate-500">
                        (Beban rumah melebihi ambang batas Watt)
                      </span>
                    </span>
                  </label>

                  {draftOverconsumption && (
                    <div className="pl-6 flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500 mr-1">Ambang batas:</span>
                      {[3000, 3500, 4000].map((limit) => (
                        <button
                          key={limit}
                          type="button"
                          onClick={() => setDraftThreshold(limit)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                            draftThreshold === limit
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {limit.toLocaleString('id-ID')} W
                        </button>
                      ))}
                    </div>
                  )}

                  <label className="flex items-start gap-2 cursor-pointer text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={draftAnomaly}
                      onChange={(e) => setDraftAnomaly(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="leading-snug">
                      <strong className="font-semibold text-slate-800">Anomali Perangkat</strong>{' '}
                      <span className="text-[11px] text-slate-500">
                        (Lonjakan daya mencurigakan & percobaan intrusi IoT)
                      </span>
                    </span>
                  </label>
                </div>

                {validationError && (
                  <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-700 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>{validationError}</span>
                  </div>
                )}

                {justSaved && (
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span>Pengaturan WhatsApp berhasil disimpan.</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Nomor</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTestSend}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Uji Peringatan</span>
                  </button>
                </div>

                {/* Last Dispatched Message Preview */}
                {whatsappConfig.lastDispatch && (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                      <span>Pesan WhatsApp Terakhir ({whatsappConfig.lastDispatch.recipientNumber})</span>
                      <span>{whatsappConfig.lastDispatch.sentAt}</span>
                    </div>
                    <p className="text-[11px] text-slate-700 whitespace-pre-line leading-relaxed">
                      {whatsappConfig.lastDispatch.message}
                    </p>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Alerts List */}
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                <CheckCheck className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-50" />
                <span>Semua sistem normal. Tidak ada peringatan aktif.</span>
              </div>
            ) : (
              alerts.map((alert) => {
                const isCrit = alert.severity === 'critical';
                const isWarn = alert.severity === 'warning';

                return (
                  <div
                    key={alert.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      alert.isRead
                        ? 'bg-slate-50/60 border-slate-200/60 opacity-80'
                        : isCrit
                        ? 'bg-rose-50/80 border-rose-300 shadow-xs'
                        : isWarn
                        ? 'bg-amber-50/80 border-amber-300 shadow-xs'
                        : 'bg-emerald-50/60 border-emerald-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`p-2 rounded-lg flex-shrink-0 mt-0.5 ${
                          isCrit
                            ? 'bg-rose-600 text-white'
                            : isWarn
                            ? 'bg-amber-500 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {alert.type === 'suspicious' ? (
                          <ShieldAlert className="w-4 h-4" />
                        ) : alert.type === 'overconsumption' ? (
                          <Zap className="w-4 h-4" />
                        ) : alert.type === 'solar_peak' ? (
                          <Sun className="w-4 h-4" />
                        ) : (
                          <Info className="w-4 h-4" />
                        )}
                      </div>

                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400">
                            {alert.timestamp}
                          </span>
                          {!alert.isRead && (
                            <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                          )}
                        </div>

                        <h4 className="text-xs font-bold text-slate-900 leading-snug">
                          {alert.title}
                        </h4>

                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {alert.message}
                        </p>

                        {alert.actionLabel && (
                          <div className="pt-2">
                            <button
                              onClick={() => onActionClick(alert)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:text-emerald-900 bg-white px-2.5 py-1 rounded-lg border border-slate-300 shadow-2xs hover:bg-slate-50 transition-colors"
                            >
                              <span>{alert.actionLabel}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 text-center text-[11px] text-slate-500 font-medium">
          UPIC Sistem Peringatan Keamanan & Efisiensi Energi
        </div>
      </div>
    </div>
  );
};

