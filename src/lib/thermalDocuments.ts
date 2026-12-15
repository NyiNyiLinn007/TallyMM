/**
 * Pure structured thermal document blocks & builders for Direct Web Bluetooth ESC/POS printing.
 * Deterministic and unit-testable in Node (no DOM/Canvas required).
 */
import { formatCurrency, formatDateTime, formatQuantity } from '@/lib/utils';
import type { BluetoothPaperWidth } from '@/lib/bluetoothPrinter';
import type { ReceiptData } from '@/components/pos/Receipt';
import type { DebtRepaymentReceiptData } from '@/components/customers/DebtRepaymentReceiptModal';

export type ThermalTextSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type ThermalBlock =
  | { type: 'image'; src: string; maxWidthRatio?: number; maxHeight?: number }
  | {
      type: 'text';
      text: string;
      align?: 'left' | 'center' | 'right';
      size?: ThermalTextSize;
      bold?: boolean;
    }
  | {
      type: 'kv';
      left: string;
      right: string;
      size?: ThermalTextSize;
      bold?: boolean;
      indent?: number;
    }
  | { type: 'banner'; text: string; subtext?: string }
  | { type: 'divider'; style?: 'dashed' | 'solid' | 'double' }
  | { type: 'spacer'; height?: number };

export interface ThermalShopProfile {
  businessName: string;
  businessNameMm?: string | null;
  address?: string | null;
  phone?: string | null;
  logo?: string | null;
  receiptFooter?: string | null;
}

export interface SaleReceiptThermalLabels {
  offlineBadge: string;
  invoiceNumber: string;
  date: string;
  cashier: string;
  customer: string;
  voidedBanner: string;
  refundedBanner: string;
  partiallyRefundedBanner: string;
  refundedLabel: string;
  subtotal: string;
  discount: string;
  tax: string;
  refundedAmount: string;
  netTotal: string;
  total: string;
  paymentMethod: string;
  paidAmount: string;
  creditDue: string;
  changeAmount: string;
  pointsRedeemed: string;
  pointsEarned: string;
  methodLabels: Record<string, string>;
}

function appendShopHeader(blocks: ThermalBlock[], shop: ThermalShopProfile) {
  if (shop.logo) {
    blocks.push({ type: 'image', src: shop.logo, maxWidthRatio: 0.45, maxHeight: 96 });
    blocks.push({ type: 'spacer', height: 6 });
  }
  const primaryName = shop.businessName?.trim() || 'TallyMM';
  blocks.push({ type: 'text', text: primaryName, align: 'center', size: 'xl', bold: true });
  if (shop.businessNameMm && shop.businessNameMm.trim() !== primaryName) {
    blocks.push({ type: 'text', text: shop.businessNameMm.trim(), align: 'center', size: 'sm' });
  }
  if (shop.address?.trim()) {
    blocks.push({ type: 'text', text: shop.address.trim(), align: 'center', size: 'xs' });
  }
  if (shop.phone?.trim()) {
    blocks.push({ type: 'text', text: `Tel: ${shop.phone.trim()}`, align: 'center', size: 'xs' });
  }
}

