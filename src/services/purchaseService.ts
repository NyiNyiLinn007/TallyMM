import prisma from '@/lib/prisma';
import { ApiError, AuthUser } from '@/lib/apiAuth';
import { canOverrideOtherShifts, hasCapability } from '@/lib/permissions';
import { CreatePurchaseOrderInput } from '@/lib/validations';
import { roundMoney, serializePrismaData, toNumber } from '@/lib/number';
import { summarizeShiftCash } from '@/lib/shiftUtils';
import {
  getMyanmarDateCompact,
  isFractionalUnit,
  parseMyanmarDateBoundary,
  roundQuantity,
} from '@/lib/utils';
import { logAudit } from '@/services/auditService';

export interface ListPurchaseOrdersFilters {
  storeId: string;
  supplierId?: string | null;
  status?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

function redactPurchaseOrder<
  T extends {
    subtotal: number;
    discountAmount: number;
    totalAmount: number;
    paidAmount: number;
    dueAmount: number;
    items: Array<{ unitCost: number; total: number }>;
  },
>(po: T, canViewCost: boolean): T {
  if (canViewCost) return po;
  return {
    ...po,
    subtotal: 0,
    discountAmount: 0,
    totalAmount: 0,
    paidAmount: 0,
    dueAmount: 0,
    items: po.items.map((item) => ({
      ...item,
      unitCost: 0,
      total: 0,
    })),
  };
}

export async function listPurchaseOrders(
  filters: ListPurchaseOrdersFilters,
  canViewCost = true
) {
  const where: Record<string, unknown> = {
    storeId: filters.storeId,
  };

  if (filters.supplierId) {
    where.supplierId = filters.supplierId;
  }
  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.startDate || filters.endDate) {
    const createdAt: Record<string, Date> = {};
    if (filters.startDate) {
      const start = parseMyanmarDateBoundary(filters.startDate, false);
      if (!start) throw new ApiError('Invalid startDate format', 400);
      createdAt.gte = start;
    }
    if (filters.endDate) {
      const end = parseMyanmarDateBoundary(filters.endDate, true);
      if (!end) throw new ApiError('Invalid endDate format', 400);
      createdAt.lte = end;
    }
    if (Object.keys(createdAt).length > 0) {
      where.createdAt = createdAt;
    }
  }

