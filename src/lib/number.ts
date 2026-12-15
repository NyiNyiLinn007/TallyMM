/** Convert Prisma Decimal (or a numeric input) at a server/client boundary. */
export function toNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (value && typeof value === 'object' && 'toNumber' in value && typeof (value as { toNumber?: unknown }).toNumber === 'function') {
    const result = (value as { toNumber: () => number }).toNumber();
    return Number.isFinite(result) ? result : 0;
  }
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

type DecimalLike = { toNumber(): number };

export type SerializedPrisma<T> = T extends Date
  ? string
  : T extends DecimalLike
    ? number
    : T extends ReadonlyArray<infer U>
      ? Array<SerializedPrisma<U>>
      : T extends object
        ? { [K in keyof T]: SerializedPrisma<T[K]> }
        : T;

function serializeValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && 'toNumber' in value && typeof (value as { toNumber?: unknown }).toNumber === 'function') {
    return toNumber(value);
  }
  if (Array.isArray(value)) return value.map((item) => serializeValue(item));
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, serializeValue(item)])
    );
  }
  return value;
}

/** Recursively convert Prisma Decimal and Date values before crossing a JSON/RSC boundary. */
export function serializePrismaData<T>(value: T): SerializedPrisma<T> {
  return serializeValue(value) as SerializedPrisma<T>;
}

export interface ParseIntegerDraftOptions {
  min?: number;
  max?: number;
  emptyFallback?: number;
}

export interface ParsedIntegerDraft {
  display: string;
  numericValue: number;
  isEmpty: boolean;
}

function clampInteger(value: number, min?: number, max?: number): number {
  let result = Math.trunc(value);
  if (min !== undefined && result < min) result = min;
  if (max !== undefined && result > max) result = max;
  return result;
}

/**
 * Pure parser for controlled integer inputs that allows clearing the field completely
 * (no sticky "0" or sticky min while typing) and strips redundant leading zeros ("02" -> "2").
 */
export function parseIntegerInputDraft(
  raw: string,
  options: ParseIntegerDraftOptions = {}
): ParsedIntegerDraft {
  const { min = 0, max, emptyFallback } = options;
  const fallback = clampInteger(emptyFallback ?? min, min, max);
  const digits = raw.replace(/[^0-9]/g, '');

  if (digits.length === 0) {
    return {
      display: '',
      numericValue: fallback,
      isEmpty: true,
    };
  }

  const normalized = digits.replace(/^0+(?=\d)/, '');
  const parsed = Number.parseInt(normalized, 10);
  if (!Number.isFinite(parsed)) {
    return {
      display: '',
      numericValue: fallback,
      isEmpty: true,
    };
  }

  const displayNumber = max !== undefined ? Math.min(max, parsed) : parsed;
  const numericValue = clampInteger(displayNumber, min, max);

  return {
    display: String(displayNumber),
    numericValue,
    isEmpty: false,
  };
}
