/**
 * Direct Web Bluetooth (BLE) ESC/POS Thermal Printer Engine.
 *
 * Pure protocol helpers (monochrome raster conversion, GS v 0 band encoding,
 * chunk splitting, printer config resolution) are side-effect free and
 * unit-tested without browser/hardware dependencies.
 *
 * Real-world hardware reliability notes:
 * - Uses `acceptAllDevices: true` + comprehensive `optionalServices` because
 *   many budget 58mm/80mm BLE printers omit service UUIDs from advertisements.
 * - Sends monochrome raster graphics in 24-row `GS v 0` bands with inter-band
 *   pacing so printers with small 2–4KB RX buffers never drop or corrupt lines.
 * - Automatically steps down BLE write chunk size to 20 bytes if a printer
 *   rejects larger MTU packets.
 */

export type BluetoothPaperWidth = '58mm' | '80mm';
export type BluetoothPrintSpeed = 'fast' | 'balanced' | 'safe';

export interface BluetoothPrinterConfig {
  paperWidth: BluetoothPaperWidth;
  /** Luminance threshold (100–220). Higher values produce darker thermal ink. */
  densityThreshold: number;
  speed: BluetoothPrintSpeed;
  autoCut: boolean;
  openCashDrawer: boolean;
  feedLines: number;
  autoPrintAfterSale: boolean;
}

export const DEFAULT_BLUETOOTH_PRINTER_CONFIG: BluetoothPrinterConfig = {
  paperWidth: '80mm',
  densityThreshold: 165,
  speed: 'balanced',
  autoCut: true,
  openCashDrawer: false,
  feedLines: 4,
  autoPrintAfterSale: false,
};

export interface BluetoothSpeedProfile {
  chunkSize: number;
  chunkDelayMs: number;
  bandDelayMs: number;
  bandHeight: number;
}

export function getBluetoothSpeedProfile(speed: BluetoothPrintSpeed): BluetoothSpeedProfile {
  switch (speed) {
    case 'fast':
      return { chunkSize: 180, chunkDelayMs: 8, bandDelayMs: 18, bandHeight: 32 };
    case 'safe':
      return { chunkSize: 20, chunkDelayMs: 28, bandDelayMs: 55, bandHeight: 16 };
    case 'balanced':
    default:
      return { chunkSize: 100, chunkDelayMs: 16, bandDelayMs: 32, bandHeight: 24 };
  }
}

/**
 * Standard 203-DPI thermal head printable dot widths.
 * 58mm roll (~48mm printhead) = 384 dots (48 bytes/row).
 * 80mm roll (~72mm printhead) = 576 dots (72 bytes/row).
 */
export function getPaperDotsWidth(paperWidth: BluetoothPaperWidth): number {
  return paperWidth === '58mm' ? 384 : 576;
}

/**
 * Known BLE GATT Service UUIDs used by real-world ESC/POS thermal printers
 * (Xprinter, Gprinter, Rongta, Munbyn, Goojprt, ZJiang, MPT-II, Star, Epson, Bixolon, Sunmi).
 */
export const KNOWN_BLE_PRINTER_SERVICE_UUIDS: readonly string[] = [
  '000018f0-0000-1000-8000-00805f9b34fb', // Common China ESC/POS BLE (Xprinter / Gprinter / Rongta / Munbyn)
  '0000ff00-0000-1000-8000-00805f9b34fb', // ZJiang / MPT-II / POS-58 BLE
  '0000ffe0-0000-1000-8000-00805f9b34fb', // HM-10 / JDY / CC2541 BLE UART
  '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC / Microchip Transparent UART (Star / Epson / Bixolon / Citizen)
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // Generic POS Dual-Mode BLE UART
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e', // Nordic UART Service (NUS)
  '0000fee7-0000-1000-8000-00805f9b34fb', // Mini BLE Thermal Printers
  '0000ae30-0000-1000-8000-00805f9b34fb', // Pocket / Cat / Mini ESC/POS BLE
];