export function buildSaleReceiptThermalBlocks(
  data: ReceiptData,
  shop: ThermalShopProfile,
  labels: SaleReceiptThermalLabels
): ThermalBlock[] {
  const blocks: ThermalBlock[] = [];
  const getMethod = (m: string) => labels.methodLabels[m] || m;

  appendShopHeader(blocks, shop);

  if (data.isOfflineQueued) {
    blocks.push({ type: 'spacer', height: 6 });
    blocks.push({ type: 'banner', text: labels.offlineBadge });
  }

  blocks.push({ type: 'divider', style: 'double' });

  blocks.push({ type: 'kv', left: `${labels.invoiceNumber}:`, right: data.invoiceNumber, size: 'sm', bold: true });
  blocks.push({ type: 'kv', left: `${labels.date}:`, right: formatDateTime(data.createdAt), size: 'sm' });
  blocks.push({ type: 'kv', left: `${labels.cashier}:`, right: data.cashierName, size: 'sm' });
  if (data.customerName) {
    blocks.push({ type: 'kv', left: `${labels.customer}:`, right: data.customerName, size: 'sm' });
  }

  blocks.push({ type: 'divider', style: 'dashed' });

  if (data.status && data.status !== 'COMPLETED') {
    const statusText =
      data.status === 'VOIDED'
        ? labels.voidedBanner
        : data.status === 'REFUNDED'
          ? labels.refundedBanner
          : labels.partiallyRefundedBanner;
    blocks.push({ type: 'banner', text: statusText });
    blocks.push({ type: 'spacer', height: 4 });
  }

  for (const item of data.items) {
    blocks.push({ type: 'text', text: item.name, align: 'left', size: 'sm', bold: true });
    const qtyExpr = `${formatQuantity(item.quantity)}${item.unit ? ` ${item.unit}` : ''} × ${formatCurrency(item.unitPrice)}${
      item.discount && item.discount > 0 ? ` (−${formatCurrency(item.discount)})` : ''
    }`;
    blocks.push({ type: 'kv', left: qtyExpr, right: formatCurrency(item.total), size: 'xs' });
    if ((item.refundedQuantity ?? 0) > 0) {
      blocks.push({
        type: 'text',
        text: `${labels.refundedLabel}: ${formatQuantity(item.refundedQuantity!)} ${item.unit || ''}`.trim(),
        align: 'left',
        size: 'xs',
      });
    }
    blocks.push({ type: 'spacer', height: 4 });
  }

  blocks.push({ type: 'divider', style: 'dashed' });

  blocks.push({ type: 'kv', left: labels.subtotal, right: formatCurrency(data.subtotal), size: 'sm' });
  if (data.discountAmount > 0) {
    blocks.push({ type: 'kv', left: labels.discount, right: `−${formatCurrency(data.discountAmount)}`, size: 'sm' });
  }
  if (data.taxAmount > 0) {
    blocks.push({ type: 'kv', left: labels.tax, right: formatCurrency(data.taxAmount), size: 'sm' });
  }
  if (
    data.status === 'PARTIALLY_REFUNDED' &&
    data.subtotal - data.discountAmount + data.taxAmount > data.totalAmount
  ) {
    const refundedAmt = data.subtotal - data.discountAmount + data.taxAmount - data.totalAmount;
    blocks.push({ type: 'kv', left: labels.refundedAmount, right: `−${formatCurrency(refundedAmt)}`, size: 'sm' });
  }

  blocks.push({ type: 'divider', style: 'solid' });
  blocks.push({
    type: 'kv',
    left: data.status === 'PARTIALLY_REFUNDED' ? labels.netTotal : labels.total,
    right: formatCurrency(data.totalAmount),
    size: 'lg',
    bold: true,
  });

  blocks.push({ type: 'divider', style: 'dashed' });

  blocks.push({
    type: 'kv',
    left: labels.paymentMethod,
    right: getMethod(data.paymentMethod),
    size: 'sm',
  });
  if (data.payments && data.payments.length > 1) {
    for (const leg of data.payments) {
      blocks.push({
        type: 'kv',
        left: `${getMethod(leg.method)}${leg.reference ? ` (${leg.reference})` : ''}`,
        right: formatCurrency(leg.amount),
        size: 'xs',
        indent: 12,
      });
    }
  }
  blocks.push({ type: 'kv', left: labels.paidAmount, right: formatCurrency(data.paidAmount), size: 'sm' });
  if ((data.dueAmount ?? 0) > 0) {
    blocks.push({
      type: 'kv',
      left: labels.creditDue,
      right: formatCurrency(data.dueAmount ?? 0),
      size: 'sm',
      bold: true,
    });
  }
  if (data.changeAmount > 0) {
    blocks.push({
      type: 'kv',
      left: labels.changeAmount,
      right: formatCurrency(data.changeAmount),
      size: 'sm',
      bold: true,
    });
  }
  if ((data.pointsRedeemed ?? 0) > 0) {
    blocks.push({
      type: 'kv',
      left: `${labels.pointsRedeemed}:`,
      right: `−${data.pointsRedeemed} pts`,
      size: 'xs',
    });
  }
  if ((data.pointsEarned ?? 0) > 0) {
    blocks.push({
      type: 'kv',
      left: `${labels.pointsEarned}:`,
      right: `+${data.pointsEarned} pts`,
      size: 'xs',
    });
  }

  blocks.push({ type: 'divider', style: 'double' });
  if (shop.receiptFooter?.trim()) {
    for (const line of shop.receiptFooter.trim().split(/\r?\n/)) {
      blocks.push({ type: 'text', text: line, align: 'center', size: 'sm' });
    }
  } else {
    blocks.push({ type: 'text', text: 'Thank you!', align: 'center', size: 'md', bold: true });
    blocks.push({ type: 'text', text: 'ကျေးဇူးတင်ပါသည်!', align: 'center', size: 'sm' });
  }

  return blocks;
}

