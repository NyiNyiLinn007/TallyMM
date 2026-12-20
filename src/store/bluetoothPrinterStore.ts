'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  buildEscPosJobSegments,
  connectBluetoothPrinter,
  DEFAULT_BLUETOOTH_PRINTER_CONFIG,
  disconnectBluetoothPrinter,
  getActiveBluetoothPrinterInfo,
  getBluetoothSpeedProfile,
  isWebBluetoothSupported,
  onBluetoothPrinterDisconnected,
  sendEscPosSegments,
  tryReconnectKnownBluetoothPrinter,
  type BluetoothPaperWidth,
  type BluetoothPrinterConfig,
  type BluetoothPrintSpeed,
  type ConnectedBluetoothPrinterInfo,
} from '@/lib/bluetoothPrinter';
import { renderThermalBlocksToRaster } from '@/lib/thermalCanvas';
import type { ThermalBlock } from '@/lib/thermalDocuments';
import { saveThermalPaperSize } from '@/lib/print';

export type BluetoothConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'printing';

export interface BluetoothPrintResult {
  ok: boolean;
  cancelled?: boolean;
  error?: string;
}

interface BluetoothPrinterStoreState extends BluetoothPrinterConfig {
  /** Persisted last paired printer name (for display/reconnect hint on this device) */
  lastDeviceName: string | null;

  /** Live runtime state (never persisted to localStorage) */
  status: BluetoothConnectionStatus;
  connectedPrinter: ConnectedBluetoothPrinterInfo | null;
  printProgress: number;
  lastError: string | null;

  setPaperWidth: (width: BluetoothPaperWidth) => void;
  setDensityThreshold: (threshold: number) => void;
  setSpeed: (speed: BluetoothPrintSpeed) => void;
  setAutoCut: (enabled: boolean) => void;
  setOpenCashDrawer: (enabled: boolean) => void;
  setFeedLines: (lines: number) => void;
  setAutoPrintAfterSale: (enabled: boolean) => void;
  clearError: () => void;

  connect: () => Promise<BluetoothPrintResult>;
  disconnect: () => void;
  syncConnectionStatus: () => void;
  printBlocks: (
    blocks: ThermalBlock[] | ((printer: ConnectedBluetoothPrinterInfo) => ThermalBlock[]),
    options?: {
      paperWidth?: BluetoothPaperWidth;
      openCashDrawerOverride?: boolean;
      allowPromptIfDisconnected?: boolean;
    }
  ) => Promise<BluetoothPrintResult>;
}

let disconnectSubscriptionRegistered = false;

function isUserCancelledBluetoothError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: string; message?: string };
  if (err.name === 'NotFoundError') return true;
  const msg = (err.message || '').toLowerCase();
  return msg.includes('cancelled') || msg.includes('canceled') || msg.includes('user aborted');
}

function getFriendlyBluetoothError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Bluetooth printer communication failed.';
}

