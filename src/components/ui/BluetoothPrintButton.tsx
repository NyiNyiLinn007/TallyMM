'use client';

import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/contexts/ToastContext';
import { useBluetoothPrinterStore } from '@/store/bluetoothPrinterStore';
import { isWebBluetoothSupported, type BluetoothPaperWidth } from '@/lib/bluetoothPrinter';
import type { ThermalBlock } from '@/lib/thermalDocuments';
import { Bluetooth, BluetoothConnected, Loader2 } from '@/components/ui/Icons';

interface BluetoothPrintButtonProps {
  /** Lazy builder called right before rasterizing so blocks reflect latest paper/settings. */
  buildBlocks: () => ThermalBlock[];
  paperWidth: BluetoothPaperWidth;
  /** Override RJ11 cash drawer kick (e.g. false for Shift Z-Report / Debt Repayment). */
  openCashDrawerOverride?: boolean;
  className?: string;
}

export function BluetoothPrintButton({
  buildBlocks,
  paperWidth,
  openCashDrawerOverride,
  className = 'btn btn-secondary',
}: BluetoothPrintButtonProps) {
  const { t } = useI18n();
  const { addToast } = useToast();
  const status = useBluetoothPrinterStore((s) => s.status);
  const connectedPrinter = useBluetoothPrinterStore((s) => s.connectedPrinter);
  const printProgress = useBluetoothPrinterStore((s) => s.printProgress);
  const syncConnectionStatus = useBluetoothPrinterStore((s) => s.syncConnectionStatus);
  const printBlocks = useBluetoothPrinterStore((s) => s.printBlocks);

  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const ok = isWebBluetoothSupported();
    setSupported(ok);
    if (ok) {
      syncConnectionStatus();
    }
  }, [syncConnectionStatus]);

  if (!supported) return null;

  const isBusy = status === 'connecting' || status === 'printing';
  const isConnected = status === 'connected' || (status === 'printing' && Boolean(connectedPrinter));

  const handleClick = async () => {
    const blocks = buildBlocks();
    const res = await printBlocks(blocks, {
      paperWidth,
      openCashDrawerOverride,
      allowPromptIfDisconnected: true,
    });
    if (res.ok) {
      addToast(
        t('Sent to Bluetooth printer', 'Bluetooth ပရင်တာသို့ ပရင့်ပို့ပြီးပါပြီ'),
        'success'
      );
    } else if (!res.cancelled && res.error) {
      addToast(res.error, 'error');
    }
  };

  return (
    <button
      type="button"
      className={className}
      onClick={handleClick}
      disabled={isBusy}
      title={
        connectedPrinter
          ? `${t('Direct Bluetooth Print', 'Bluetooth တိုက်ရိုက်ပရင့်')} — ${connectedPrinter.name}`
          : t('Connect & Print via Bluetooth', 'Bluetooth ပရင်တာချိတ်၍ တိုက်ရိုက်ပရင့်ထုတ်ရန်')
      }
      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
    >
      {isBusy ? (
        <Loader2 size={15} strokeWidth={2} className="spin" />
      ) : isConnected ? (
        <BluetoothConnected size={15} strokeWidth={1.75} style={{ color: 'var(--success)' }} />
      ) : (
        <Bluetooth size={15} strokeWidth={1.75} />
      )}
      {status === 'connecting'
        ? t('Connecting...', 'ချိတ်နေသည်...')
        : status === 'printing'
          ? `${printProgress}%`
          : t('BT Print', 'BT ပရင့်')}
    </button>
  );
}
