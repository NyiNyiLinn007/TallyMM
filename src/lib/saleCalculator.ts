/**
 * Shared MMK (Myanmar Kyat) integer pricing calculator (0 decimals, Math.round).
 * Used identically by POS Cart, PaymentModal, Quotations, and SaleService
 * so client previews and server-side checkout totals match to the exact Kyat.
 */

export function roundMmk(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(value);
  return rounded === 0 ? 0 : rounded;
}

export interface LineAmountResult {
  gross: number;
  discount: number;
  total: number;
}

export function calculateLineAmounts(
  unitPrice: number,
  quantity: number,
  rawItemDiscount = 0
): LineAmountResult {
  const cleanPrice = Math.max(0, roundMmk(unitPrice));
  const gross = Math.max(0, roundMmk(cleanPrice * quantity));
  const discount = Math.max(0, Math.min(gross, roundMmk(rawItemDiscount || 0)));
  const total = Math.max(0, gross - discount);
  return { gross, discount, total };
}

export interface OrderTotalInput {
  subtotal: number;
  itemDiscountTotal: number;
  cartDiscount: number;
  promotionDiscount: number;
  loyaltyDiscount: number;
  taxRate: number;
}

export interface OrderTotalResult {
  subtotal: number;
  itemDiscountTotal: number;
  cartDiscountAmount: number;
  promotionDiscountAmount: number;
  loyaltyDiscountAmount: number;
  effectiveDiscount: number;
  discountedSubtotal: number;
  taxAmount: number;
  totalAmount: number;
}

export function calculateOrderTotals(input: OrderTotalInput): OrderTotalResult {
  const subtotal = Math.max(0, roundMmk(input.subtotal));
  const itemDiscountTotal = Math.max(0, Math.min(subtotal, roundMmk(input.itemDiscountTotal)));
  const afterItem = Math.max(0, subtotal - itemDiscountTotal);

  const cartDiscountAmount = Math.max(0, Math.min(afterItem, roundMmk(input.cartDiscount)));
  const afterCart = Math.max(0, afterItem - cartDiscountAmount);

  const promotionDiscountAmount = Math.max(
    0,
    Math.min(afterCart, roundMmk(input.promotionDiscount))
  );
  const afterPromo = Math.max(0, afterCart - promotionDiscountAmount);

  const loyaltyDiscountAmount = Math.max(
    0,
    Math.min(afterPromo, roundMmk(input.loyaltyDiscount))
  );
  const effectiveDiscount =
    itemDiscountTotal + cartDiscountAmount + promotionDiscountAmount + loyaltyDiscountAmount;

  const discountedSubtotal = Math.max(0, subtotal - effectiveDiscount);
  const taxRate = Number.isFinite(input.taxRate) && input.taxRate > 0 ? input.taxRate : 0;
  const taxAmount = roundMmk(discountedSubtotal * (taxRate / 100));
  const totalAmount = discountedSubtotal + taxAmount;

  return {
    subtotal,
    itemDiscountTotal,
    cartDiscountAmount,
    promotionDiscountAmount,
    loyaltyDiscountAmount,
    effectiveDiscount,
    discountedSubtotal,
    taxAmount,
    totalAmount,
  };
}

export type RefundMethodOption = 'ORIGINAL' | 'CASH' | 'MOBILE_BANKING' | 'CARD';

export interface RefundSettlementInput {
  salePaymentMethod: string;
  refundMethod: RefundMethodOption;
  refundAmount: number;
  currentDue: number;
  payments: Array<{ method: string; amount: number; type?: string | null }>;
  priorCashDrawerRefunds: number;
  priorAdjustments?: Array<{ amount: number; paymentMethod?: string | null }>;
}

export interface RefundSettlementResult {
  debtReduction: number;
  nonDebtRefund: number;
  cashRefundOut: number;
  nonCashRefundOut: number;
  remainingCashLeg: number;
  remainingMobileLeg: number;
  remainingCardLeg: number;
  adjustmentPaymentMethod: string;
  requiresExplicitRefundMethod: boolean;
  untrackedRepaidAmount: number;
}

/**
 * Pure refund/void settlement calculator.
 * Accounts for checkout tender legs AND sale-linked DEBT_REPAYMENT legs so refunded
 * credit sales return cash/non-cash accurately and never silently drop repaid funds.
 */