export const useBluetoothPrinterStore = create<BluetoothPrinterStoreState>()(
  persist(
    (set, get) => {
      const ensureDisconnectListener = () => {
        if (disconnectSubscriptionRegistered || typeof window === 'undefined') return;
        disconnectSubscriptionRegistered = true;
        onBluetoothPrinterDisconnected(() => {
          set({
            status: 'disconnected',
            connectedPrinter: null,
            printProgress: 0,
          });
        });
      };

      return {
        ...DEFAULT_BLUETOOTH_PRINTER_CONFIG,
        lastDeviceName: null,

        status: 'disconnected',
        connectedPrinter: null,
        printProgress: 0,
        lastError: null,

        setPaperWidth: (paperWidth) => {
          saveThermalPaperSize(paperWidth);
          set({ paperWidth });
        },

        setDensityThreshold: (threshold) =>
          set({ densityThreshold: Math.max(100, Math.min(220, Math.round(threshold))) }),

        setSpeed: (speed) => set({ speed }),
        setAutoCut: (autoCut) => set({ autoCut }),
        setOpenCashDrawer: (openCashDrawer) => set({ openCashDrawer }),
        setFeedLines: (feedLines) =>
          set({ feedLines: Math.max(0, Math.min(8, Math.round(feedLines))) }),
        setAutoPrintAfterSale: (autoPrintAfterSale) => set({ autoPrintAfterSale }),
        clearError: () => set({ lastError: null }),

        syncConnectionStatus: () => {
          ensureDisconnectListener();
          const live = getActiveBluetoothPrinterInfo();
          const currentStatus = get().status;
          if (live) {
            set({
              connectedPrinter: live,
              lastDeviceName: live.name,
              status: currentStatus === 'printing' ? 'printing' : 'connected',
            });
          } else if (currentStatus === 'connected') {
            set({ status: 'disconnected', connectedPrinter: null });
          }
        },

        connect: async () => {
          ensureDisconnectListener();
          if (!isWebBluetoothSupported()) {
            const msg =
              'Web Bluetooth is not supported in this browser. Use Chrome or Edge on Android, Windows, or macOS.';
            set({ lastError: msg, status: 'disconnected' });
            return { ok: false, error: msg };
          }

          set({ status: 'connecting', lastError: null });
          try {
            const info = await connectBluetoothPrinter();
            set({
              status: 'connected',
              connectedPrinter: info,
              lastDeviceName: info.name,
              lastError: null,
            });
            return { ok: true };
          } catch (error) {
            if (isUserCancelledBluetoothError(error)) {
              const live = getActiveBluetoothPrinterInfo();
              set({
                status: live ? 'connected' : 'disconnected',
                connectedPrinter: live,
              });
              return { ok: false, cancelled: true };
            }
            const msg = getFriendlyBluetoothError(error);
            set({
              status: 'disconnected',
              connectedPrinter: null,
              lastError: msg,
            });
            return { ok: false, error: msg };
          }
        },

        disconnect: () => {
          ensureDisconnectListener();
          disconnectBluetoothPrinter();
          set({
            status: 'disconnected',
            connectedPrinter: null,
            printProgress: 0,
            lastError: null,
          });
        },

        printBlocks: async (blocks, options = {}) => {
          ensureDisconnectListener();
          if (!isWebBluetoothSupported()) {
            const msg =
              'Web Bluetooth is not supported in this browser. Use Chrome or Edge (Android / Windows / macOS), or use standard Print with RawBT.';
            set({ lastError: msg });
            return { ok: false, error: msg };
          }

          const state = get();
          if (state.status === 'printing') {
            return { ok: false, error: 'A Bluetooth print job is already running.' };
          }

          const allowPrompt = options.allowPromptIfDisconnected ?? true;
          let live = getActiveBluetoothPrinterInfo();

          if (!live) {
            set({ status: 'connecting', lastError: null });
            live = await tryReconnectKnownBluetoothPrinter(state.lastDeviceName);
            if (live) {
              set({ connectedPrinter: live, lastDeviceName: live.name, status: 'connected' });
            } else if (allowPrompt) {
              const connectRes = await get().connect();
              if (!connectRes.ok) {
                return connectRes;
              }
              live = getActiveBluetoothPrinterInfo();
            } else {
              set({ status: 'disconnected', connectedPrinter: null });
              return { ok: false, error: 'Bluetooth printer is not connected.' };
            }
          }

          if (!live) {
            set({ status: 'disconnected', connectedPrinter: null });
            return { ok: false, error: 'Bluetooth printer is not connected.' };
          }

          const latest = get();
          const paperWidth = options.paperWidth ?? latest.paperWidth;
          const speedProfile = getBluetoothSpeedProfile(latest.speed);

          set({ status: 'printing', printProgress: 2, lastError: null });
          try {
            const resolvedBlocks = typeof blocks === 'function' ? blocks(live) : blocks;
            const raster = await renderThermalBlocksToRaster(resolvedBlocks, {
              paperWidth,
              densityThreshold: latest.densityThreshold,
            });

            const segments = buildEscPosJobSegments(raster, {
              bandHeight: speedProfile.bandHeight,
              feedLines: latest.feedLines,
              autoCut: latest.autoCut,
              openCashDrawer: options.openCashDrawerOverride ?? latest.openCashDrawer,
            });

            await sendEscPosSegments(segments, latest.speed, (pct) => {
              set({ printProgress: pct });
            });

            const afterLive = getActiveBluetoothPrinterInfo();
            set({
              status: afterLive ? 'connected' : 'disconnected',
              connectedPrinter: afterLive,
              printProgress: 0,
              lastError: null,
            });
            return { ok: true };
          } catch (error) {
            const msg = getFriendlyBluetoothError(error);
            const afterLive = getActiveBluetoothPrinterInfo();
            set({
              status: afterLive ? 'connected' : 'disconnected',
              connectedPrinter: afterLive,
              printProgress: 0,
              lastError: msg,
            });
            return { ok: false, error: msg };
          }
        },
      };
    },
    {
      name: 'tallymm-bt-printer',
      partialize: (state) => ({
        paperWidth: state.paperWidth,
        densityThreshold: state.densityThreshold,
        speed: state.speed,
        autoCut: state.autoCut,
        openCashDrawer: state.openCashDrawer,
        feedLines: state.feedLines,
        autoPrintAfterSale: state.autoPrintAfterSale,
        lastDeviceName: state.lastDeviceName,
      }),
    }
  )
);
