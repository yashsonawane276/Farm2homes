/**
 * ============================================================================
 * SECTION: TOAST NOTIFICATION BANNER
 * FILE:    src/components/layout/Toast.tsx
 * PURPOSE: Floating feedback toast with optional Undo action (used for add-to-cart, sign-in/out, and order confirmations).
 * API/ENV: None
 * EDIT:    Adjust toast colors, position, or Undo button styling here.
 * ============================================================================
 */
import { CheckCircle2, Info, RotateCcw, X } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'error';
  undoLabel?: string;
  onUndo?: () => void;
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  const isError = toast.tone === 'error';
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md animate-fade-up"
    >
      <div
        className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 shadow-lg text-sm font-medium ${
          isError
            ? 'bg-[#C62828] text-white'
            : 'bg-[#1F2A24] text-white dark:bg-[#E8F5E9] dark:text-[#1F2A24]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isError ? (
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#81C784] dark:text-[#2E7D32]" aria-hidden="true" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {toast.onUndo && (
            <button
              type="button"
              onClick={toast.onUndo}
              className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B1A] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#E55A0E] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {toast.undoLabel ?? 'Undo'}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
