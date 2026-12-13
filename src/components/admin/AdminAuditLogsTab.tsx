'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/contexts/ToastContext';
import { formatDateTime } from '@/lib/utils';
import { Loader2, ShieldCheck, X } from '@/components/ui/Icons';

interface PlatformAuditLogItem {
  id: string;
  action: string;
  summary: string;
  metadata: unknown;
  createdAt: string;
  actor: { id: string; name: string; email: string };
  targetStore: { id: string; name: string; slug: string } | null;
}

const ACTION_OPTIONS = [
  'ALL',
  'PLAN_UPDATED',
  'PLATFORM_CONFIG_UPDATED',
  'STORE_PLAN_UPDATED',
  'STORE_SUSPENDED',
  'STORE_UNSUSPENDED',
  'USER_EMAIL_VERIFIED',
  'SLIP_APPROVED',
  'SLIP_REJECTED',
  'VOUCHER_CREATED',
  'VOUCHER_ACTIVATED',
  'VOUCHER_DEACTIVATED',
  'FEEDBACK_UPDATED',
];

export function AdminAuditLogsTab() {
  const { t } = useI18n();
  const { addToast } = useToast();

  const [actionFilter, setActionFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<PlatformAuditLogItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedLog, setSelectedLog] = useState<PlatformAuditLogItem | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '30' });
      if (actionFilter !== 'ALL') qs.set('action', actionFilter);
      const res = await fetch(`/api/admin/audit-logs?${qs.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        addToast(json.error || t('Failed to fetch platform audit logs', 'မှတ်တမ်းများ ဖတ်မရပါ'), 'error');
        return;
      }
      setLogs(json.logs ?? []);
      setTotalPages(json.pagination?.totalPages ?? 1);
      if (typeof json.pagination?.page === 'number' && json.pagination.page !== page) {
        setPage(json.pagination.page);
      }
    } catch {
      addToast(t('Network error loading audit logs', 'မှတ်တမ်းဖတ်စဉ် ကွန်ရက်ချို့ယွင်းမှု ဖြစ်ပွားပါသည်'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, addToast, t]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      <div
        className="glass-card"
        style={{
          padding: 'var(--space-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={17} strokeWidth={1.75} />
          <strong>{t('Platform Governance Audit Trail', 'ပလက်ဖောင်း စစ်ဆေးရေးမှတ်တမ်း')}</strong>
        </div>

        <select
          className="input"
          style={{ width: 220 }}
          value={actionFilter}
          onChange={(e) => {
            setPage(1);
            setActionFilter(e.target.value);
          }}
        >
          {ACTION_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'ALL' ? t('All Actions', 'လုပ်ဆောင်ချက် အားလုံး') : opt}
            </option>
          ))}
        </select>
      </div>

      <div className="glass-card" style={{ padding: 'var(--space-md)' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 36 }}>
            <Loader2 size={22} className="spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state" style={{ padding: 36 }}>
            <div className="empty-state-title">{t('No platform audit logs yet', 'စစ်ဆေးရေးမှတ်တမ်း မရှိသေးပါ')}</div>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('Timestamp', 'အချိန်')}</th>
                  <th>{t('Action', 'လုပ်ဆောင်ချက်')}</th>
                  <th>{t('Summary', 'အကျဉ်းချုပ်')}</th>
                  <th>{t('Actor', 'လုပ်ဆောင်သူ')}</th>
                  <th>{t('Target Store', 'သက်ဆိုင်ရာ ဆိုင်')}</th>
                  <th>{t('Details', 'အသေးစိတ်')}</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: 'var(--text-xs)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td>
                      <span className="badge badge-neutral" style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ fontSize: 'var(--text-sm)', maxWidth: 280 }}>
                      {log.summary}
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, fontSize: 'var(--text-sm)' }}>{log.actor.name}</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{log.actor.email}</div>
                    </td>
                    <td style={{ fontSize: 'var(--text-sm)' }}>
                      {log.targetStore ? log.targetStore.name : '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setSelectedLog(log)}
                      >
                        {t('Inspect', 'ကြည့်မည်')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 'var(--space-md)' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {t('Previous', 'ရှေ့')}
            </button>
            <span style={{ fontSize: 'var(--text-xs)', alignSelf: 'center', color: 'var(--text-muted)' }}>
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              {t('Next', 'နောက်')}
            </button>
          </div>
        )}
      </div>

      {selectedLog && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedLog(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
            <div className="modal-header">
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-neutral" style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                    {selectedLog.action}
                  </span>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                    {formatDateTime(selectedLog.createdAt)}
                  </span>
                </div>
                <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, marginTop: 4 }}>
                  {selectedLog.summary}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setSelectedLog(null)}
                aria-label={t('close')}
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              <div className="form-grid-2" style={{ gap: 'var(--space-sm)', fontSize: 'var(--text-xs)' }}>
                <div style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-secondary)' }}>
                  <div style={{ color: 'var(--text-muted)' }}>{t('Actor', 'လုပ်ဆောင်သူ')}</div>
                  <div style={{ fontWeight: 600, marginTop: 2 }}>{selectedLog.actor.name}</div>
                  <div style={{ color: 'var(--text-muted)', wordBreak: 'break-all' }}>{selectedLog.actor.email}</div>
                </div>
                <div style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-secondary)' }}>
                  <div style={{ color: 'var(--text-muted)' }}>{t('Target Store', 'သက်ဆိုင်ရာ ဆိုင်')}</div>
                  <div style={{ fontWeight: 600, marginTop: 2 }}>
                    {selectedLog.targetStore ? selectedLog.targetStore.name : '—'}
                  </div>
                  {selectedLog.targetStore && (
                    <div style={{ color: 'var(--text-muted)' }}>{selectedLog.targetStore.slug}</div>
                  )}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>
                  {t('Metadata Payload', 'အသေးစိတ် JSON ဒေတာ')}
                </div>
                <pre
                  style={{
                    margin: 0,
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 12,
                    fontFamily: 'var(--font-mono)',
                    overflowX: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    maxHeight: '45vh',
                  }}
                >
                  {JSON.stringify(selectedLog.metadata ?? {}, null, 2)}
                </pre>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedLog(null)}
              >
                {t('Close', 'ပိတ်မည်')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
