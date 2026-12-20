'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/contexts/ToastContext';
import { useSettingsStore } from '@/store/settingsStore';
import { useBluetoothPrinterStore } from '@/store/bluetoothPrinterStore';
import {
  DEFAULT_BLUETOOTH_PRINTER_CONFIG,
  isWebBluetoothSupported,
  type BluetoothPrintSpeed,
} from '@/lib/bluetoothPrinter';
import { buildPrinterTestThermalBlocks } from '@/lib/thermalDocuments';
import { formatDateTime } from '@/lib/utils';
import {
  Bluetooth,
  BluetoothConnected,
  BluetoothOff,
  Info,
  Loader2,
  Printer,
  Scissors,
  AlertTriangle,
} from '@/components/ui/Icons';

interface BluetoothPrinterSectionProps {
  compact?: boolean;
}

export function BluetoothPrinterSection({ compact = false }: BluetoothPrinterSectionProps = {}) {
  const { t } = useI18n();
  const { addToast } = useToast();
  const { businessName, businessNameMm } = useSettingsStore();

  const {
    paperWidth,
    densityThreshold,
    speed,
    autoCut,
    openCashDrawer,
    feedLines,
    autoPrintAfterSale,
    lastDeviceName,
    status,
    connectedPrinter,
    printProgress,
    lastError,
    setPaperWidth,
    setDensityThreshold,
    setSpeed,
    setAutoCut,
    setOpenCashDrawer,
    setFeedLines,
    setAutoPrintAfterSale,
    connect,
    disconnect,
    syncConnectionStatus,
    printBlocks,
  } = useBluetoothPrinterStore();

  const [btSupported, setBtSupported] = useState<boolean | null>(null);

  useEffect(() => {
    setBtSupported(isWebBluetoothSupported());
    syncConnectionStatus();
  }, [syncConnectionStatus]);

  const isHydrated = btSupported !== null;
  const effectivePaperWidth = isHydrated ? paperWidth : DEFAULT_BLUETOOTH_PRINTER_CONFIG.paperWidth;
  const effectiveDensity = isHydrated ? densityThreshold : DEFAULT_BLUETOOTH_PRINTER_CONFIG.densityThreshold;
  const effectiveSpeed = isHydrated ? speed : DEFAULT_BLUETOOTH_PRINTER_CONFIG.speed;
  const effectiveAutoCut = isHydrated ? autoCut : DEFAULT_BLUETOOTH_PRINTER_CONFIG.autoCut;
  const effectiveOpenCashDrawer = isHydrated
    ? openCashDrawer
    : DEFAULT_BLUETOOTH_PRINTER_CONFIG.openCashDrawer;
  const effectiveFeedLines = isHydrated ? feedLines : DEFAULT_BLUETOOTH_PRINTER_CONFIG.feedLines;
  const effectiveAutoPrint = isHydrated
    ? autoPrintAfterSale
    : DEFAULT_BLUETOOTH_PRINTER_CONFIG.autoPrintAfterSale;
  const effectiveLastDeviceName = isHydrated ? lastDeviceName : null;

  const isBusy = status === 'connecting' || status === 'printing';
  const isConnected = status === 'connected' || (status === 'printing' && Boolean(connectedPrinter));

  const handleConnect = async () => {
    const res = await connect();
    if (res.ok) {
      addToast(
        t('Bluetooth printer connected', 'Bluetooth ပရင်တာ ချိတ်ဆက်ပြီးပါပြီ'),
        'success'
      );
    } else if (!res.cancelled && res.error) {
      addToast(res.error, 'error');
    }
  };

  const handleDisconnect = () => {
    disconnect();
    addToast(
      t('Bluetooth printer disconnected', 'Bluetooth ပရင်တာ ချိတ်ဆက်မှု ဖြုတ်ပြီးပါပြီ'),
      'info'
    );
  };

  const handleTestPrint = async () => {
    const res = await printBlocks(
      (printer) =>
        buildPrinterTestThermalBlocks({
          shopName: businessName || 'TallyMM',
          shopNameMm: businessNameMm,
          printerName: printer.name || lastDeviceName || 'BLE Thermal Printer',
          paperWidth: effectivePaperWidth,
          timestamp: formatDateTime(new Date()),
        }),
      {
        paperWidth: effectivePaperWidth,
        openCashDrawerOverride: false,
        allowPromptIfDisconnected: true,
      }
    );

    if (res.ok) {
      addToast(
        t('Test receipt sent to Bluetooth printer', 'စမ်းသပ်ပြေစာ Bluetooth ပရင်တာသို့ ပို့ပြီးပါပြီ'),
        'success'
      );
    } else if (!res.cancelled && res.error) {
      addToast(res.error, 'error');
    }
  };

  const densityLabel =
    effectiveDensity <= 135
      ? t('Light', 'အဖျော့')
      : effectiveDensity >= 185
        ? t('Dark', 'အရင့်')
        : t('Normal', 'ပုံမှန်');

  return (
    <div
      className={compact ? undefined : 'glass-card'}
      style={compact ? undefined : { marginBottom: 'var(--space-xl)' }}
    >
      {/* Header & Live Status */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 'var(--space-md)',
          marginBottom: 'var(--space-lg)',
        }}
      >
        <div style={{ flex: 1, minWidth: 220 }}>
          {!compact && (
            <h3
              className="heading-4"
              style={{ marginBottom: 4, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              {isConnected ? (
                <BluetoothConnected size={18} strokeWidth={1.75} style={{ color: 'var(--success)' }} />
              ) : (
                <Bluetooth size={18} strokeWidth={1.75} />
              )}
              {t('Direct Bluetooth Thermal Printer', 'Bluetooth အပူပရင်တာ တိုက်ရိုက်ချိတ်ဆက်မှု')}
            </h3>
          )}
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            {t(
              'Print 58mm/80mm receipts with full Myanmar Unicode directly from Chrome/Edge to a BLE ESC/POS printer (saved per device).',
              'Chrome/Edge မှတစ်ဆင့် 58mm/80mm မြန်မာစာပြေစာများကို BLE ESC/POS ပရင်တာသို့ တိုက်ရိုက်ထုတ်နိုင်ပါသည် (စက်တစ်လုံးချင်းစီ သိမ်းဆည်းသည်)။'
            )}
          </p>
        </div>

        <div>
          {btSupported === false ? (
            <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <BluetoothOff size={13} strokeWidth={1.75} />
              {t('Browser Not Supported', 'ဤဘရောက်ဇာတွင် မရပါ')}
            </span>
          ) : status === 'printing' ? (
            <span className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Loader2 size={13} strokeWidth={2} className="spin" />
              {t('Printing', 'ပရင့်ထုတ်နေသည်')} {printProgress}%
            </span>
          ) : isConnected && connectedPrinter ? (
            <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <BluetoothConnected size={13} strokeWidth={1.75} />
              {connectedPrinter.name}
            </span>
          ) : (
            <span className="badge badge-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <BluetoothOff size={13} strokeWidth={1.75} />
              {effectiveLastDeviceName
                ? `${t('Disconnected', 'မချိတ်ဆက်ထား')} (${effectiveLastDeviceName})`
                : t('Not Connected', 'မချိတ်ဆက်ရသေးပါ')}
            </span>
          )}
        </div>
      </div>

      {/* Unsupported Browser Guidance */}
      {btSupported === false && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: 'var(--space-md)',
            marginBottom: 'var(--space-lg)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-subtle)',
            fontSize: 'var(--text-sm)',
            color: 'var(--text-secondary)',
          }}
        >
          <AlertTriangle size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2, color: 'var(--warning)' }} />
          <div>
            {t(
              'Direct Web Bluetooth requires Chrome or Edge on Android, Windows, or macOS over HTTPS. On iPhone/iPad (Safari) or Firefox, continue using the standard Print button (or RawBT on Android for Classic Bluetooth 2.0 printers).',
              'Direct Web Bluetooth သည် Android, Windows သို့မဟုတ် macOS ပေါ်ရှိ Chrome / Edge (HTTPS) တွင်သာ အလုပ်လုပ်ပါသည်။ iPhone/iPad (Safari) သို့မဟုတ် Firefox တွင် ပုံမှန် Print ခလုတ်ကို ဆက်လက်အသုံးပြုနိုင်ပါသည်။'
            )}
          </div>
        </div>
      )}

      {/* Error feedback */}
      {lastError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            padding: 'var(--space-sm) var(--space-md)',
            marginBottom: 'var(--space-md)',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.25)',
            color: 'var(--danger)',
            fontSize: 'var(--text-xs)',
          }}
        >
          <AlertTriangle size={14} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{lastError}</span>
        </div>
      )}

      {/* Primary Action Buttons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)', marginBottom: 'var(--space-lg)' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleConnect}
          disabled={btSupported === false || isBusy}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          {status === 'connecting' ? (
            <Loader2 size={15} strokeWidth={2} className="spin" />
          ) : (
            <Bluetooth size={15} strokeWidth={1.75} />
          )}
          {status === 'connecting'
            ? t('Connecting...', 'ချိတ်ဆက်နေသည်...')
            : isConnected
              ? t('Switch Printer', 'ပရင်တာပြောင်းရန်')
              : t('Connect Bluetooth Printer', 'Bluetooth ပရင်တာချိတ်ရန်')}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleTestPrint}
          disabled={btSupported === false || isBusy}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          {status === 'printing' ? (
            <Loader2 size={15} strokeWidth={2} className="spin" />
          ) : (
            <Printer size={15} strokeWidth={1.75} />
          )}
          {status === 'printing'
            ? `${t('Printing...', 'ထုတ်နေသည်...')} ${printProgress}%`
            : t('Test Print (EN + MM)', 'စမ်းသပ်ပရင့်ထုတ်ရန် (EN + MM)')}
        </button>

        {isConnected && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleDisconnect}
            disabled={isBusy}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <BluetoothOff size={15} strokeWidth={1.75} />
            {t('Disconnect', 'ချိတ်ဆက်မှုဖြုတ်ရန်')}
          </button>
        )}
      </div>

      {/* Per-Device Printer Preferences */}
      <div className="form-grid-2" style={{ gap: 'var(--space-md)', marginBottom: 'var(--space-md)' }}>
        <div className="input-group">
          <label className="input-label">{t('Thermal Paper Width', 'စက္ကူအကျယ်')}</label>
          <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
            <button
              type="button"
              className={`btn btn-sm ${effectivePaperWidth === '80mm' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPaperWidth('80mm')}
            >
              80mm (576 dots)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${effectivePaperWidth === '58mm' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPaperWidth('58mm')}
            >
              58mm (384 dots)
            </button>
          </div>
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="bt-print-speed">
            {t('Bluetooth Speed / Compatibility', 'Bluetooth ပို့နှုန်း / ကိုက်ညီမှု')}
          </label>
          <select
            id="bt-print-speed"
            className="input"
            value={effectiveSpeed}
            onChange={(e) => setSpeed(e.target.value as BluetoothPrintSpeed)}
          >
            <option value="balanced">
              {t('Balanced — Recommended (100B)', 'ပုံမှန် — အကြံပြုသည် (100B)')}
            </option>
            <option value="fast">
              {t('Fast — Modern Printers (180B)', 'အမြန် — ပရင်တာအသစ်များ (180B)')}
            </option>
            <option value="safe">
              {t('Safe Mode — Budget / Older BLE (20B)', 'စိတ်ချမုဒ် — ဈေးသက်သာ BLE (20B)')}
            </option>
          </select>
        </div>

        <div className="input-group">
          <label
            className="input-label"
            htmlFor="bt-density"
            style={{ display: 'flex', justifyContent: 'space-between' }}
          >
            <span>{t('Print Darkness', 'မင်အရောင်အရင့်အဖျော့')}</span>
            <span style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
              {densityLabel} ({effectiveDensity})
            </span>
          </label>
          <input
            id="bt-density"
            type="range"
            min={110}
            max={210}
            step={5}
            value={effectiveDensity}
            onChange={(e) => setDensityThreshold(Number(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--primary)' }}
          />
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="bt-feed-lines">
            {t('Paper Feed After Print', 'ပရင့်ပြီး စက္ကူထုတ်ပေးမည့်လိုင်း')}
          </label>
          <select
            id="bt-feed-lines"
            className="input"
            value={effectiveFeedLines}
            onChange={(e) => setFeedLines(Number(e.target.value))}
          >
            {[2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} {t('lines', 'လိုင်း')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Hardware Feature Toggles */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-sm)',
          paddingTop: 'var(--space-sm)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 'var(--text-sm)' }}>
          <input
            type="checkbox"
            checked={effectiveAutoPrint}
            onChange={(e) => setAutoPrintAfterSale(e.target.checked)}
          />
          <span>
            {t(
              'Auto-print receipt via Bluetooth immediately after POS checkout (when connected)',
              'POS ငွေရှင်းပြီးတာနှင့် Bluetooth ပရင်တာသို့ အလိုအလျောက် တန်းထုတ်ပေးရန် (ချိတ်ဆက်ထားစဉ်)'
            )}
          </span>
        </label>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 'var(--text-sm)' }}>
          <input
            type="checkbox"
            checked={effectiveAutoCut}
            onChange={(e) => setAutoCut(e.target.checked)}
          />
          <Scissors size={14} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
          <span>
            {t(
              'Send Auto-Cut command after print (80mm cutters; safely ignored if unsupported)',
              'ပရင့်ပြီး စက္ကူအလိုအလျောက်ဖြတ်ရန် (Auto-cutter ပါသော 80mm ပရင်တာများအတွက်)'
            )}
          </span>
        </label>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 'var(--text-sm)' }}>
          <input
            type="checkbox"
            checked={effectiveOpenCashDrawer}
            onChange={(e) => setOpenCashDrawer(e.target.checked)}
          />
          <span>
            {t(
              'Kick RJ11 Cash Drawer open on sale receipt print',
              'အရောင်းပြေစာထုတ်ချိန်တွင် RJ11 ငွေသေတ္တာ အလိုအလျောက်ဖွင့်ရန်'
            )}
          </span>
        </label>
      </div>

      {/* Compatibility Info Footer */}
      <div
        style={{
          marginTop: 'var(--space-md)',
          padding: 'var(--space-sm) var(--space-md)',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-subtle)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
        }}
      >
        <Info size={14} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          {t(
            'Tip: Works with BLE 4.0+ / Dual-Mode ESC/POS thermal printers (Xprinter, Gprinter, Rongta, Munbyn, Star, Epson). If your printer is Classic Bluetooth 2.0 only and does not appear, install RawBT on Android and use the standard Print button instead. If lines look garbled, switch Speed to Safe Mode (20B).',
            'အကြံပြုချက် — BLE 4.0+ / Dual-Mode ESC/POS ပရင်တာများ (Xprinter, Gprinter, Rongta, Munbyn, Star, Epson) နှင့် တိုက်ရိုက်အလုပ်လုပ်ပါသည်။ Classic Bluetooth 2.0 သီးသန့် ပရင်တာအဟောင်းဖြစ်ပါက Android တွင် RawBT တင်ပြီး ပုံမှန် Print ခလုတ်ကို သုံးနိုင်ပါသည်။ စာကြောင်းများ ပျက်နေပါက Safe Mode (20B) သို့ ပြောင်းသုံးပါ။'
          )}
        </span>
      </div>
    </div>
  );
}