export function computeRefundSettlement(input: RefundSettlementInput): RefundSettlementResult {
  const refundAmount = Math.max(0, roundMmk(input.refundAmount));
  const currentDue = Math.max(0, roundMmk(input.currentDue));
  const debtReduction = roundMmk(Math.min(currentDue, refundAmount));
  const nonDebtRefund = roundMmk(Math.max(0, refundAmount - debtReduction));

  let rawCashPaid = 0;
  let rawMobilePaid = 0;
  let rawCardPaid = 0;
  let rawCreditIssued = 0;
  for (const p of input.payments) {
    const amt = Math.max(0, Number.isFinite(p.amount) ? p.amount : 0);
    if (amt <= 0) continue;
    if (p.method === 'CASH') rawCashPaid += amt;
    else if (p.method === 'MOBILE_BANKING') rawMobilePaid += amt;
    else if (p.method === 'CARD') rawCardPaid += amt;
    else if (p.method === 'CREDIT') rawCreditIssued += amt;
  }
  const totalCashPaid = roundMmk(rawCashPaid);
  const totalMobilePaid = roundMmk(rawMobilePaid);
  const totalCardPaid = roundMmk(rawCardPaid);
  const totalCreditIssued = roundMmk(rawCreditIssued);

  const priorCashDrawerRefunds = Math.max(0, roundMmk(input.priorCashDrawerRefunds));
  const remainingCashLeg = Math.max(0, roundMmk(totalCashPaid - priorCashDrawerRefunds));

  let priorMobileRefunds = 0;
  let priorCardRefunds = 0;
  let priorSplitTotal = 0;
  let priorCreditAdjTotal = 0;
  for (const adj of input.priorAdjustments ?? []) {
    const amt = Math.max(0, roundMmk(adj.amount));
    if (amt <= 0) continue;
    if (adj.paymentMethod === 'MOBILE_BANKING') {
      priorMobileRefunds = roundMmk(priorMobileRefunds + amt);
    } else if (adj.paymentMethod === 'CARD') {
      priorCardRefunds = roundMmk(priorCardRefunds + amt);
    } else if (adj.paymentMethod === 'CREDIT') {
      priorCreditAdjTotal = roundMmk(priorCreditAdjTotal + amt);
    } else if (adj.paymentMethod === 'SPLIT') {
      priorSplitTotal = roundMmk(priorSplitTotal + amt);
    }
  }

  // Account for non-cash, non-debt refund portions inside prior SPLIT adjustments
  const totalRepaidCredits = roundMmk(
    input.payments
      .filter((p) => p.type === 'DEBT_REPAYMENT')
      .reduce((sum, p) => sum + Math.max(0, Number.isFinite(p.amount) ? p.amount : 0), 0)
  );
  const priorDebtReducedViaAdj = Math.max(
    0,
    roundMmk(totalCreditIssued - currentDue - totalRepaidCredits)
  );
  const priorDebtInSplit = Math.max(0, roundMmk(priorDebtReducedViaAdj - priorCreditAdjTotal));
  const priorExplicitCashAdj = roundMmk(
    (input.priorAdjustments ?? [])
      .filter((a) => a.paymentMethod === 'CASH')
      .reduce((sum, a) => sum + Math.max(0, roundMmk(a.amount)), 0)
  );
  const priorCashInSplit = Math.max(0, roundMmk(priorCashDrawerRefunds - priorExplicitCashAdj));
  let priorNonCashInSplit = Math.max(
    0,
    roundMmk(priorSplitTotal - priorDebtInSplit - priorCashInSplit)
  );

  let remainingMobileLeg = Math.max(0, roundMmk(totalMobilePaid - priorMobileRefunds));
  let remainingCardLeg = Math.max(0, roundMmk(totalCardPaid - priorCardRefunds));
  if (priorNonCashInSplit > 0) {
    const mobileDrain = Math.min(remainingMobileLeg, priorNonCashInSplit);
    remainingMobileLeg = roundMmk(remainingMobileLeg - mobileDrain);
    priorNonCashInSplit = roundMmk(priorNonCashInSplit - mobileDrain);
    if (priorNonCashInSplit > 0) {
      const cardDrain = Math.min(remainingCardLeg, priorNonCashInSplit);
      remainingCardLeg = roundMmk(remainingCardLeg - cardDrain);
    }
  }
  const totalTrackedNonCash = roundMmk(remainingMobileLeg + remainingCardLeg);
  const totalTrackedPaid = roundMmk(remainingCashLeg + totalTrackedNonCash);

  if (nonDebtRefund <= 0) {
    return {
      debtReduction,
      nonDebtRefund: 0,
      cashRefundOut: 0,
      nonCashRefundOut: 0,
      remainingCashLeg,
      remainingMobileLeg,
      remainingCardLeg,
      adjustmentPaymentMethod: refundAmount > 0 ? 'CREDIT' : input.salePaymentMethod,
      requiresExplicitRefundMethod: false,
      untrackedRepaidAmount: 0,
    };
  }

  if (input.refundMethod === 'CASH') {
    return {
      debtReduction,
      nonDebtRefund,
      cashRefundOut: nonDebtRefund,
      nonCashRefundOut: 0,
      remainingCashLeg,
      remainingMobileLeg,
      remainingCardLeg,
      adjustmentPaymentMethod: debtReduction > 0 ? 'SPLIT' : 'CASH',
      requiresExplicitRefundMethod: false,
      untrackedRepaidAmount: 0,
    };
  }

  if (input.refundMethod === 'MOBILE_BANKING' || input.refundMethod === 'CARD') {
    return {
      debtReduction,
      nonDebtRefund,
      cashRefundOut: 0,
      nonCashRefundOut: nonDebtRefund,
      remainingCashLeg,
      remainingMobileLeg,
      remainingCardLeg,
      adjustmentPaymentMethod: debtReduction > 0 ? 'SPLIT' : input.refundMethod,
      requiresExplicitRefundMethod: false,
      untrackedRepaidAmount: 0,
    };
  }

  // refundMethod === 'ORIGINAL'
  if (input.salePaymentMethod === 'CASH') {
    return {
      debtReduction,
      nonDebtRefund,
      cashRefundOut: nonDebtRefund,
      nonCashRefundOut: 0,
      remainingCashLeg,
      remainingMobileLeg,
      remainingCardLeg,
      adjustmentPaymentMethod: debtReduction > 0 ? 'SPLIT' : 'CASH',
      requiresExplicitRefundMethod: false,
      untrackedRepaidAmount: 0,
    };
  }

  if (input.salePaymentMethod === 'CARD' || input.salePaymentMethod === 'MOBILE_BANKING') {
    return {
      debtReduction,
      nonDebtRefund,
      cashRefundOut: 0,
      nonCashRefundOut: nonDebtRefund,
      remainingCashLeg,
      remainingMobileLeg,
      remainingCardLeg,
      adjustmentPaymentMethod: debtReduction > 0 ? 'SPLIT' : input.salePaymentMethod,
      requiresExplicitRefundMethod: false,
      untrackedRepaidAmount: 0,
    };
  }

  // SPLIT or CREDIT sale with refundMethod === 'ORIGINAL'
  if (nonDebtRefund > totalTrackedPaid + 0.5) {
    return {
      debtReduction,
      nonDebtRefund,
      cashRefundOut: 0,
      nonCashRefundOut: 0,
      remainingCashLeg,
      remainingMobileLeg,
      remainingCardLeg,
      adjustmentPaymentMethod: input.salePaymentMethod,
      requiresExplicitRefundMethod: true,
      untrackedRepaidAmount: roundMmk(nonDebtRefund - totalTrackedPaid),
    };
  }

  const cashRefundOut = roundMmk(Math.min(nonDebtRefund, remainingCashLeg));
  const nonCashRefundOut = roundMmk(Math.max(0, nonDebtRefund - cashRefundOut));

  let adjustmentPaymentMethod: string;
  if (debtReduction > 0 && (cashRefundOut > 0 || nonCashRefundOut > 0)) {
    adjustmentPaymentMethod = 'SPLIT';
  } else if (cashRefundOut > 0 && nonCashRefundOut > 0) {
    adjustmentPaymentMethod = 'SPLIT';
  } else if (cashRefundOut > 0) {
    adjustmentPaymentMethod = 'CASH';
  } else if (nonCashRefundOut > 0) {
    if (remainingMobileLeg >= nonCashRefundOut && remainingCardLeg === 0) {
      adjustmentPaymentMethod = 'MOBILE_BANKING';
    } else if (remainingCardLeg >= nonCashRefundOut && remainingMobileLeg === 0) {
      adjustmentPaymentMethod = 'CARD';
    } else if (remainingMobileLeg > 0 && remainingCardLeg > 0) {
      adjustmentPaymentMethod = 'SPLIT';
    } else if (remainingMobileLeg > 0) {
      adjustmentPaymentMethod = 'MOBILE_BANKING';
    } else if (remainingCardLeg > 0) {
      adjustmentPaymentMethod = 'CARD';
    } else {
      adjustmentPaymentMethod = input.salePaymentMethod;
    }
  } else {
    adjustmentPaymentMethod = input.salePaymentMethod;
  }

  return {
    debtReduction,
    nonDebtRefund,
    cashRefundOut,
    nonCashRefundOut,
    remainingCashLeg,
    remainingMobileLeg,
    remainingCardLeg,
    adjustmentPaymentMethod,
    requiresExplicitRefundMethod: false,
    untrackedRepaidAmount: 0,
  };
}
