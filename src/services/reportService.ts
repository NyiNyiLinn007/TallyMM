import prisma from '@/lib/prisma';
import { ApiError } from '@/lib/apiAuth';
import { toNumber } from '@/lib/number';
import {
  getMyanmarDateKey,
  getMyanmarDateParts,
  getMyanmarHour,
  parseMyanmarDateBoundary,
} from '@/lib/utils';

/**
 * Compute order-independent net payment legs for a single sale so partial refunds
 * across SPLIT, CREDIT+upfront CASH, and cash-refunded non-cash sales reconcile
 * cleanly to sale.totalAmount without chronological order drift.
 */
export function computeNetSalePaymentLegs(
  salePaymentMethod: string,
  netSaleTotal: number,
  checkoutPayments: Array<{ method: string; amount: number }>,
  adjustments: Array<{ amount: number; paymentMethod: string | null }>
): Map<string, number> {
  const result = new Map<string, number>();
  const targetTotal = Math.max(0, netSaleTotal);

  if (!checkoutPayments || checkoutPayments.length === 0) {
    if (targetTotal > 0) {
      result.set(salePaymentMethod, targetTotal);
    }
    return result;
  }

  for (const leg of checkoutPayments) {
    const amt = Math.max(0, leg.amount);
    if (amt <= 0) continue;
    result.set(leg.method, (result.get(leg.method) ?? 0) + amt);
  }

  const origSum = Array.from(result.values()).reduce((s, v) => s + v, 0);
  if (origSum <= 0 || targetTotal <= 0) {
    for (const key of result.keys()) result.set(key, 0);
    return result;
  }

  let refundToAllocate = origSum - targetTotal;
  if (refundToAllocate <= 0.005) {
    return result;
  }

  // 1. Debt reduction reduces CREDIT leg first (matching refundOrVoidSale invariant)
  const creditAmt = result.get('CREDIT') ?? 0;
  if (creditAmt > 0 && refundToAllocate > 0) {
    const creditSub = Math.min(creditAmt, refundToAllocate);
    result.set('CREDIT', creditAmt - creditSub);
    refundToAllocate -= creditSub;
  }

  // 2. Apply explicit single-leg adjustments matching a tender leg on this sale
  if (refundToAllocate > 0.005) {
    for (const adj of adjustments || []) {
      if (refundToAllocate <= 0.005) break;
      const m = adj.paymentMethod;
      if (!m || m === 'SPLIT' || m === 'CREDIT') continue;
      const legBal = result.get(m) ?? 0;
      if (legBal <= 0) continue;
      const sub = Math.min(legBal, Math.max(0, adj.amount), refundToAllocate);
      if (sub > 0) {
        result.set(m, legBal - sub);
        refundToAllocate -= sub;
      }
    }
  }

  // 3. For remaining SPLIT / mixed refund allocation, drain CASH before non-cash legs
  //    (matching computeRefundSettlement & cash drawer outflow priority), then pro-rate any remainder.
  if (refundToAllocate > 0.005) {
    const cashAmt = result.get('CASH') ?? 0;
    if (cashAmt > 0) {
      const cashSub = Math.min(cashAmt, refundToAllocate);
      result.set('CASH', cashAmt - cashSub);
      refundToAllocate -= cashSub;
    }
  }
  if (refundToAllocate > 0.005) {
    const remainingSum = Array.from(result.values()).reduce((s, v) => s + v, 0);
    if (remainingSum > 0) {
      const scale = Math.max(0, (remainingSum - refundToAllocate) / remainingSum);
      for (const [m, val] of result.entries()) {
        result.set(m, val * scale);
      }
    }
  }

  return result;
}

