'use client';

import { useEffect, useRef, useState } from 'react';
import { getThemeAccentPreset, THEME_ACCENTS, useAppStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import { Check, Palette } from '@/components/ui/Icons';

export type ThemeAccentPickerPlacement = 'top-start' | 'right' | 'bottom-end' | 'bottom-start';

interface ThemeAccentPickerProps {
  placement?: ThemeAccentPickerPlacement;
}

export function ThemeAccentPicker({ placement = 'bottom-end' }: ThemeAccentPickerProps) {
  const { accent, setAccent, language } = useAppStore();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [resolvedPlacement, setResolvedPlacement] = useState<ThemeAccentPickerPlacement>(placement);
  const containerRef = useRef<HTMLDivElement>(null);

  const activePreset = getThemeAccentPreset(accent);

  useEffect(() => {
    setResolvedPlacement(placement);
  }, [placement]);

  useEffect(() => {
    const handleClosePopovers = () => setOpen(false);
    window.addEventListener('tallymm:close-popovers', handleClosePopovers);
    return () => {
      window.removeEventListener('tallymm:close-popovers', handleClosePopovers);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next && containerRef.current && typeof window !== 'undefined') {
        const rect = containerRef.current.getBoundingClientRect();
        const popoverWidth = 192;
        if (placement === 'bottom-end' && rect.right < popoverWidth) {
          setResolvedPlacement('bottom-start');
        } else if (placement === 'bottom-start' && rect.left + popoverWidth > window.innerWidth - 8) {
          setResolvedPlacement('bottom-end');
        } else {
          setResolvedPlacement(placement);
        }
      }
      return next;
    });
  };

  const title = t('Theme Color', 'အရောင်ပြောင်းရန်');

  return (
    <div className="accent-picker-wrap" ref={containerRef}>
      <button
        type="button"
        className="btn btn-ghost btn-icon btn-sm accent-picker-trigger"
        onClick={handleToggle}
        title={title}
        aria-label={title}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Palette size={16} strokeWidth={1.75} />
        <span
          className="accent-picker-dot"
          style={{ backgroundColor: activePreset.swatch }}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className={`accent-picker-popover placement-${resolvedPlacement}`}
          role="menu"
          aria-label={title}
        >
          <div className="accent-picker-header">
            {t('Theme Color', 'အရောင်ရွေးရန်')}
          </div>
          <div className="accent-picker-list">
            {THEME_ACCENTS.map((preset) => {
              const label = language === 'mm' ? preset.labelMm : preset.labelEn;
              const isSelected = accent === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  className={`accent-picker-option${isSelected ? ' active' : ''}`}
                  onClick={() => {
                    setAccent(preset.id);
                    setOpen(false);
                  }}
                >
                  <span
                    className="accent-swatch"
                    style={{ backgroundColor: preset.swatch }}
                    aria-hidden="true"
                  />
                  <span className="accent-picker-label">{label}</span>
                  {isSelected && <Check size={14} strokeWidth={2.25} style={{ marginLeft: 'auto', color: 'var(--primary)' }} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
