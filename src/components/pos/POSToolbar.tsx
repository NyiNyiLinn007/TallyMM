'use client';

import { useEffect, useState, type KeyboardEvent, type RefObject } from 'react';
import { useI18n } from '@/lib/i18n';
import { useBluetoothPrinterStore } from '@/store/bluetoothPrinterStore';
import { isWebBluetoothSupported } from '@/lib/bluetoothPrinter';
import { BluetoothPrinterSection } from '@/components/settings/BluetoothPrinterSection';
import {
  ChevronLeft,
  WifiOff,
  RefreshCw,
  PauseCircle,
  X,
  Keyboard,
  Camera,
  Monitor,
  Bluetooth,
  BluetoothConnected,
  Loader2,
} from '@/components/ui/Icons';
import type { POSCategory } from '@/components/pos/usePOSKeyboardAndScan';

interface POSToolbarProps {
  businessName: string;
  searchRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  isOnline: boolean;
  canUseOfflineQueue: boolean;
  queuedCount: number;
  isSyncing: boolean;
  failedCount: number;
  heldCount: number;
  canUseCustomerDisplay: boolean;
  showOutOfStock: boolean;
  onToggleOutOfStock: () => void;
  hasOpenShift: boolean | null;
  categories: POSCategory[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onExitPos: () => void;
  onOpenShifts: () => void;
  onOpenQueued: () => void;
  onOpenFailedQueue: () => void;
  onOpenHeldBills: () => void;
  onOpenCameraScanner: () => void;
  onOpenCustomerDisplay: () => void;
  onOpenShortcuts: () => void;
}

export function POSToolbar({
  businessName,
  searchRef,
  searchQuery,
  onSearchChange,
  onSearchKeyDown,
  isOnline,
  canUseOfflineQueue,
  queuedCount,
  isSyncing,
  failedCount,
  heldCount,
  canUseCustomerDisplay,
  showOutOfStock,
  onToggleOutOfStock,
  hasOpenShift,
  categories,
  selectedCategory,
  onSelectCategory,
  onExitPos,
  onOpenShifts,
  onOpenQueued,
  onOpenFailedQueue,
  onOpenHeldBills,
  onOpenCameraScanner,
  onOpenCustomerDisplay,
  onOpenShortcuts,
}: POSToolbarProps) {
  const { language, t } = useI18n();
  const btStatus = useBluetoothPrinterStore((s) => s.status);
  const btPrinter = useBluetoothPrinterStore((s) => s.connectedPrinter);
  const btSyncStatus = useBluetoothPrinterStore((s) => s.syncConnectionStatus);
  const [btSupported, setBtSupported] = useState(false);
  const [showBtModal, setShowBtModal] = useState(false);

  useEffect(() => {
    const ok = isWebBluetoothSupported();
    setBtSupported(ok);
    if (ok) {
      btSyncStatus();
    }
  }, [btSyncStatus]);

  useEffect(() => {
    if (!showBtModal) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setShowBtModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBtModal]);

  return (
    <>
      {/* Search Header */}
      <div className="pos-products-header">
        <button className="pos-exit-btn" onClick={onExitPos} title={t('exitPos')}>
          <ChevronLeft size={16} strokeWidth={2} />
          <span>{businessName}</span>
        </button>
        <div className="pos-search-wrap">
          <label className="sr-only" htmlFor="pos-product-search">
            {t('searchProducts')}
          </label>
          <input
            id="pos-product-search"
            ref={searchRef}
            type="search"
            className="input input-search"
            placeholder={t('searchProducts')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={onSearchKeyDown}
            autoComplete="off"
          />
          {searchQuery && (
            <button
              className="pos-search-clear"
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t('clearProductSearch')}
            >
              <X size={14} strokeWidth={2} />
            </button>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-xs)',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-muted)',
            whiteSpace: 'nowrap',
          }}
        >
          {!isOnline && (
            <span
              className="badge badge-danger"
              title={
                canUseOfflineQueue
                  ? t(
                      'Offline mode active — sales will queue locally',
                      'အော့ဖ်လိုင်းမုဒ် — အရောင်းများကို ယာယီသိမ်းထားပါမည်'
                    )
                  : t(
                      'Offline — offline queue is disabled on your current plan',
                      'အော့ဖ်လိုင်း — လက်ရှိ Plan တွင် အော့ဖ်လိုင်းမုဒ် မဖွင့်ထားပါ'
                    )
              }
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <WifiOff size={12} strokeWidth={2} /> {t('Offline', 'အော့ဖ်လိုင်း')}
            </span>
          )}
          {queuedCount > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onOpenQueued}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <RefreshCw size={13} strokeWidth={1.75} />
              {isSyncing
                ? t('Syncing...', 'ချိတ်ဆက်နေသည်...')
                : `${t('Queued', 'စောင့်ဆိုင်းနေ')} (${queuedCount})`}
            </button>
          )}
          {failedCount > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={onOpenFailedQueue}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              {t('Failed Sync', 'စာရင်းသွင်းမအောင်')} ({failedCount})
            </button>
          )}
          {heldCount > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onOpenHeldBills}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <PauseCircle size={13} strokeWidth={1.75} />
              {t('Held', 'ဆိုင်းငံ့')} ({heldCount})
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenCameraScanner}
            title={t('Scan Barcode with Camera', 'ကင်မရာဖြင့် ဘားကုဒ်ဖတ်ရန်')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px' }}
          >
            <Camera size={14} strokeWidth={1.75} />
          </button>
          {btSupported && (
            <button
              type="button"
              className={`btn btn-sm ${btStatus === 'connected' ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={() => setShowBtModal(true)}
              aria-label={t('Bluetooth Thermal Printer Settings', 'Bluetooth ပရင်တာ ဆက်တင်')}
              title={
                btStatus === 'connected' && btPrinter
                  ? `${t('Bluetooth Printer Connected (Open Settings)', 'Bluetooth ပရင်တာချိတ်ဆက်ထားသည် (ဆက်တင်ဖွင့်ရန်)')}: ${btPrinter.name}`
                  : t('Bluetooth Thermal Printer Setup', 'Bluetooth အပူပရင်တာ ချိတ်ဆက်ရန်')
              }
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px' }}
            >
              {btStatus === 'connecting' || btStatus === 'printing' ? (
                <Loader2 size={14} strokeWidth={2} className="spin" />
              ) : btStatus === 'connected' ? (
                <BluetoothConnected size={14} strokeWidth={1.75} style={{ color: 'var(--success)' }} />
              ) : (
                <Bluetooth size={14} strokeWidth={1.75} />
              )}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onOpenCustomerDisplay}
            title={
              canUseCustomerDisplay
                ? t('Open Customer Display', 'ဖောက်သည်မျက်နှာပြင် ဖွင့်ရန်')
                : t('Customer Display (Pro Plan)', 'ဖောက်သည်မျက်နှာပြင် (Pro Plan)')
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '4px 8px',
              opacity: canUseCustomerDisplay ? 1 : 0.55,
            }}
          >
            <Monitor size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onOpenShortcuts}
            title={t('Keyboard Shortcuts (?)', 'ကီးဘုတ်ဖြတ်လမ်းခလုတ်များ (?)')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px' }}
          >
            <Keyboard size={14} strokeWidth={1.75} />
            <span>?</span>
          </button>
        </div>
        <div className="pos-toolbar-meta" aria-label={t('posShortcuts')}>
          <span className="pos-key-hint">
            <kbd>F2</kbd> {t('search')}
          </span>
          <button
            className={`pos-stock-toggle${showOutOfStock ? ' active' : ''}`}
            type="button"
            aria-pressed={showOutOfStock}
            onClick={onToggleOutOfStock}
          >
            {showOutOfStock ? t('hideUnavailable') : t('showUnavailable')}
          </button>
        </div>
      </div>

      {/* Shift Banner */}
      <div
        className={`pos-shift-banner${
          hasOpenShift === true ? ' is-open' : hasOpenShift === false ? ' is-closed' : ''
        }`}
      >
        <span className="pos-shift-dot" aria-hidden="true" />
        {hasOpenShift === true && <span>{t('cashShiftOpen')}</span>}
        {hasOpenShift === false && (
          <>
            <span>{t('cashShiftRequired')}</span>
            <button type="button" onClick={onOpenShifts}>
              {t('openShift')}
            </button>
          </>
        )}
        {hasOpenShift === null && <span>{t('checkingShift')}</span>}
      </div>

      {/* Category Filters */}
      <div className="pos-categories" role="tablist" aria-label={t('productCategories')}>
        <button
          className={`pos-category-btn ${selectedCategory === null ? 'active' : ''}`}
          onClick={() => onSelectCategory(null)}
          type="button"
          role="tab"
          aria-selected={selectedCategory === null}
        >
          {t('all')}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            className={`pos-category-btn ${selectedCategory === cat.id ? 'active' : ''}`}
            onClick={() => onSelectCategory(selectedCategory === cat.id ? null : cat.id)}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat.id}
          >
            {language === 'mm' && cat.nameMm ? cat.nameMm : cat.name}
          </button>
        ))}
      </div>
      {/* Direct Bluetooth Thermal Printer Modal (accessible to Cashiers & Managers directly from POS) */}
      {showBtModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowBtModal(false)}
          style={{ zIndex: 1200 }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={t('Direct Bluetooth Thermal Printer', 'Bluetooth အပူပရင်တာ တိုက်ရိုက်ချိတ်ဆက်မှု')}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 620, width: '94vw' }}
          >
            <div className="modal-header">
              <span
                className="modal-title"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                {btStatus === 'connected' ? (
                  <BluetoothConnected size={18} strokeWidth={1.75} style={{ color: 'var(--success)' }} />
                ) : (
                  <Bluetooth size={18} strokeWidth={1.75} />
                )}
                {t('Direct Bluetooth Thermal Printer', 'Bluetooth အပူပရင်တာ တိုက်ရိုက်ချိတ်ဆက်မှု')}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setShowBtModal(false)}
                aria-label={t('close')}
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: '78vh', overflowY: 'auto' }}>
              <BluetoothPrinterSection compact />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