/** Priority write characteristic UUID prefixes used by thermal printers. */
export const PREFERRED_WRITE_CHARACTERISTIC_UUIDS: readonly string[] = [
  '00002af1-0000-1000-8000-00805f9b34fb',
  '0000ff02-0000-1000-8000-00805f9b34fb',
  '49535343-8841-43f4-a8d4-ecbe34729bb3',
  'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
  '0000ffe1-0000-1000-8000-00805f9b34fb',
  '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
  '0000ae01-0000-1000-8000-00805f9b34fb',
  '0000fec7-0000-1000-8000-00805f9b34fb',
];

const EXCLUDED_STANDARD_SERVICE_PREFIXES = [
  '00001800', // Generic Access
  '00001801', // Generic Attribute
  '0000180a', // Device Information
  '0000180f', // Battery Service
];

export interface MonochromeRaster {
  width: number;
  height: number;
  bytesPerRow: number;
  data: Uint8Array;
}

/**
 * Convert an RGBA pixel buffer (e.g. from Canvas ImageData) into packed
 * 1-bit monochrome thermal raster bytes (MSB first, 1 = black dot, 0 = white).
 * Transparent pixels are composited against white paper before thresholding.
 */
export function rgbaToMonochromeRaster(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  threshold = 165
): MonochromeRaster {
  const safeWidth = Math.max(0, Math.floor(width));
  const safeHeight = Math.max(0, Math.floor(height));
  const safeThreshold = Math.max(40, Math.min(240, Math.round(threshold)));
  const bytesPerRow = Math.ceil(safeWidth / 8);
  const data = new Uint8Array(bytesPerRow * safeHeight);

  for (let y = 0; y < safeHeight; y++) {
    const rowByteOffset = y * bytesPerRow;
    const rowPixelOffset = y * safeWidth * 4;

    for (let x = 0; x < safeWidth; x++) {
      const idx = rowPixelOffset + x * 4;
      const alpha = rgba[idx + 3] / 255;

      // Composite onto white paper (#FFFFFF)
      const r = rgba[idx] * alpha + 255 * (1 - alpha);
      const g = rgba[idx + 1] * alpha + 255 * (1 - alpha);
      const b = rgba[idx + 2] * alpha + 255 * (1 - alpha);

      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
      if (luminance < safeThreshold) {
        data[rowByteOffset + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
  }

  return { width: safeWidth, height: safeHeight, bytesPerRow, data };
}

/**
 * Encode a single raster band using standard ESC/POS `GS v 0` (Print Raster Bit Image):
 * `1D 76 30 m xL xH yL yH d1...dk` (m = 0 normal mode).
 */
export function encodeEscPosRasterBand(
  bandData: Uint8Array,
  bytesPerRow: number,
  bandHeight: number
): Uint8Array {
  const xL = bytesPerRow & 0xff;
  const xH = (bytesPerRow >> 8) & 0xff;
  const yL = bandHeight & 0xff;
  const yH = (bandHeight >> 8) & 0xff;

  const expectedLength = bytesPerRow * bandHeight;
  const payloadLength = Math.min(bandData.length, expectedLength);

  const out = new Uint8Array(8 + expectedLength);
  out[0] = 0x1d; // GS
  out[1] = 0x76; // v
  out[2] = 0x30; // 0
  out[3] = 0x00; // Normal mode (203x203 DPI)
  out[4] = xL;
  out[5] = xH;
  out[6] = yL;
  out[7] = yH;
  out.set(bandData.subarray(0, payloadLength), 8);
  return out;
}

export interface EscPosJobOptions {
  bandHeight?: number;
  feedLines?: number;
  autoCut?: boolean;
  openCashDrawer?: boolean;
}

/**
 * Build an ordered list of ESC/POS command segments for a full raster print job:
 * 1. Printer init (`ESC @`) + center alignment (`ESC a 1`)
 * 2. N raster strip commands (`GS v 0`, `bandHeight` rows each)
 * 3. Feed lines (`ESC d n`) + optional Partial Cut (`GS V 66 0`) + optional Cash Drawer (`ESC p`)
 */
export function buildEscPosJobSegments(
  raster: MonochromeRaster,
  options: EscPosJobOptions = {}
): Uint8Array[] {
  const bandHeight = Math.max(8, Math.min(64, Math.floor(options.bandHeight ?? 24)));
  const feedLines = Math.max(0, Math.min(10, Math.floor(options.feedLines ?? 4)));
  const autoCut = options.autoCut ?? true;
  const openCashDrawer = options.openCashDrawer ?? false;

  const segments: Uint8Array[] = [];

  // Initialize printer + center alignment
  segments.push(new Uint8Array([0x1b, 0x40, 0x1b, 0x61, 0x01]));

  // Emit raster graphics in vertical strips so cheap printers never overflow RAM
  if (raster.bytesPerRow > 0 && raster.height > 0) {
    for (let y = 0; y < raster.height; y += bandHeight) {
      const currentBandHeight = Math.min(bandHeight, raster.height - y);
      const startByte = y * raster.bytesPerRow;
      const endByte = (y + currentBandHeight) * raster.bytesPerRow;
      const slice = raster.data.subarray(startByte, endByte);
      segments.push(encodeEscPosRasterBand(slice, raster.bytesPerRow, currentBandHeight));
    }
  }

  // Footer commands: paper feed, optional auto-cut, optional cash drawer kick
  const footerBytes: number[] = [];
  if (feedLines > 0) {
    footerBytes.push(0x1b, 0x64, feedLines); // ESC d n (feed n lines)
  }
  if (autoCut) {
    footerBytes.push(0x1d, 0x56, 0x42, 0x00); // GS V 66 0 (feed & partial cut)
  }
  if (openCashDrawer) {
    footerBytes.push(0x1b, 0x70, 0x00, 0x19, 0xfa); // ESC p 0 25 250 (kick pin 2 drawer)
  }
  if (footerBytes.length > 0) {
    segments.push(new Uint8Array(footerBytes));
  }

  return segments;
}

/** Split a byte payload into BLE-safe chunks (minimum 20 bytes). */
export function splitBytesIntoChunks(bytes: Uint8Array, chunkSize: number): Uint8Array[] {
  const safeSize = Math.max(20, Math.floor(chunkSize));
  const chunks: Uint8Array[] = [];
  for (let offset = 0; offset < bytes.length; offset += safeSize) {
    chunks.push(bytes.subarray(offset, Math.min(offset + safeSize, bytes.length)));
  }
  return chunks;
}

// ============================================================================
// Strictly typed Web Bluetooth API surface (avoids external @types & zero `any`)
// ============================================================================

interface WebBluetoothCharacteristicProperties {
  readonly write: boolean;
  readonly writeWithoutResponse: boolean;
}

interface WebBluetoothRemoteGATTCharacteristic {
  readonly uuid: string;
  readonly properties: WebBluetoothCharacteristicProperties;
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  writeValueWithResponse?: (value: BufferSource) => Promise<void>;
  writeValue?: (value: BufferSource) => Promise<void>;
}

interface WebBluetoothRemoteGATTService {
  readonly uuid: string;
  getCharacteristics(): Promise<WebBluetoothRemoteGATTCharacteristic[]>;
}

interface WebBluetoothRemoteGATTServer {
  readonly connected: boolean;
  connect(): Promise<WebBluetoothRemoteGATTServer>;
  disconnect(): void;
  getPrimaryServices(): Promise<WebBluetoothRemoteGATTService[]>;
  getPrimaryService(service: string): Promise<WebBluetoothRemoteGATTService>;
}

interface WebBluetoothDevice {
  readonly id: string;
  readonly name?: string;
  readonly gatt?: WebBluetoothRemoteGATTServer;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

interface WebBluetoothApi {
  requestDevice(options: {
    acceptAllDevices?: boolean;
    optionalServices?: readonly string[];
  }): Promise<WebBluetoothDevice>;
  getDevices?: () => Promise<WebBluetoothDevice[]>;
}

function getWebBluetoothApi(): WebBluetoothApi | null {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  if (!window.isSecureContext) return null;
  const nav = navigator as Navigator & { bluetooth?: WebBluetoothApi };
  if (!nav.bluetooth || typeof nav.bluetooth.requestDevice !== 'function') return null;
  return nav.bluetooth;
}

/** Returns true when the current browser/context supports Direct Web Bluetooth printing. */
export function isWebBluetoothSupported(): boolean {
  return getWebBluetoothApi() !== null;
}

// ============================================================================
// Live Singleton BLE Connection & Print Transport
// ============================================================================

export interface ConnectedBluetoothPrinterInfo {
  id: string;
  name: string;
  serviceUuid: string;
  characteristicUuid: string;
  writeMode: 'withoutResponse' | 'withResponse';
}

type DisconnectListener = () => void;

let activeDevice: WebBluetoothDevice | null = null;
let activeCharacteristic: WebBluetoothRemoteGATTCharacteristic | null = null;
let activePrinterInfo: ConnectedBluetoothPrinterInfo | null = null;
let activeDisconnectHandler: (() => void) | null = null;
let isPrintingLock = false;
const disconnectListeners = new Set<DisconnectListener>();

export function onBluetoothPrinterDisconnected(listener: DisconnectListener): () => void {
  disconnectListeners.add(listener);
  return () => {
    disconnectListeners.delete(listener);
  };
}

export function getActiveBluetoothPrinterInfo(): ConnectedBluetoothPrinterInfo | null {
  if (!activeDevice?.gatt?.connected || !activeCharacteristic || !activePrinterInfo) {
    return null;
  }
  return activePrinterInfo;
}

function isExcludedStandardService(uuid: string): boolean {
  const normalized = uuid.toLowerCase();
  return EXCLUDED_STANDARD_SERVICE_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

interface DiscoveredWriteEndpoint {
  serviceUuid: string;
  characteristic: WebBluetoothRemoteGATTCharacteristic;
  writeMode: 'withoutResponse' | 'withResponse';
  priority: number;
}

async function discoverWritableCharacteristic(
  server: WebBluetoothRemoteGATTServer
): Promise<DiscoveredWriteEndpoint | null> {
  const discoveredServices = new Map<string, WebBluetoothRemoteGATTService>();

  try {
    const primaryServices = await server.getPrimaryServices();
    for (const svc of primaryServices) {
      discoveredServices.set(svc.uuid.toLowerCase(), svc);
    }
  } catch {
    // Some Android/Windows BLE stacks reject getPrimaryServices(); fall back to probing known UUIDs
  }

  for (const serviceUuid of KNOWN_BLE_PRINTER_SERVICE_UUIDS) {
    if (discoveredServices.has(serviceUuid)) continue;
    try {
      const svc = await server.getPrimaryService(serviceUuid);
      discoveredServices.set(svc.uuid.toLowerCase(), svc);
    } catch {
      // Service not offered by this printer — continue probing
    }
  }

  const candidates: DiscoveredWriteEndpoint[] = [];

  for (const [serviceUuid, service] of discoveredServices.entries()) {
    if (isExcludedStandardService(serviceUuid)) continue;
    try {
      const characteristics = await service.getCharacteristics();
      for (const char of characteristics) {
        const canWriteWithoutResp = Boolean(char.properties?.writeWithoutResponse);
        const canWriteWithResp = Boolean(char.properties?.write);
        if (!canWriteWithoutResp && !canWriteWithResp) continue;

        const charUuid = char.uuid.toLowerCase();
        const preferredIdx = PREFERRED_WRITE_CHARACTERISTIC_UUIDS.indexOf(charUuid);
        const knownServiceIdx = KNOWN_BLE_PRINTER_SERVICE_UUIDS.indexOf(serviceUuid);

        // Lower priority number = better match
        let priority = 100;
        if (preferredIdx >= 0) {
          priority = preferredIdx;
        } else if (knownServiceIdx >= 0) {
          priority = 20 + knownServiceIdx;
        }
        // Slight preference for writeWithoutResponse to avoid slow BLE ACK stalls
        if (!canWriteWithoutResp) {
          priority += 5;
        }

        candidates.push({
          serviceUuid,
          characteristic: char,
          writeMode: canWriteWithoutResp ? 'withoutResponse' : 'withResponse',
          priority,
        });
      }
    } catch {
      // Skip unreadable service
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  return candidates[0] ?? null;
}

function clearLiveHandle(notifyListeners: boolean) {
  if (activeDevice && activeDisconnectHandler) {
    activeDevice.removeEventListener('gattserverdisconnected', activeDisconnectHandler);
  }
  activeDevice = null;
  activeCharacteristic = null;
  activePrinterInfo = null;
  activeDisconnectHandler = null;
  if (notifyListeners) {
    disconnectListeners.forEach((fn) => fn());
  }
}

async function attachAndBindDevice(device: WebBluetoothDevice): Promise<ConnectedBluetoothPrinterInfo> {
  if (!device.gatt) {
    throw new Error('Selected Bluetooth device does not expose a GATT thermal printer interface.');
  }

  const server = device.gatt.connected ? device.gatt : await device.gatt.connect();
  const endpoint = await discoverWritableCharacteristic(server);
  if (!endpoint) {
    try {
      server.disconnect();
    } catch {
      // Ignore cleanup disconnect failure
    }
    throw new Error(
      'No writable ESC/POS Bluetooth characteristic found on this device. Please ensure it is a BLE 4.0+ thermal printer.'
    );
  }

  if (activeDevice && activeDevice !== device) {
    disconnectBluetoothPrinter();
  } else if (activeDevice && activeDisconnectHandler) {
    activeDevice.removeEventListener('gattserverdisconnected', activeDisconnectHandler);
  }

  const onDisconnected = () => {
    activeCharacteristic = null;
    disconnectListeners.forEach((fn) => fn());
  };
  device.addEventListener('gattserverdisconnected', onDisconnected);

  const info: ConnectedBluetoothPrinterInfo = {
    id: device.id,
    name: device.name?.trim() || 'Bluetooth Thermal Printer',
    serviceUuid: endpoint.serviceUuid,
    characteristicUuid: endpoint.characteristic.uuid.toLowerCase(),
    writeMode: endpoint.writeMode,
  };

  activeDevice = device;
  activeCharacteristic = endpoint.characteristic;
  activePrinterInfo = info;
  activeDisconnectHandler = onDisconnected;

  return info;
}

/**
 * Prompt the user to choose a BLE thermal printer and establish a GATT connection.
 */
export async function connectBluetoothPrinter(): Promise<ConnectedBluetoothPrinterInfo> {
  const bluetooth = getWebBluetoothApi();
  if (!bluetooth) {
    throw new Error(
      'Web Bluetooth is not supported in this browser. Use Chrome or Edge on Android, Windows, or macOS (HTTPS).'
    );
  }

  const device = await bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: KNOWN_BLE_PRINTER_SERVICE_UUIDS,
  });

  return attachAndBindDevice(device);
}

/**
 * Attempt silent reconnection to a previously authorized device (when browser supports getDevices).
 * Returns null if silent reconnect is unavailable or fails.
 */
export async function tryReconnectKnownBluetoothPrinter(
  preferredDeviceName?: string | null
): Promise<ConnectedBluetoothPrinterInfo | null> {
  if (activeDevice?.gatt?.connected && activeCharacteristic && activePrinterInfo) {
    return activePrinterInfo;
  }

  if (activeDevice) {
    try {
      return await attachAndBindDevice(activeDevice);
    } catch {
      // Fall through to getDevices()
    }
  }

  const bluetooth = getWebBluetoothApi();
  if (!bluetooth?.getDevices) return null;

  try {
    const devices = await bluetooth.getDevices();
    if (!devices || devices.length === 0) return null;

    const match = preferredDeviceName
      ? devices.find((d) => (d.name?.trim() || '') === preferredDeviceName.trim()) ?? devices[0]
      : devices[0];

    if (!match) return null;
    return await attachAndBindDevice(match);
  } catch {
    return null;
  }
}

export function disconnectBluetoothPrinter(): void {
  const dev = activeDevice;
  clearLiveHandle(true);
  try {
    if (dev?.gatt?.connected) {
      dev.gatt.disconnect();
    }
  } catch {
    // Ignore already-disconnected errors
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function writeCharacteristicChunk(
  characteristic: WebBluetoothRemoteGATTCharacteristic,
  chunk: Uint8Array,
  preferWithoutResponse: boolean
): Promise<void> {
  // Create a clean ArrayBuffer-backed copy so TypeScript BufferSource & Web Bluetooth never receive a SharedArrayBuffer view
  const copy = new Uint8Array(chunk.byteLength);
  copy.set(chunk);

  if (preferWithoutResponse && typeof characteristic.writeValueWithoutResponse === 'function') {
    await characteristic.writeValueWithoutResponse(copy);
    return;
  }
  if (typeof characteristic.writeValueWithResponse === 'function') {
    await characteristic.writeValueWithResponse(copy);
    return;
  }
  if (typeof characteristic.writeValue === 'function') {
    await characteristic.writeValue(copy);
    return;
  }
  throw new Error('Bluetooth characteristic does not implement a write method.');
}

/**
 * Stream ESC/POS command segments to the connected BLE printer with automatic
 * GATT reconnection, adaptive 20-byte MTU fallback, and progress reporting.
 */
export async function sendEscPosSegments(
  segments: Uint8Array[],
  speed: BluetoothPrintSpeed = 'balanced',
  onProgress?: (percent: number) => void
): Promise<void> {
  if (isPrintingLock) {
    throw new Error('Another Bluetooth print job is currently in progress.');
  }

  isPrintingLock = true;
  try {
    if (!activeDevice) {
      throw new Error('No Bluetooth printer connected.');
    }
    if (!activeDevice.gatt?.connected || !activeCharacteristic || !activePrinterInfo) {
      await attachAndBindDevice(activeDevice);
    }

    const characteristic = activeCharacteristic;
    const info = activePrinterInfo;
    if (!characteristic || !info) {
      throw new Error('Bluetooth printer connection could not be restored.');
    }

    const profile = getBluetoothSpeedProfile(speed);
    let activeChunkSize = profile.chunkSize;
    let preferWithoutResp = info.writeMode === 'withoutResponse';
    const canFallbackToWithResp = Boolean(characteristic.properties?.write);

    const writeChunkWithModeFallback = async (bytes: Uint8Array) => {
      try {
        await writeCharacteristicChunk(characteristic, bytes, preferWithoutResp);
      } catch (err) {
        if (preferWithoutResp && canFallbackToWithResp) {
          preferWithoutResp = false;
          await writeCharacteristicChunk(characteristic, bytes, false);
          return;
        }
        throw err;
      }
    };

    const totalBytes = segments.reduce((sum, seg) => sum + seg.byteLength, 0);
    let sentBytes = 0;

    for (let s = 0; s < segments.length; s++) {
      const segment = segments[s];
      let offset = 0;

      while (offset < segment.byteLength) {
        const end = Math.min(offset + activeChunkSize, segment.byteLength);
        const chunk = segment.subarray(offset, end);
        offset = end;

        if (activeChunkSize > 20 && chunk.byteLength > 20) {
          try {
            // Try current fast/balanced chunk size first without permanently downgrading writeWithoutResponse
            await writeCharacteristicChunk(characteristic, chunk, preferWithoutResp);
          } catch {
            // Adaptive MTU fallback: drop to 20B first while keeping fast writeWithoutResponse if supported
            activeChunkSize = 20;
            const subChunks = splitBytesIntoChunks(chunk, 20);
            for (const sub of subChunks) {
              await writeChunkWithModeFallback(sub);
              if (profile.chunkDelayMs > 0) {
                await sleep(Math.max(profile.chunkDelayMs, 20));
              }
            }
          }
        } else {
          await writeChunkWithModeFallback(chunk);
        }

        sentBytes += chunk.byteLength;
        if (onProgress && totalBytes > 0) {
          onProgress(Math.min(100, Math.round((sentBytes / totalBytes) * 100)));
        }

        if (profile.chunkDelayMs > 0) {
          await sleep(profile.chunkDelayMs);
        }
      }

      if (s < segments.length - 1 && profile.bandDelayMs > 0) {
        await sleep(profile.bandDelayMs);
      }
    }
  } finally {
    isPrintingLock = false;
  }
}
