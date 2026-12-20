'use client';

import { useI18n } from '@/lib/i18n';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { Download, PauseCircle, PlayCircle, RefreshCw, X } from '@/components/ui/Icons';
import type { HeldBill } from '@/store/cartStore';
import type { FailedQueuedSale, QueuedSalePayload } from '@/store/offlineQueueStore';

interface POSQueueModalsProps {
  showHeldBillsModal: boolean;
  onCloseHeldBills: () => void;
  heldBills: HeldBill[];
  onResumeHeldBill: (billId: string) => void;
  onRemoveHeldBill: (billId: string) => void;
  showQueuedModal: boolean;
  onCloseQueued: () => void;
  queuedSales: QueuedSalePayload[];
  isOnline: boolean;
  isSyncing: boolean;
  onSyncAll: () => void;
  onRemoveQueuedSale: (clientSaleId: string) => void;
  showFailedQueueModal: boolean;
  onCloseFailed: () => void;
  failedSales: FailedQueuedSale[];
  onRetryFailedSale: (clientSaleId: string) => void;
  onAcceptUpdatedTotal?: (clientSaleId: string) => void;
  onReconcileOfflineShift?: (clientSaleId: string) => void;
  onDiscardFailedSale: (clientSaleId: string) => void;
}

export function POSQueueModals({
  showHeldBillsModal,
  onCloseHeldBills,
  heldBills,
  onResumeHeldBill,
  onRemoveHeldBill,
  showQueuedModal,
  onCloseQueued,
  queuedSales,
  isOnline,
  isSyncing,
  onSyncAll,
  onRemoveQueuedSale,
  showFailedQueueModal,
  onCloseFailed,
  failedSales,
  onRetryFailedSale,
  onAcceptUpdatedTotal,
  onReconcileOfflineShift,
  onDiscardFailedSale,
}: POSQueueModalsProps) {
  const { t } = useI18n();

  function exportFailedSalesBackup() {
    if (failedSales.length === 0) return;
    const blob = new Blob([JSON.stringify(failedSales, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tallymm-failed-offline-sales-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {/* Held Bills Modal */}
      {showHeldBillsModal && (
        <div className="modal-backdrop" onClick={onCloseHeldBills}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <span
                className="modal-title"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <PauseCircle size={18} strokeWidth={1.75} />
                {t('Held Bills', 'ဆိုင်းငံ့ထားသော ဘောင်ချာများ')} ({heldBills.length})
              </span>
              <button
                className="btn btn-ghost btn-icon"
                type="button"
                onClick={onCloseHeldBills}
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
            <div
              className="modal-body"
              style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}
            >
              {heldBills.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-title">
                    {t('No held bills', 'ဆိုင်းငံ့ဘောင်ချာ မရှိပါ')}
                  </div>
                </div>
              ) : (
                heldBills.map((bill) => {
                  const billSubtotal = bill.items.reduce(
                    (s, i) => s + Math.round(i.unitPrice * i.quantity) - (i.discount || 0),
                    0
                  );
                  return (
                    <div
                      key={bill.id}
                      style={{
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        padding: 'var(--space-md)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 'var(--space-md)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{bill.label}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                          {formatDateTime(bill.createdAt)} · {bill.items.length} {t('items')} ·{' '}
                          {formatCurrency(billSubtotal)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            onResumeHeldBill(bill.id);
                            onCloseHeldBills();
                          }}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <PlayCircle size={14} strokeWidth={1.75} />
                          {t('Resume', 'ပြန်ယူမည်')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onRemoveHeldBill(bill.id)}
                          aria-label={t('delete')}
                        >
                          <X size={14} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Queued Offline Sales Review & Sync Modal */}
      {showQueuedModal && (
        <div className="modal-backdrop" onClick={onCloseQueued}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <span
                className="modal-title"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <RefreshCw size={16} strokeWidth={1.75} />
                {t('Queued Offline Sales', 'စာရင်းသွင်းရန် စောင့်ဆိုင်းနေသော အရောင်းများ')} (
                {queuedSales.length})
              </span>
              <button className="btn btn-ghost btn-icon" type="button" onClick={onCloseQueued}>
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
            <div
              className="modal-body"
              style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}
            >
              {queuedSales.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-title">
                    {t('No queued sales', 'စောင့်ဆိုင်းနေသော အရောင်း မရှိပါ')}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center" style={{ marginBottom: 4 }}>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      {isOnline
                        ? t('Ready to sync with server', 'ဆာဗာသို့ စာရင်းသွင်းရန် အသင့်ဖြစ်ပါပြီ')
                        : t(
                            'Waiting for internet connection',
                            'အင်တာနက် ပြန်လည်ချိတ်ဆက်ရန် စောင့်ဆိုင်းနေသည်'
                          )}
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={isSyncing || !isOnline}
                      onClick={onSyncAll}
                    >
                      {isSyncing
                        ? t('Syncing...', 'ချိတ်ဆက်နေသည်...')
                        : t('Sync All Now', 'အားလုံး စာရင်းသွင်းရန်')}
                    </button>
                  </div>
                  {queuedSales.map((sale) => (
                    <div
                      key={sale.clientSaleId}
                      style={{
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        padding: 'var(--space-sm) var(--space-md)',
                      }}
                    >
                      <div className="flex justify-between items-center" style={{ marginBottom: 4 }}>
                        <strong
                          style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}
                        >
                          {sale.previewReceipt.invoiceNumber}
                        </strong>
                        <strong style={{ color: 'var(--primary)' }}>
                          {formatCurrency(sale.previewReceipt.totalAmount)}
                        </strong>
                      </div>
                      <div
                        style={{
                          fontSize: 'var(--text-xs)',
                          color: 'var(--text-muted)',
                          marginBottom: sale.lastError ? 4 : 8,
                        }}
                      >
                        {formatDateTime(sale.queuedAt)} · {sale.previewReceipt.paymentMethod}
                      </div>
                      {sale.lastError && (
                        <div
                          style={{
                            fontSize: 'var(--text-xs)',
                            color: 'var(--warning)',
                            marginBottom: 8,
                          }}
                        >
                          {sale.lastError}
                        </div>
                      )}
                      <div className="flex gap-xs">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => onRemoveQueuedSale(sale.clientSaleId)}
                        >
                          {t('Discard', 'ဖယ်ရှားရန်')}
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Failed Offline Sync Review Modal */}
      {showFailedQueueModal && (
        <div className="modal-backdrop" onClick={onCloseFailed}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <span className="modal-title">
                {t('Failed Offline Sales', 'စာရင်းမသွင်းနိုင်သေးသော အော့ဖ်လိုင်းအရောင်းများ')} (
                {failedSales.length})
              </span>
              <button className="btn btn-ghost btn-icon" type="button" onClick={onCloseFailed}>
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
            <div
              className="modal-body"
              style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}
            >
              {failedSales.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-title">
                    {t('No failed sales', 'မအောင်မြင်သောအရောင်း မရှိပါ')}
                  </div>
                </div>
              ) : (
                <>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 'var(--space-xs)',
                      padding: 'var(--space-xs) var(--space-sm)',
                      borderRadius: 'var(--radius-sm)',
                      background:
                        failedSales.length >= 25 ? 'var(--warning-light)' : 'var(--bg-secondary)',
                      border: `1px solid ${failedSales.length >= 25 ? 'var(--warning)' : 'var(--border-subtle)'}`,
                      fontSize: 'var(--text-xs)',
                    }}
                  >
                    <span>
                      {failedSales.length >= 25
                        ? t(
                            'Many failed offline bills are stored locally. Export a backup and resolve them promptly.',
                            'စက်ထဲတွင် မအောင်မြင်သော အော့ဖ်လိုင်းဘောင်ချာများ များပြားနေပါသည်။ အရန်သိမ်းပြီး အမြန်ရှင်းလင်းပါ။'
                          )
                        : t(
                            'Failed offline sales are never auto-deleted. Export backup before discarding.',
                            'မအောင်မြင်သော အော့ဖ်လိုင်းဘောင်ချာများကို အလိုအလျောက် မဖျက်ပါ။ မဖယ်ရှားမီ အရန်သိမ်းထားနိုင်သည်။'
                          )}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={exportFailedSalesBackup}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Download size={13} strokeWidth={1.75} />
                      {t('Export Backup (JSON)', 'အရန်သိမ်းရန် (JSON)')}
                    </button>
                  </div>
                  {failedSales.map((sale) => (
                  <div
                    key={sale.clientSaleId}
                    style={{
                      border: '1px solid var(--danger)',
                      borderRadius: 'var(--radius-md)',
                      padding: 'var(--space-sm) var(--space-md)',
                    }}
                  >
                    <div className="flex justify-between items-center" style={{ marginBottom: 4 }}>
                      <strong
                        style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}
                      >
                        {sale.previewReceipt.invoiceNumber}
                      </strong>
                      <strong style={{ color: 'var(--primary)' }}>
                        {formatCurrency(sale.previewReceipt.totalAmount)}
                      </strong>
                    </div>
                    <div
                      style={{
                        fontSize: 'var(--text-xs)',
                        color: 'var(--danger)',
                        marginBottom: 8,
                      }}
                    >
                      {sale.errorMessage}
                    </div>
                    <div className="flex gap-xs" style={{ flexWrap: 'wrap' }}>
                      {sale.errorCode === 'ORDER_TOTAL_CHANGED' &&
                      typeof sale.suggestedTotal === 'number' &&
                      onAcceptUpdatedTotal ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onAcceptUpdatedTotal(sale.clientSaleId)}
                        >
                          {t(
                            `Accept New Total (${formatCurrency(sale.suggestedTotal)}) & Sync`,
                            `စျေးနှုန်းအသစ် (${formatCurrency(sale.suggestedTotal)}) ဖြင့် စာရင်းသွင်းရန်`
                          )}
                        </button>
                      ) : sale.errorCode === 'OFFLINE_SHIFT_CLOSED' &&
                        sale.canReconcileShift &&
                        onReconcileOfflineShift ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onReconcileOfflineShift(sale.clientSaleId)}
                        >
                          {t(
                            'Record in Current Shift & Sync',
                            'လက်ရှိအလှည့်ထဲ ပေါင်းသွင်းရန်'
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onRetryFailedSale(sale.clientSaleId)}
                        >
                          {t('Retry Sync', 'ထပ်မံစာရင်းသွင်းရန်')}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => onDiscardFailedSale(sale.clientSaleId)}
                      >
                        {t('Discard', 'ဖယ်ရှားရန်')}
                      </button>
                    </div>
                  </div>
                ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