export interface ShiftThermalInput {
  status: string;
  user: { name: string };
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  expectedCash: number;
  actualCash: number | null;
  variance: number | null;
  notes: string | null;
  summary?: {
    cashSales: number;
    paidIn: number;
    paidOut: number;
    refunds: number;
    movementCount: number;
  };
}

export interface ShiftReportThermalLabels {
  zReportTitle: string;
  xReportTitle: string;
  cashier: string;
  opened: string;
  closed: string;
  active: string;
  transactions: string;
  openingCash: string;
  cashSales: string;
  paidIn: string;
  paidOut: string;
  refunds: string;
  expectedCash: string;
  actualCash: string;
  variance: string;
  balanced: string;
  notes: string;
  signature: string;
}

export function buildShiftReportThermalBlocks(
  shift: ShiftThermalInput,
  shop: ThermalShopProfile,
  labels: ShiftReportThermalLabels
): ThermalBlock[] {
  const blocks: ThermalBlock[] = [];
  appendShopHeader(blocks, { ...shop, logo: null });

  blocks.push({ type: 'spacer', height: 6 });
  blocks.push({
    type: 'banner',
    text: shift.status === 'CLOSED' ? labels.zReportTitle : labels.xReportTitle,
  });

  blocks.push({ type: 'divider', style: 'dashed' });

  blocks.push({ type: 'kv', left: `${labels.cashier}:`, right: shift.user.name, size: 'sm', bold: true });
  blocks.push({ type: 'kv', left: `${labels.opened}:`, right: formatDateTime(shift.openedAt), size: 'xs' });
  blocks.push({
    type: 'kv',
    left: `${labels.closed}:`,
    right: shift.closedAt ? formatDateTime(shift.closedAt) : labels.active,
    size: 'xs',
  });
  blocks.push({
    type: 'kv',
    left: `${labels.transactions}:`,
    right: String(shift.summary?.movementCount ?? 0),
    size: 'sm',
  });

  blocks.push({ type: 'divider', style: 'dashed' });

  blocks.push({ type: 'kv', left: labels.openingCash, right: formatCurrency(shift.openingCash), size: 'sm' });
  blocks.push({
    type: 'kv',
    left: `+ ${labels.cashSales}`,
    right: formatCurrency(shift.summary?.cashSales ?? 0),
    size: 'sm',
  });
  blocks.push({
    type: 'kv',
    left: `+ ${labels.paidIn}`,
    right: formatCurrency(shift.summary?.paidIn ?? 0),
    size: 'sm',
  });
  blocks.push({
    type: 'kv',
    left: `− ${labels.paidOut}`,
    right: formatCurrency(shift.summary?.paidOut ?? 0),
    size: 'sm',
  });
  blocks.push({
    type: 'kv',
    left: `− ${labels.refunds}`,
    right: formatCurrency(shift.summary?.refunds ?? 0),
    size: 'sm',
  });

  blocks.push({ type: 'divider', style: 'solid' });
  blocks.push({
    type: 'kv',
    left: labels.expectedCash,
    right: formatCurrency(shift.expectedCash),
    size: 'md',
    bold: true,
  });

  if (shift.actualCash !== null) {
    blocks.push({
      type: 'kv',
      left: labels.actualCash,
      right: formatCurrency(shift.actualCash),
      size: 'sm',
      bold: true,
    });
    const varianceStr =
      shift.variance === 0
        ? labels.balanced
        : `${(shift.variance ?? 0) > 0 ? '+' : ''}${formatCurrency(shift.variance ?? 0)}`;
    blocks.push({ type: 'kv', left: labels.variance, right: varianceStr, size: 'sm', bold: true });
  }

  if (shift.notes?.trim()) {
    blocks.push({ type: 'divider', style: 'dashed' });
    blocks.push({ type: 'text', text: `${labels.notes}: ${shift.notes.trim()}`, size: 'xs' });
  }

  blocks.push({ type: 'divider', style: 'dashed' });
  blocks.push({ type: 'spacer', height: 24 });
  blocks.push({ type: 'text', text: '__________________________', align: 'center', size: 'xs' });
  blocks.push({ type: 'text', text: labels.signature, align: 'center', size: 'xs' });

  return blocks;
}

export interface DebtRepaymentThermalLabels {
  methodLabel: string;
}