export async function generateSalesAndProfitReport(
  storeId: string,
  startDate?: string | null,
  endDate?: string | null
) {
  const nowParts = getMyanmarDateParts();
  const defaultStartStr = `${nowParts.year}-${String(nowParts.month + 1).padStart(2, '0')}-01`;
  const defaultEndStr = `${nowParts.year}-${String(nowParts.month + 1).padStart(2, '0')}-${String(nowParts.day).padStart(2, '0')}`;

  const start = parseMyanmarDateBoundary(startDate || defaultStartStr, false);
  if (!start) {
    throw new ApiError('Invalid startDate', 400);
  }

  const end = parseMyanmarDateBoundary(endDate || defaultEndStr, true);
  if (!end) {
    throw new ApiError('Invalid endDate', 400);
  }

  const diffMs = end.getTime() - start.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (diffDays < 0) {
    throw new ApiError('Start date cannot be after end date', 400);
  }
  if (diffDays > 366) {
    throw new ApiError('Date range cannot exceed 366 days', 400);
  }

  // Single parallel round-trip (take 10001 to enforce the 10,000-row cap without an extra COUNT query)
  // B-6: Fetch all sales created in [start, end] (including those refunded AFTER `end`) plus
  // cross-period adjustments created inside [start, end] for earlier sales so closed periods
  // never mutate retroactively and refund periods accurately reflect cross-period refund impact.
  const [rawSales, expenses, crossPeriodAdjustments] = await Promise.all([
    prisma.sale.findMany({
      where: {
        storeId,
        createdAt: { gte: start, lte: end },
      },
      include: {
        payments: {
          where: { type: 'CHECKOUT' },
          select: { method: true, amount: true },
        },
        adjustments: {
          select: { amount: true, paymentMethod: true, createdAt: true },
        },
        items: {
          select: {
            quantity: true,
            refundedQuantity: true,
            unitFactor: true,
            unitPrice: true,
            total: true,
            costPrice: true,
            productId: true,
            product: {
              select: {
                id: true,
                name: true,
                nameMm: true,
                sku: true,
                categoryId: true,
                category: {
                  select: { id: true, name: true, nameMm: true },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
      take: 10001,
    }),
    prisma.expense.findMany({
      where: {
        storeId,
        date: { gte: start, lte: end },
      },
      select: {
        amount: true,
        date: true,
        category: true,
      },
    }),
    prisma.saleAdjustment.findMany({
      where: {
        storeId,
        createdAt: { gte: start, lte: end },
        sale: { createdAt: { lt: start } },
      },
      select: {
        amount: true,
        createdAt: true,
        sale: {
          select: {
            subtotal: true,
            discountAmount: true,
            taxAmount: true,
            items: {
              select: {
                quantity: true,
                costPrice: true,
              },
            },
          },
        },
      },
    }),
  ]);

  if (rawSales.length > 10000) {
    throw new ApiError('Report is too large. Narrow the date range.', 400);
  }

  // Reconstruct each in-period sale's revenue, COGS & active adjustments as of `end`
  // so refunds occurring in a LATER period never retroactively rewrite this period's P&L (B-6).
  const periodSales = rawSales
    .map((sale) => {
      const inPeriodAdjs = (sale.adjustments || []).filter(
        (a) => a.createdAt.getTime() <= end.getTime()
      );
      const hasPostPeriodAdj = (sale.adjustments || []).some(
        (a) => a.createdAt.getTime() > end.getTime()
      );
      const origTotal = Math.max(
        0,
        toNumber(sale.subtotal) - toNumber(sale.discountAmount) + toNumber(sale.taxAmount)
      );

      let effectiveRevenue: number;
      let effectiveCost: number;
      let itemKeepScale: number;

      if (!hasPostPeriodAdj) {
        if (sale.status === 'VOIDED' || sale.status === 'REFUNDED') {
          return null;
        }
        effectiveRevenue = toNumber(sale.totalAmount);
        effectiveCost = sale.items.reduce((itemSum, item) => {
          const netQty = Math.max(
            0,
            toNumber(item.quantity) -
              toNumber((item as { refundedQuantity?: unknown }).refundedQuantity)
          );
          return itemSum + toNumber(item.costPrice) * netQty;
        }, 0);
        itemKeepScale = 1;
      } else {
        const inPeriodAdjSum = inPeriodAdjs.reduce((s, a) => s + toNumber(a.amount), 0);
        effectiveRevenue = Math.max(0, origTotal - inPeriodAdjSum);
        if (effectiveRevenue <= 0) {
          return null;
        }
        itemKeepScale = origTotal > 0 ? Math.min(1, effectiveRevenue / origTotal) : 0;
        effectiveCost =
          sale.items.reduce(
            (itemSum, item) => itemSum + toNumber(item.costPrice) * toNumber(item.quantity),
            0
          ) * itemKeepScale;
      }

      const origTax = toNumber(sale.taxAmount);
      const effectiveTax =
        origTax > 0 && effectiveRevenue > 0 && origTotal > 0
          ? (origTax * effectiveRevenue) / Math.max(origTotal, effectiveRevenue)
          : 0;
      const effectiveRevenueExTax = Math.max(0, effectiveRevenue - effectiveTax);

      return {
        sale,
        inPeriodAdjs,
        hasPostPeriodAdj,
        effectiveRevenue,
        effectiveRevenueExTax,
        effectiveTax,
        effectiveCost,
        itemKeepScale,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  // Compute cross-period refund impact (adjustments recorded in THIS period for sales from BEFORE `start`)
  let crossPeriodRefundAmount = 0;
  let crossPeriodRefundExTax = 0;
  let crossPeriodCostRestored = 0;
  const crossPeriodDailyImpact = new Map<string, { revenue: number; profit: number }>();

  for (const adj of crossPeriodAdjustments) {
    const adjAmt = toNumber(adj.amount);
    if (adjAmt <= 0) continue;
    crossPeriodRefundAmount += adjAmt;

    const origTotal = Math.max(
      adjAmt,
      toNumber(adj.sale.subtotal) - toNumber(adj.sale.discountAmount) + toNumber(adj.sale.taxAmount)
    );
    const origTax = toNumber(adj.sale.taxAmount);
    const adjTax = origTax > 0 && origTotal > 0 ? (origTax * adjAmt) / origTotal : 0;
    const adjExTax = Math.max(0, adjAmt - adjTax);
    const origSaleCost = adj.sale.items.reduce(
      (s, i) => s + toNumber(i.costPrice) * toNumber(i.quantity),
      0
    );
    const adjCostRestored = origTotal > 0 ? (origSaleCost * adjAmt) / origTotal : 0;

    crossPeriodRefundExTax += adjExTax;
    crossPeriodCostRestored += adjCostRestored;

    const adjDateKey = getMyanmarDateKey(adj.createdAt);
    const prevDay = crossPeriodDailyImpact.get(adjDateKey) || { revenue: 0, profit: 0 };
    prevDay.revenue += adjAmt;
    prevDay.profit += adjExTax - adjCostRestored;
    crossPeriodDailyImpact.set(adjDateKey, prevDay);
  }

  const grossPeriodRevenue = periodSales.reduce((sum, e) => sum + e.effectiveRevenue, 0);
  const grossPeriodRevenueExTax = periodSales.reduce((sum, e) => sum + e.effectiveRevenueExTax, 0);
  const grossPeriodCost = periodSales.reduce((sum, e) => sum + e.effectiveCost, 0);

  const totalRevenue = grossPeriodRevenue - crossPeriodRefundAmount;
  const totalRevenueExTax = grossPeriodRevenueExTax - crossPeriodRefundExTax;
  const totalTax = Math.max(0, totalRevenue - totalRevenueExTax);
  const totalCost = Math.max(0, grossPeriodCost - crossPeriodCostRestored);
  const totalProfit = totalRevenueExTax - totalCost;
  const totalExpenses = expenses.reduce((sum, e) => sum + toNumber(e.amount), 0);
  const netProfit = totalProfit - totalExpenses;
  const totalSalesCount = periodSales.length;
  const averageSaleValue = totalSalesCount > 0 ? grossPeriodRevenue / totalSalesCount : 0;

  const dailyMap = new Map<
    string,
    { revenue: number; count: number; profit: number; expenses: number; netProfit: number }
  >();

  for (const entry of periodSales) {
    const dateKey = getMyanmarDateKey(entry.sale.createdAt);
    const existing = dailyMap.get(dateKey) || {
      revenue: 0,
      count: 0,
      profit: 0,
      expenses: 0,
      netProfit: 0,
    };
    const saleGrossProfit = entry.effectiveRevenueExTax - entry.effectiveCost;
    existing.revenue += entry.effectiveRevenue;
    existing.count += 1;
    existing.profit += saleGrossProfit;
    existing.netProfit += saleGrossProfit;
    dailyMap.set(dateKey, existing);
  }

  for (const [dateKey, impact] of crossPeriodDailyImpact.entries()) {
    const existing = dailyMap.get(dateKey) || {
      revenue: 0,
      count: 0,
      profit: 0,
      expenses: 0,
      netProfit: 0,
    };
    existing.revenue -= impact.revenue;
    existing.profit -= impact.profit;
    existing.netProfit -= impact.profit;
    dailyMap.set(dateKey, existing);
  }

  for (const expense of expenses) {
    const dateKey = getMyanmarDateKey(expense.date);
    const existing = dailyMap.get(dateKey) || {
      revenue: 0,
      count: 0,
      profit: 0,
      expenses: 0,
      netProfit: 0,
    };
    const expAmt = toNumber(expense.amount);
    existing.expenses += expAmt;
    existing.netProfit -= expAmt;
    dailyMap.set(dateKey, existing);
  }

  const dailySales: Array<{
    date: string;
    revenue: number;
    count: number;
    profit: number;
    expenses: number;
    netProfit: number;
  }> = [];
  const cursor = new Date(start.getTime() + 12 * 60 * 60 * 1000);
  const endCursor = new Date(end.getTime());
  while (cursor <= endCursor) {
    const dateKey = getMyanmarDateKey(cursor);
    const data = dailyMap.get(dateKey) || {
      revenue: 0,
      count: 0,
      profit: 0,
      expenses: 0,
      netProfit: 0,
    };
    dailySales.push({
      date: dateKey,
      revenue: Math.round(data.revenue),
      count: data.count,
      profit: Math.round(data.profit),
      expenses: Math.round(data.expenses),
      netProfit: Math.round(data.netProfit),
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  // Aggregate payment breakdown per sale using ONLY in-period adjustments
  const paymentMap = new Map<string, { count: number; amount: number }>();
  for (const entry of periodSales) {
    const { sale, inPeriodAdjs, effectiveRevenue } = entry;
    const netLegs = computeNetSalePaymentLegs(
      sale.paymentMethod,
      effectiveRevenue,
      (sale.payments || []).map((leg) => ({
        method: leg.method,
        amount: toNumber(leg.amount),
      })),
      inPeriodAdjs.map((adj) => ({
        amount: toNumber(adj.amount),
        paymentMethod: adj.paymentMethod,
      }))
    );

    for (const [method, amount] of netLegs.entries()) {
      const existing = paymentMap.get(method) || { count: 0, amount: 0 };
      if (amount > 0) {
        existing.count += 1;
        existing.amount += amount;
      }
      paymentMap.set(method, existing);
    }
  }

  const paymentBreakdown = Array.from(paymentMap.entries())
    .map(([method, data]) => ({
      method,
      count: data.count,
      amount: Math.round(data.amount),
    }))
    .filter((row) => row.amount > 0 || row.count > 0);

  const productMap = new Map<
    string,
    {
      id: string;
      name: string;
      nameMm: string | null;
      sku: string;
      qtySold: number;
      revenue: number;
      cost: number;
    }
  >();

  for (const entry of periodSales) {
    const { sale, hasPostPeriodAdj, effectiveRevenueExTax, itemKeepScale } = entry;
    const saleItemsNetTotal = sale.items.reduce((sum, item) => {
      const origQty = toNumber(item.quantity);
      const netQty = hasPostPeriodAdj
        ? origQty * itemKeepScale
        : Math.max(
            0,
            origQty - toNumber((item as { refundedQuantity?: unknown }).refundedQuantity)
          );
      const ratio = origQty > 0 ? netQty / origQty : 0;
      return sum + toNumber(item.total) * ratio;
    }, 0);
    // Scale factor allocates cart/promotion/loyalty discounts proportionally across sold items
    const orderScale = saleItemsNetTotal > 0 ? effectiveRevenueExTax / saleItemsNetTotal : 1;

    for (const item of sale.items) {
      const origQty = toNumber(item.quantity);
      const netQty = hasPostPeriodAdj
        ? origQty * itemKeepScale
        : Math.max(
            0,
            origQty - toNumber((item as { refundedQuantity?: unknown }).refundedQuantity)
          );
      if (netQty <= 0) continue;
      const ratio = origQty > 0 ? netQty / origQty : 1;
      const baseUnits = netQty * (toNumber(item.unitFactor) || 1);
      const allocatedRevenue = toNumber(item.total) * ratio * orderScale;
      const existing = productMap.get(item.product.id) || {
        id: item.product.id,
        name: item.product.name,
        nameMm: item.product.nameMm,
        sku: item.product.sku,
        qtySold: 0,
        revenue: 0,
        cost: 0,
      };
      existing.qtySold = Math.round((existing.qtySold + baseUnits) * 1000) / 1000;
      existing.revenue += allocatedRevenue;
      existing.cost += toNumber(item.costPrice) * netQty;
      productMap.set(item.product.id, existing);
    }
  }

  const topProducts = Array.from(productMap.values())
    .map((p) => ({
      ...p,
      profit: Math.round(p.revenue - p.cost),
      revenue: Math.round(p.revenue),
      cost: Math.round(p.cost),
      profitMargin: p.revenue > 0 ? Math.round(((p.revenue - p.cost) / p.revenue) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  const categoryMap = new Map<
    string,
    { name: string; nameMm: string | null; revenue: number; count: number }
  >();

  for (const entry of periodSales) {
    const { sale, hasPostPeriodAdj, effectiveRevenueExTax, itemKeepScale } = entry;
    const saleItemsNetTotal = sale.items.reduce((sum, item) => {
      const origQty = toNumber(item.quantity);
      const netQty = hasPostPeriodAdj
        ? origQty * itemKeepScale
        : Math.max(
            0,
            origQty - toNumber((item as { refundedQuantity?: unknown }).refundedQuantity)
          );
      const ratio = origQty > 0 ? netQty / origQty : 0;
      return sum + toNumber(item.total) * ratio;
    }, 0);
    const orderScale = saleItemsNetTotal > 0 ? effectiveRevenueExTax / saleItemsNetTotal : 1;

    for (const item of sale.items) {
      const origQty = toNumber(item.quantity);
      const netQty = hasPostPeriodAdj
        ? origQty * itemKeepScale
        : Math.max(
            0,
            origQty - toNumber((item as { refundedQuantity?: unknown }).refundedQuantity)
          );
      if (netQty <= 0) continue;
      const ratio = origQty > 0 ? netQty / origQty : 1;
      const baseUnits = netQty * (toNumber(item.unitFactor) || 1);
      const cat = item.product.category;
      const existing = categoryMap.get(cat.id) || {
        name: cat.name,
        nameMm: cat.nameMm,
        revenue: 0,
        count: 0,
      };
      existing.revenue += toNumber(item.total) * ratio * orderScale;
      existing.count = Math.round((existing.count + baseUnits) * 1000) / 1000;
      categoryMap.set(cat.id, existing);
    }
  }

  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([id, data]) => ({
      id,
      name: data.name,
      nameMm: data.nameMm,
      revenue: Math.round(data.revenue),
      count: data.count,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const hourlyMap = new Map<number, { count: number; revenue: number }>();
  for (let h = 0; h < 24; h++) {
    hourlyMap.set(h, { count: 0, revenue: 0 });
  }

  for (const entry of periodSales) {
    const hour = getMyanmarHour(entry.sale.createdAt);
    const existing = hourlyMap.get(hour)!;
    existing.count += 1;
    existing.revenue += entry.effectiveRevenue;
  }

  const hourlyDistribution = Array.from(hourlyMap.entries())
    .map(([hour, data]) => ({
      hour,
      label: `${hour.toString().padStart(2, '0')}:00`,
      count: data.count,
      revenue: Math.round(data.revenue),
    }))
    .sort((a, b) => a.hour - b.hour);

  return {
    summary: {
      totalRevenue: Math.round(totalRevenue),
      totalTax: Math.round(totalTax),
      totalProfit: Math.round(totalProfit),
      totalCost: Math.round(totalCost),
      totalExpenses: Math.round(totalExpenses),
      netProfit: Math.round(netProfit),
      totalSalesCount,
      averageSaleValue: Math.round(averageSaleValue),
      crossPeriodRefundCount: crossPeriodAdjustments.length,
      crossPeriodRefundAmount: Math.round(crossPeriodRefundAmount),
    },
    dailySales,
    paymentBreakdown,
    topProducts,
    categoryBreakdown,
    hourlyDistribution,
    dateRange: {
      start: start.toISOString(),
      end: end.toISOString(),
    },
  };
}