  const orders = await prisma.purchaseOrder.findMany({
    where,
    include: {
      supplier: { select: { id: true, name: true, phone: true } },
      user: { select: { id: true, name: true } },
      items: {
        include: {
          product: {
            select: { id: true, name: true, nameMm: true, sku: true, unit: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return serializePrismaData(orders).map((po) => redactPurchaseOrder(po, canViewCost));
}

export async function createPurchaseOrder(
  input: CreatePurchaseOrderInput,
  user: AuthUser
) {
  const canViewCost = hasCapability(
    user.store.permissions,
    'viewCostAndProfit',
    user.store.isOwner
  );

  if (!canViewCost && input.useCashDrawer) {
    throw new ApiError(
      'Your role does not permit paying purchase orders from the cash drawer',
      403,
      'CAPABILITY_DENIED'
    );
  }

  const order = await prisma.$transaction(
    async (tx) => {
      // Lock Supplier row FIRST to match repaySupplierDebt & cancelPurchaseOrder lock order (Supplier -> Shift -> sorted Products)
      await tx.$executeRaw`SELECT 1 FROM "Supplier" WHERE "id" = ${input.supplierId} AND "storeId" = ${user.storeId} FOR UPDATE`;

      const supplier = await tx.supplier.findFirst({
        where: { id: input.supplierId, storeId: user.storeId },
        select: { id: true, name: true, isActive: true },
      });

      if (!supplier || !supplier.isActive) {
        throw new ApiError('Selected supplier not found or inactive', 400);
      }

      const productIds = input.items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { storeId: user.storeId, id: { in: productIds } },
        select: {
          id: true,
          name: true,
          unit: true,
          stockQuantity: true,
          costPrice: true,
          batchNumber: true,
          expiryDate: true,
          isActive: true,
        },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      let subtotal = 0;
      const preparedItems: Array<{
        productId: string;
        quantity: number;
        unitCost: number;
        total: number;
        batchNumber: string | null;
        expiryDate: Date | null;
      }> = [];

      for (const item of input.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new ApiError(`Product not found: ${item.productId}`, 400);
        }
        if (!product.isActive) {
          throw new ApiError(`Product is inactive: ${product.name}`, 400);
        }
        const qty = roundQuantity(item.quantity);
        if (!isFractionalUnit(product.unit) && !Number.isInteger(qty)) {
          throw new ApiError(
            `Fractional quantity (${qty}) is not allowed for unit '${product.unit}' on ${product.name}`,
            400
          );
        }
        // B-7: Roles without viewCostAndProfit create POs in Pending Cost Review mode (0 cost, CREDIT, 0 paid)
        // so stale/unseen costs never fabricate SupplierPayment or AP creditBalance records.
        const unitCost = canViewCost ? roundMoney(item.unitCost) : 0;
        const lineTotal = roundMoney(unitCost * qty);
        subtotal = roundMoney(subtotal + lineTotal);

        preparedItems.push({
          productId: product.id,
          quantity: qty,
          unitCost,
          total: lineTotal,
          batchNumber: item.batchNumber?.trim() || null,
          expiryDate: item.expiryDate
            ? (parseMyanmarDateBoundary(item.expiryDate, true) ?? new Date(item.expiryDate))
            : null,
        });
      }

      const costReviewPending = !canViewCost;
      const effectivePaymentMethod = costReviewPending ? 'CREDIT' : input.paymentMethod;
      const discountAmount = canViewCost
        ? roundMoney(Math.min(input.discountAmount || 0, subtotal))
        : 0;
      const totalAmount = costReviewPending ? 0 : roundMoney(Math.max(0, subtotal - discountAmount));
      const paidAmount = costReviewPending
        ? 0
        : input.paidAmount !== undefined
          ? roundMoney(Math.min(Math.max(0, input.paidAmount), totalAmount))
          : effectivePaymentMethod === 'CREDIT'
            ? 0
            : totalAmount;
      const dueAmount = costReviewPending ? 0 : roundMoney(Math.max(0, totalAmount - paidAmount));
      const upfrontPaymentMethod: 'CASH' | 'BANK_TRANSFER' | 'MOBILE_BANKING' =
        effectivePaymentMethod === 'CREDIT' ? 'CASH' : effectivePaymentMethod;

      let deductedShiftId: string | null = null;
      if (paidAmount > 0 && upfrontPaymentMethod === 'CASH' && input.useCashDrawer) {
        const candidateShift = await tx.shift.findFirst({
          where: { storeId: user.storeId, userId: user.id, status: 'OPEN' },
          select: { id: true },
          orderBy: { openedAt: 'desc' },
        });

        if (!candidateShift) {
          throw new ApiError(
            'You must have an open shift to pay a purchase order from the cash drawer',
            409
          );
        }

        await tx.$executeRaw`SELECT 1 FROM "Shift" WHERE "id" = ${candidateShift.id} AND "storeId" = ${user.storeId} FOR UPDATE`;
        const openShift = await tx.shift.findFirst({
          where: { id: candidateShift.id, storeId: user.storeId },
          include: { cashDrawerMovements: { select: { type: true, amount: true } } },
        });
        if (!openShift || openShift.status !== 'OPEN') {
          throw new ApiError(
            'You must have an open shift to pay a purchase order from the cash drawer',
            409
          );
        }

        const drawerSummary = summarizeShiftCash(
          openShift.openingCash,
          openShift.cashDrawerMovements
        );
        if (paidAmount > drawerSummary.expectedCash) {
          throw new ApiError(
            `Purchase order cash payment (${paidAmount}) exceeds available cash drawer balance (${drawerSummary.expectedCash})`,
            400
          );
        }
        deductedShiftId = openShift.id;
      }

      const dateStr = getMyanmarDateCompact();
      const counterKey = `PO-${dateStr}`;
      const counter = await tx.invoiceCounter.upsert({
        where: { storeId_date: { storeId: user.storeId, date: counterKey } },
        create: { storeId: user.storeId, date: counterKey, counter: 1 },
        update: { counter: { increment: 1 } },
      });
      const poNumber = `PO-${dateStr}-${counter.counter.toString().padStart(4, '0')}`;

      const createdPo = await tx.purchaseOrder.create({
        data: {
          storeId: user.storeId,
          poNumber,
          supplierId: supplier.id,
          userId: user.id,
          subtotal,
          discountAmount,
          totalAmount,
          paidAmount,
          dueAmount,
          paymentMethod: effectivePaymentMethod,
          status: 'RECEIVED',
          costReviewPending,
          notes: input.notes?.trim() || null,
          items: {
            create: preparedItems,
          },
        },
        include: {
          supplier: { select: { id: true, name: true, phone: true } },
          user: { select: { id: true, name: true } },
          items: {
            include: {
              product: {
                select: { id: true, name: true, nameMm: true, sku: true, unit: true },
              },
            },
          },
        },
      });

      // Sort updates by productId to guarantee deterministic lock order and prevent AB-BA deadlocks (H-15)
      // Prorate PO-level discount into net unit cost and never let 0-cost free bonus rows overwrite costPrice.
      const discountRatio = subtotal > 0 && discountAmount > 0 ? totalAmount / subtotal : 1;
      const previousProductSnapshots: Record<
        string,
        {
          costPrice: number;
          batchNumber: string | null;
          expiryDate: string | null;
          appliedCostPrice: number | null;
        }
      > = {};
      const sortedPreparedItems = [...preparedItems].sort((a, b) =>
        a.productId.localeCompare(b.productId)
      );
      for (const item of sortedPreparedItems) {
        const prevProd = productMap.get(item.productId);
        const effectiveNetUnitCost =
          canViewCost && item.unitCost > 0
            ? roundMoney(item.unitCost * discountRatio)
            : 0;
        const shouldUpdateCost = canViewCost && item.unitCost > 0 && effectiveNetUnitCost > 0;

        if (prevProd && !previousProductSnapshots[item.productId]) {
          previousProductSnapshots[item.productId] = {
            costPrice: roundMoney(toNumber(prevProd.costPrice)),
            batchNumber: prevProd.batchNumber ?? null,
            expiryDate: prevProd.expiryDate ? prevProd.expiryDate.toISOString() : null,
            appliedCostPrice: shouldUpdateCost ? effectiveNetUnitCost : null,
          };
        } else if (previousProductSnapshots[item.productId] && shouldUpdateCost) {
          previousProductSnapshots[item.productId].appliedCostPrice = effectiveNetUnitCost;
        }

        const updatedProduct = await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: { increment: item.quantity },
            ...(shouldUpdateCost ? { costPrice: effectiveNetUnitCost } : {}),
            ...(item.batchNumber ? { batchNumber: item.batchNumber } : {}),
            ...(item.expiryDate ? { expiryDate: item.expiryDate } : {}),
          },
          select: { stockQuantity: true },
        });
        const newStock = roundQuantity(toNumber(updatedProduct.stockQuantity));
        const previousStock = roundQuantity(newStock - item.quantity);

        await tx.stockMovement.create({
          data: {
            storeId: user.storeId,
            productId: item.productId,
            userId: user.id,
            quantity: item.quantity,
            type: 'IN',
            reason: `Purchase Order: ${poNumber} (${supplier.name})`,
            previousStock,
            newStock,
          },
        });
      }

      if (dueAmount > 0) {
        await tx.supplier.update({
          where: { id: supplier.id },
          data: {
            creditBalance: { increment: dueAmount },
          },
        });
      }

      let upfrontSupplierPaymentId: string | null = null;
      if (paidAmount > 0) {
        const trimmedPoNotes = input.notes?.trim();
        const upfrontPayment = await tx.supplierPayment.create({
          data: {
            storeId: user.storeId,
            supplierId: supplier.id,
            userId: user.id,
            amount: paidAmount,
            method: upfrontPaymentMethod,
            reference: poNumber,
            notes: trimmedPoNotes
              ? `Upfront payment for ${poNumber}: ${trimmedPoNotes}`.slice(0, 500)
              : `Upfront payment for ${poNumber}`,
          },
        });
        upfrontSupplierPaymentId = upfrontPayment.id;
      }

      let cashDrawerMovementId: string | null = null;
      if (deductedShiftId && paidAmount > 0) {
        const drawerMovement = await tx.cashDrawerMovement.create({
          data: {
            storeId: user.storeId,
            shiftId: deductedShiftId,
            userId: user.id,
            type: 'PAID_OUT',
            amount: paidAmount,
            reason: `Purchase Order: ${poNumber} (${supplier.name})${input.notes?.trim() ? ` - ${input.notes.trim()}` : ''}`.slice(0, 500),
          },
        });
        cashDrawerMovementId = drawerMovement.id;
      }

      await logAudit(
        {
          storeId: user.storeId,
          userId: user.id,
          action: 'PURCHASE_ORDER_CREATED',
          entityType: 'PURCHASE_ORDER',
          entityId: createdPo.id,
          summary: `Received ${poNumber} from ${supplier.name} — Total: ${totalAmount} K (Paid: ${paidAmount} K, Due: ${dueAmount} K)${costReviewPending ? ' [Pending Cost Review]' : ''}${deductedShiftId ? ' [Cash Drawer]' : ''}`,
          metadata: {
            poNumber,
            supplierId: supplier.id,
            supplierName: supplier.name,
            itemCount: preparedItems.length,
            totalAmount,
            paidAmount,
            dueAmount,
            paymentMethod: effectivePaymentMethod,
            costReviewPending,
            useCashDrawer: Boolean(deductedShiftId),
            shiftId: deductedShiftId,
            cashDrawerMovementId,
            upfrontSupplierPaymentId,
            previousProductSnapshots,
          },
        },
        tx
      );

      return createdPo;
    },
    { maxWait: 10000, timeout: 15000 }
  );

  return redactPurchaseOrder(serializePrismaData(order), canViewCost);
}

export async function cancelPurchaseOrder(id: string, user: AuthUser) {
  const canViewCost = hasCapability(
    user.store.permissions,
    'viewCostAndProfit',
    user.store.isOwner
  );

  const cancelled = await prisma.$transaction(
    async (tx) => {
      const poMeta = await tx.purchaseOrder.findFirst({
        where: { id, storeId: user.storeId },
        select: { id: true, supplierId: true },
      });
      if (!poMeta) {
        throw new ApiError('Purchase order not found', 404);
      }

      await tx.$executeRaw`SELECT 1 FROM "Supplier" WHERE "id" = ${poMeta.supplierId} AND "storeId" = ${user.storeId} FOR UPDATE`;
      await tx.$executeRaw`SELECT 1 FROM "PurchaseOrder" WHERE "supplierId" = ${poMeta.supplierId} AND "storeId" = ${user.storeId} AND "status" = 'RECEIVED' FOR UPDATE`;

      const po = await tx.purchaseOrder.findFirst({
        where: { id, storeId: user.storeId },
        include: {
          supplier: { select: { id: true, name: true, creditBalance: true } },
          items: true,
        },
      });

      if (!po) {
        throw new ApiError('Purchase order not found', 404);
      }
      if (po.status === 'CANCELLED') {
        throw new ApiError('Purchase order is already cancelled', 409);
      }

      // Compute any post-creation AP debt repayments (repaySupplierDebt) FIFO-applied onto this PO (C-6)
      const currentPoDue = roundMoney(toNumber(po.dueAmount));
      const currentPoPaid = roundMoney(toNumber(po.paidAmount));
      const supplierCreditBalance = roundMoney(toNumber(po.supplier.creditBalance));

      const creationAudit = await tx.auditLog.findFirst({
        where: {
          storeId: user.storeId,
          entityType: 'PURCHASE_ORDER',
          entityId: po.id,
          action: 'PURCHASE_ORDER_CREATED',
        },
        select: { metadata: true },
        orderBy: { createdAt: 'asc' },
      });

      let repaidCreditOnPo = 0;
      const metaObj =
        creationAudit?.metadata && typeof creationAudit.metadata === 'object'
          ? (creationAudit.metadata as Record<string, unknown>)
          : null;
      if (metaObj && typeof metaObj.dueAmount === 'number' && Number.isFinite(metaObj.dueAmount)) {
        const initialDue = roundMoney(metaObj.dueAmount);
        repaidCreditOnPo = roundMoney(Math.max(0, initialDue - currentPoDue));
      } else if (po.paymentMethod === 'CREDIT' && currentPoPaid > 0) {
        // Bound to repayments recorded on/after this PO's creation so upfront payments on migrated POs
        // are not misclassified as subsequent debt repayments (H-15)
        const paymentsAgg = await tx.supplierPayment.aggregate({
          where: {
            storeId: user.storeId,
            supplierId: po.supplierId,
            createdAt: { gte: po.createdAt },
          },
          _sum: { amount: true },
        });
        const totalSupplierPayments = roundMoney(toNumber(paymentsAgg._sum.amount));
        repaidCreditOnPo = roundMoney(Math.min(currentPoPaid, totalSupplierPayments));
      }

      const totalCreditReversal = roundMoney(currentPoDue + repaidCreditOnPo);
      if (repaidCreditOnPo > 0 && supplierCreditBalance + 0.005 < totalCreditReversal) {
        throw new ApiError(
          `Cannot cancel ${po.poNumber}: ${repaidCreditOnPo} K has already been paid to ${po.supplier.name} via supplier debt repayment with insufficient remaining payable balance (${supplierCreditBalance} K) to reallocate.`,
          409
        );
      }

      // Lock & validate any linked CashDrawerMovement shift BEFORE mutating PO/stock/payments.
      // Matches deleteExpense policy: block cancelling a cash-drawer PO once its shift has closed.
      let linkedOpenDrawerMovementId: string | null = null;
      const drawerMovementId =
        metaObj && typeof metaObj.cashDrawerMovementId === 'string'
          ? metaObj.cashDrawerMovementId
          : null;
      if (drawerMovementId) {
        const linkedMovement = await tx.cashDrawerMovement.findFirst({
          where: { id: drawerMovementId, storeId: user.storeId },
          select: { id: true, shiftId: true },
        });
        if (linkedMovement?.shiftId) {
          await tx.$executeRaw`SELECT 1 FROM "Shift" WHERE "id" = ${linkedMovement.shiftId} AND "storeId" = ${user.storeId} FOR UPDATE`;
          const linkedShift = await tx.shift.findFirst({
            where: { id: linkedMovement.shiftId, storeId: user.storeId },
            select: { id: true, status: true, userId: true },
          });
          if (linkedShift && linkedShift.status !== 'OPEN') {
            throw new ApiError(
              'Cannot cancel a purchase order paid from a closed cash drawer shift. Adjust stock and record a manual supplier refund instead.',
              409,
              'PO_SHIFT_CLOSED'
            );
          }
          if (linkedShift && linkedShift.status === 'OPEN') {
            // B-5: Enforce shift ownership guard matching expenseService (canOverrideOtherShifts)
            const canOverrideShift = canOverrideOtherShifts(
              user.store.permissions,
              user.store.isOwner,
              user.store.roleSystemKey
            );
            if (linkedShift.userId !== user.id && !canOverrideShift) {
              throw new ApiError(
                'You cannot cancel a purchase order paid from another cashier shift',
                403,
                'ROLE_PERMISSION_DENIED'
              );
            }
            linkedOpenDrawerMovementId = linkedMovement.id;
          }
        }
      }

      const claimed = await tx.purchaseOrder.updateMany({
        where: { id, storeId: user.storeId, status: 'RECEIVED' },
        data: { status: 'CANCELLED', dueAmount: 0, paidAmount: 0 },
      });
      if (claimed.count === 0) {
        throw new ApiError('Purchase order was already cancelled', 409);
      }

      const prevSnapshotsMap =
        metaObj?.previousProductSnapshots &&
        typeof metaObj.previousProductSnapshots === 'object'
          ? (metaObj.previousProductSnapshots as Record<
              string,
              {
                costPrice?: number;
                batchNumber?: string | null;
                expiryDate?: string | null;
                appliedCostPrice?: number | null;
              }
            >)
          : null;

      const sortedPoItems = [...po.items].sort((a, b) =>
        a.productId.localeCompare(b.productId)
      );
      for (const item of sortedPoItems) {
        const qty = roundQuantity(toNumber(item.quantity));
        const res = await tx.product.updateMany({
          where: { id: item.productId, storeId: user.storeId, stockQuantity: { gte: qty } },
          data: { stockQuantity: { decrement: qty } },
        });
        if (res.count === 0) {
          throw new ApiError(
            'Cannot cancel purchase order because received stock has already been sold or adjusted',
            409
          );
        }

        const [newerPoItem, currentProd] = await Promise.all([
          tx.purchaseItem.findFirst({
            where: {
              productId: item.productId,
              purchaseOrder: {
                storeId: user.storeId,
                status: 'RECEIVED',
                id: { not: po.id },
                createdAt: { gt: po.createdAt },
              },
            },
            select: { id: true },
          }),
          tx.product.findFirst({
            where: { id: item.productId, storeId: user.storeId },
            select: { costPrice: true, batchNumber: true, expiryDate: true },
          }),
        ]);

        if (!newerPoItem && currentProd) {
          const prevPoItem = await tx.purchaseItem.findFirst({
            where: {
              productId: item.productId,
              purchaseOrder: {
                storeId: user.storeId,
                status: 'RECEIVED',
                id: { not: po.id },
                createdAt: { lte: po.createdAt },
              },
            },
            orderBy: { purchaseOrder: { createdAt: 'desc' } },
            select: { unitCost: true, batchNumber: true, expiryDate: true },
          });
          const snap = prevSnapshotsMap?.[item.productId];
          const expectedAppliedCost =
            typeof snap?.appliedCostPrice === 'number'
              ? snap.appliedCostPrice
              : toNumber(item.unitCost);
          const revertData: Record<string, unknown> = {};

          if (
            expectedAppliedCost > 0 &&
            Math.abs(toNumber(currentProd.costPrice) - expectedAppliedCost) < 0.005
          ) {
            if (prevPoItem && toNumber(prevPoItem.unitCost) > 0) {
              revertData.costPrice = prevPoItem.unitCost;
            } else if (typeof snap?.costPrice === 'number') {
              revertData.costPrice = roundMoney(snap.costPrice);
            }
          }
          if (item.batchNumber && currentProd.batchNumber === item.batchNumber) {
            revertData.batchNumber = prevPoItem?.batchNumber ?? snap?.batchNumber ?? null;
          }
          if (
            item.expiryDate &&
            currentProd.expiryDate &&
            currentProd.expiryDate.getTime() === item.expiryDate.getTime()
          ) {
            revertData.expiryDate =
              prevPoItem?.expiryDate ?? (snap?.expiryDate ? new Date(snap.expiryDate) : null);
          }

          if (Object.keys(revertData).length > 0) {
            await tx.product.update({
              where: { id: item.productId },
              data: revertData,
            });
          }
        }

        const updatedProduct = await tx.product.findFirst({
          where: { id: item.productId, storeId: user.storeId },
          select: { stockQuantity: true },
        });
        const newStock = roundQuantity(toNumber(updatedProduct?.stockQuantity));

        await tx.stockMovement.create({
          data: {
            storeId: user.storeId,
            productId: item.productId,
            userId: user.id,
            quantity: qty,
            type: 'ADJUSTMENT',
            reason: `Cancelled PO: ${po.poNumber}`,
            previousStock: roundQuantity(newStock + qty),
            newStock,
          },
        });
      }

      const dueToReverse = roundMoney(Math.min(supplierCreditBalance, totalCreditReversal));
      if (dueToReverse > 0) {
        const reversed = await tx.supplier.updateMany({
          where: { id: po.supplierId, storeId: user.storeId, creditBalance: { gte: dueToReverse } },
          data: { creditBalance: { decrement: dueToReverse } },
        });
        if (reversed.count === 0) {
          throw new ApiError(
            'Supplier payable balance changed concurrently. Please retry.',
            409
          );
        }
      }

      if (repaidCreditOnPo > 0) {
        const remainingUnpaidPos = await tx.purchaseOrder.findMany({
          where: {
            storeId: user.storeId,
            supplierId: po.supplierId,
            status: 'RECEIVED',
            id: { not: po.id },
            dueAmount: { gt: 0 },
          },
          select: { id: true, paidAmount: true, dueAmount: true },
          orderBy: { createdAt: 'asc' },
        });

        let remainingToReallocate = repaidCreditOnPo;
        for (const otherPo of remainingUnpaidPos) {
          if (remainingToReallocate <= 0) break;
          const otherDue = roundMoney(toNumber(otherPo.dueAmount));
          const applied = roundMoney(Math.min(otherDue, remainingToReallocate));
          await tx.purchaseOrder.update({
            where: { id: otherPo.id },
            data: {
              dueAmount: roundMoney(Math.max(0, otherDue - applied)),
              paidAmount: roundMoney(toNumber(otherPo.paidAmount) + applied),
            },
          });
          remainingToReallocate = roundMoney(remainingToReallocate - applied);
        }
      }

      // Reverse linked upfront SupplierPayment and open-shift PAID_OUT CashDrawerMovement if created on PO receipt
      let reversedUpfrontSupplierPayment = false;
      const upfrontPaymentId =
        metaObj && typeof metaObj.upfrontSupplierPaymentId === 'string'
          ? metaObj.upfrontSupplierPaymentId
          : null;
      if (upfrontPaymentId) {
        const deletedPayment = await tx.supplierPayment.deleteMany({
          where: { id: upfrontPaymentId, storeId: user.storeId, supplierId: po.supplierId },
        });
        reversedUpfrontSupplierPayment = deletedPayment.count > 0;
      }

      let reversedOpenDrawerMovement = false;
      if (linkedOpenDrawerMovementId) {
        await tx.cashDrawerMovement.delete({ where: { id: linkedOpenDrawerMovementId } });
        reversedOpenDrawerMovement = true;
      }

      const updatedPo = await tx.purchaseOrder.findUniqueOrThrow({
        where: { id: po.id },
        include: {
          supplier: { select: { id: true, name: true, phone: true } },
          user: { select: { id: true, name: true } },
          items: {
            include: {
              product: {
                select: { id: true, name: true, nameMm: true, sku: true, unit: true },
              },
            },
          },
        },
      });

      await logAudit(
        {
          storeId: user.storeId,
          userId: user.id,
          action: 'PURCHASE_ORDER_CANCELLED',
          entityType: 'PURCHASE_ORDER',
          entityId: po.id,
          summary: `Cancelled ${po.poNumber} (${po.supplier.name}) — Reversed stock & ${dueToReverse} K payable`,
          metadata: {
            poNumber: po.poNumber,
            supplierName: po.supplier.name,
            reversedPayable: dueToReverse,
            reallocatedRepayment: repaidCreditOnPo,
            reversedUpfrontSupplierPayment,
            reversedOpenDrawerMovement,
          },
        },
        tx
      );

      return updatedPo;
    },
    { maxWait: 10000, timeout: 15000 }
  );

  return redactPurchaseOrder(serializePrismaData(cancelled), canViewCost);
}