export function buildDebtRepaymentThermalBlocks(
  data: DebtRepaymentReceiptData,
  shop: ThermalShopProfile,
  labels: DebtRepaymentThermalLabels
): ThermalBlock[] {
  const blocks: ThermalBlock[] = [];
  appendShopHeader(blocks, shop);

  blocks.push({ type: 'spacer', height: 6 });
  blocks.push({
    type: 'banner',
    text: 'DEBT REPAYMENT RECEIPT',
    subtext: 'အကြွေးဆပ်ပြေစာ',
  });

  blocks.push({ type: 'spacer', height: 4 });
  blocks.push({
    type: 'kv',
    left: 'Receipt #:',
    right: data.paymentId.slice(-8).toUpperCase(),
    size: 'sm',
    bold: true,
  });
  blocks.push({ type: 'kv', left: 'Date:', right: formatDateTime(data.paidAt), size: 'xs' });
  blocks.push({ type: 'kv', left: 'Customer:', right: data.customerName, size: 'sm', bold: true });
  if (data.customerPhone) {
    blocks.push({ type: 'kv', left: 'Phone:', right: data.customerPhone, size: 'xs' });
  }
  blocks.push({ type: 'kv', left: 'Received By:', right: data.receivedBy, size: 'xs' });

  blocks.push({ type: 'divider', style: 'dashed' });
  blocks.push({
    type: 'kv',
    left: 'Previous Debt (ယခင်ကြွေး):',
    right: formatCurrency(data.previousBalance),
    size: 'sm',
  });
  blocks.push({
    type: 'kv',
    left: 'Amount Paid (ပေးဆပ်ငွေ):',
    right: `-${formatCurrency(data.paidAmount)}`,
    size: 'md',
    bold: true,
  });
  blocks.push({ type: 'divider', style: 'solid' });
  blocks.push({
    type: 'kv',
    left: 'Remaining (လက်ကျန်):',
    right: formatCurrency(data.newCreditBalance),
    size: 'md',
    bold: true,
  });

  blocks.push({ type: 'divider', style: 'dashed' });
  blocks.push({ type: 'kv', left: 'Method:', right: labels.methodLabel, size: 'sm' });
  if (data.reference) {
    blocks.push({ type: 'kv', left: 'Ref:', right: data.reference, size: 'xs' });
  }
  if (data.notes) {
    blocks.push({ type: 'text', text: `Note: ${data.notes}`, size: 'xs' });
  }

  blocks.push({ type: 'divider', style: 'double' });
  const footerText = shop.receiptFooter?.trim() || 'Thank you! / ကျေးဇူးတင်ပါသည်!';
  for (const line of footerText.split(/\r?\n/)) {
    blocks.push({ type: 'text', text: line, align: 'center', size: 'xs' });
  }

  return blocks;
}

export function buildPrinterTestThermalBlocks(info: {
  shopName: string;
  shopNameMm?: string | null;
  printerName: string;
  paperWidth: BluetoothPaperWidth;
  timestamp: string;
}): ThermalBlock[] {
  const blocks: ThermalBlock[] = [
    { type: 'text', text: info.shopName || 'TallyMM', align: 'center', size: 'xl', bold: true },
  ];
  if (info.shopNameMm && info.shopNameMm.trim() !== (info.shopName || 'TallyMM').trim()) {
    blocks.push({ type: 'text', text: info.shopNameMm.trim(), align: 'center', size: 'sm' });
  }
  blocks.push(
    { type: 'spacer', height: 4 },
    { type: 'banner', text: 'BLUETOOTH TEST PRINT', subtext: 'Bluetooth ပရင်တာ စမ်းသပ်ချက်' },
    { type: 'divider', style: 'dashed' },
    { type: 'kv', left: 'Printer:', right: info.printerName, size: 'sm', bold: true },
    { type: 'kv', left: 'Paper Width:', right: `${info.paperWidth} (${info.paperWidth === '58mm' ? '384' : '576'} dots)`, size: 'sm' },
    { type: 'kv', left: 'Date:', right: info.timestamp, size: 'xs' },
    { type: 'divider', style: 'dashed' },
    { type: 'text', text: 'Myanmar Unicode Test (မြန်မာစာ စစ်ဆေးမှု)', align: 'center', size: 'sm', bold: true },
    { type: 'kv', left: 'မင်္ဂလာပါ — ဆန် ၁ ပြည် × 2', right: 'K 12,000', size: 'sm' },
    { type: 'kv', left: 'စုစုပေါင်း (Total)', right: 'K 12,000', size: 'md', bold: true },
    { type: 'divider', style: 'double' },
    { type: 'text', text: 'TallyMM Direct Bluetooth Ready', align: 'center', size: 'sm', bold: true },
    { type: 'text', text: 'ကျေးဇူးတင်ပါသည်!', align: 'center', size: 'sm' }
  );
  return blocks;
}
