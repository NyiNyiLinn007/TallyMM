'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useCartStore } from '@/store/cartStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useOfflineQueueStore } from '@/store/offlineQueueStore';
import { useToast } from '@/contexts/ToastContext';
import { useI18n } from '@/lib/i18n';
import { roundQuantity } from '@/lib/utils';
import type { EvaluablePromotion } from '@/lib/promotionEngine';
import type { SaleResponse } from '@/components/pos/PaymentModal';
import type { ReceiptData } from '@/components/pos/Receipt';
import type { POSProduct } from '@/components/pos/usePOSKeyboardAndScan';

interface UsePOSSessionSyncParams {
  storeId: string;
  initialProducts: POSProduct[];
  initialPromotions: EvaluablePromotion[];
  initialHasCodePromotions?: boolean;
  canUsePromotions?: boolean;
  cartPromoCode?: string;
  loyaltySettings?: {
    loyaltyEnabled: boolean;
    loyaltyEarnRate: number;
    loyaltyRedeemRate: number;
  };
}

export function usePOSSessionSync({
  storeId,
  initialProducts,
  initialPromotions,
  initialHasCodePromotions = false,
  canUsePromotions = true,
  cartPromoCode = '',
  loyaltySettings,
}: UsePOSSessionSyncParams) {
  const { addToast } = useToast();
  const { language, t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;

  const [products, setProducts] = useState<POSProduct[]>(initialProducts);
  const [autoPromotions, setAutoPromotions] =
    useState<EvaluablePromotion[]>(initialPromotions);
  const [hasCodePromotions, setHasCodePromotions] = useState(initialHasCodePromotions);
  const [unlockedCodePromotion, setUnlockedCodePromotion] =
    useState<EvaluablePromotion | null>(null);
  const [promoLookupLoading, setPromoLookupLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [hasOpenShift, setHasOpenShift] = useState<boolean | null>(null);
  const [activeShiftId, setActiveShiftId] = useState<string | null>(null);

  const activePromotions = useMemo(() => {
    if (!unlockedCodePromotion) return autoPromotions;
    if (autoPromotions.some((p) => p.id === unlockedCodePromotion.id)) {
      return autoPromotions;
    }
    return [...autoPromotions, unlockedCodePromotion];
  }, [autoPromotions, unlockedCodePromotion]);

  // Sync when server re-renders with fresh data (e.g., inventory adjustments & loyalty settings)
  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    setAutoPromotions(initialPromotions);
  }, [initialPromotions]);

  useEffect(() => {
    setHasCodePromotions(initialHasCodePromotions);
  }, [initialHasCodePromotions]);

  // On-demand server validation for typed secret coupon codes (never dumps secret codes upfront)
  useEffect(() => {
    const trimmed = cartPromoCode.trim().toUpperCase();
    if (!canUsePromotions || !trimmed) {
      setUnlockedCodePromotion(null);
      setPromoLookupLoading(false);
      return;
    }
    if (unlockedCodePromotion?.code?.trim().toUpperCase() === trimmed) {
      setPromoLookupLoading(false);
      return;
    }
    if (!isOnline) {
      setPromoLookupLoading(false);
      return;
    }

    let cancelled = false;
    setPromoLookupLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/promotions/active?code=${encodeURIComponent(trimmed)}`,
          { cache: 'no-store' }
        );
        if (cancelled) return;
        if (res.ok) {
          const data = (await res.json()) as { promotion?: EvaluablePromotion | null };
          setUnlockedCodePromotion(data.promotion ?? null);
        } else {
          setUnlockedCodePromotion(null);
        }
      } catch {
        if (!cancelled) {
          setUnlockedCodePromotion(null);
        }
      } finally {
        if (!cancelled) {
          setPromoLookupLoading(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cartPromoCode, canUsePromotions, isOnline, unlockedCodePromotion]);

  useEffect(() => {
    if (loyaltySettings) {
      useSettingsStore.getState().updateSettings(loyaltySettings, storeId);
    }
  }, [loyaltySettings, storeId]);

  const refreshActivePromotions = useCallback(async () => {
    try {
      const res = await fetch('/api/promotions/active', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setAutoPromotions(data);
        } else if (Array.isArray(data?.promotions)) {
          setAutoPromotions(data.promotions);
          if (typeof data.hasCodePromotions === 'boolean') {
            setHasCodePromotions(data.hasCodePromotions);
          }
        }
      }
      const typedCode = useCartStore.getState().promoCode.trim().toUpperCase();
      if (typedCode) {
        const codeRes = await fetch(
          `/api/promotions/active?code=${encodeURIComponent(typedCode)}`,
          { cache: 'no-store' }
        );
        if (codeRes.ok) {
          const codeData = (await codeRes.json()) as { promotion?: EvaluablePromotion | null };
          setUnlockedCodePromotion(codeData.promotion ?? null);
        }
      }
    } catch {
      // keep existing promotions on network error
    }
  }, []);

  const handleRunQueueSync = useCallback(async () => {
    const res = await useOfflineQueueStore.getState().syncAllQueuedSales();
    if (res.synced > 0) {
      addToast(
        tRef.current(
          `Synced ${res.synced} offline sale(s)`,
          `အော့ဖ်လိုင်းအရောင်း ${res.synced} ခု စာရင်းသွင်းပြီးပါပြီ`
        ),
        'success'
      );
      void refreshActivePromotions();
    }
    if (res.authRequired) {
      addToast(
        tRef.current(
          'Session expired — sign in again to sync queued offline sales (your sales are safely kept)',
          'Session သက်တမ်းကုန်သွားပါပြီ — အော့ဖ်လိုင်းအရောင်းများ စာရင်းသွင်းရန် ထပ်မံဝင်ရောက်ပါ (ဒေတာများ လုံခြုံစွာသိမ်းထားပါသည်)'
        ),
        'error'
      );
    } else if (res.failed > 0) {
      addToast(
        res.lastError
          ? `${tRef.current('Offline sync pending', 'အော့ဖ်လိုင်းစာရင်းသွင်းရန် ကျန်ရှိသည်')}: ${res.lastError}`
          : tRef.current(
              `${res.failed} offline sale(s) could not sync yet`,
              `အော့ဖ်လိုင်းအရောင်း ${res.failed} ခု စာရင်းမသွင်းနိုင်သေးပါ`
            ),
        'warning'
      );
    }
  }, [addToast, refreshActivePromotions]);

  // Full-screen mode: hide sidebar, remove main-content margin
  useEffect(() => {
    document.body.classList.add('pos-fullscreen');
    return () => {
      document.body.classList.remove('pos-fullscreen');
    };
  }, []);

  // Online / Offline listener and automatic queue synchronization
  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsOnline(navigator.onLine);
    }
    const handleOnline = async () => {
      setIsOnline(true);
      await handleRunQueueSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (
      typeof navigator !== 'undefined' &&
      navigator.onLine &&
      useOfflineQueueStore.getState().queuedSales.length > 0
    ) {
      void handleOnline();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleRunQueueSync]);

  // Check whether the cashier currently has an open shift
  useEffect(() => {
    let active = true;
    fetch('/api/shifts?current=true', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return null;
        return response.json();
      })
      .then((data) => {
        if (active && data) {
          setHasOpenShift(Boolean(data.current));
          setActiveShiftId(typeof data.current?.id === 'string' ? data.current.id : null);
        }
      })
      .catch(() => {
        // The API remains the final authority; keep payment available if the status check is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  const commitSaleLocally = useCallback(
    (saleData: SaleResponse): ReceiptData => {
      const receipt: ReceiptData = {
        invoiceNumber: saleData.invoiceNumber,
        createdAt: saleData.createdAt,
        cashierName: saleData.user.name,
        items: saleData.items.map((item) => ({
          name:
            language === 'mm' && item.product.nameMm
              ? item.product.nameMm
              : item.product.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
          total: item.total,
          unit: item.unitName || item.product.unit,
        })),
        subtotal: saleData.subtotal,
        discountAmount: saleData.discountAmount,
        taxAmount: saleData.taxAmount,
        totalAmount: saleData.totalAmount,
        paymentMethod: saleData.paymentMethod,
        paidAmount: saleData.paidAmount,
        dueAmount: saleData.dueAmount,
        changeAmount: saleData.changeAmount,
        pointsEarned: saleData.pointsEarned,
        pointsRedeemed: saleData.pointsRedeemed,
        customerName: saleData.customer?.name || null,
        isOfflineQueued: saleData.isOfflineQueued,
        payments: saleData.payments,
      };

      // Update stock counts locally from the committed sale items (fallback to cart only if productId missing)
      const soldLines = saleData.items.every((si) => Boolean(si.productId))
        ? saleData.items.map((si) => ({
            productId: si.productId!,
            quantity: si.quantity,
            unitFactor: si.unitFactor ?? 1,
          }))
        : useCartStore.getState().items.map((si) => ({
            productId: si.productId,
            quantity: si.quantity,
            unitFactor: si.unitFactor ?? 1,
          }));

      setProducts((prev) =>
        prev.map((product) => {
          const matchingLines = soldLines.filter((si) => si.productId === product.id);
          if (matchingLines.length > 0) {
            const deductedBaseQty = roundQuantity(
              matchingLines.reduce((sum, si) => sum + si.quantity * (si.unitFactor ?? 1), 0)
            );
            return {
              ...product,
              stockQuantity: roundQuantity(Math.max(0, product.stockQuantity - deductedBaseQty)),
            };
          }
          return product;
        })
      );

      useCartStore.getState().clearCart();
      setUnlockedCodePromotion(null);
      void refreshActivePromotions();
      return receipt;
    },
    [language, refreshActivePromotions]
  );

  return {
    products,
    activePromotions,
    hasCodePromotions,
    promoLookupLoading,
    isOnline,
    hasOpenShift,
    activeShiftId,
    refreshActivePromotions,
    handleRunQueueSync,
    commitSaleLocally,
  };
}
