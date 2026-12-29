/**
 * ============================================================================
 * SECTION: REACT ENTRYPOINT, ERROR BOUNDARY & MAPS QUOTA LISTENER
 * FILE:    src/main.tsx
 * PURPOSE: Mounts <App /> inside an ErrorBoundary (prevents silent blank screens) and installs global Google Maps auth/quota listeners.
 * API/ENV: Listens for window.gm_authFailure -> dispatches `gmp-quota-exceeded` event
 * EDIT:    Only modify when adding global error boundaries or root providers.
 * ============================================================================
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';

interface BoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected display error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Fam2Home UI recovered from error:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetCacheAndReload = () => {
    try {
      localStorage.removeItem('fam2home_state_v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F9FBF9] text-[#1F2A24] p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-[#E2E8E2] shadow-lg p-6 text-center space-y-4">
            <h1 className="text-xl font-extrabold">Fam2Home needs a quick refresh</h1>
            <p className="text-sm text-[#516158]">
              Something interrupted the screen while loading ({this.state.errorMessage}). Your saved database records are safe.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="min-h-[42px] px-5 rounded-xl bg-[#2E7D32] text-white text-sm font-bold cursor-pointer"
              >
                Reload App
              </button>
              <button
                type="button"
                onClick={this.handleResetCacheAndReload}
                className="min-h-[42px] px-5 rounded-xl border border-[#CBD5CB] text-[#1F2A24] text-sm font-semibold cursor-pointer"
              >
                Reset Cache & Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Register global Google Maps Platform auth/quota listeners before React mounts
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <HashRouter>
      <App />
    </HashRouter>
  </AppErrorBoundary>,
);
