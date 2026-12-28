/**
 * ============================================================================
 * SECTION: DELIVERY PARTNER VIEW
 * FILE:    src/components/portals/DeliveryPartnerView.tsx
 * PURPOSE: Availability toggle, live GPS tracking with permission handling, multi-stop Google Maps route derived from assigned tasks & orders, pickup/OTP handover verification, and earnings summary.
 * API/ENV: Protected by AuthGate (delivery role) | Uses FarmLiveRouteMap & buildDeliveryRoutePlan (VITE_GOOGLE_MAPS_API_KEY)
 * EDIT:    Customize handover verification steps or partner earnings widgets here.
 * ============================================================================
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  LocateFixed,
  LocateOff,
  MapPin,
  QrCode,
  Wallet,
} from 'lucide-react';
import type { DeliveryTask, Order, RegionConfig } from '../../types';
import { formatMoney } from '../../utils/commerce';
import {
  FarmLiveRouteMap,
  buildDeliveryRoutePlan,
  type LatLngPoint,
} from '../maps/FarmMap';

export function DeliveryPartnerView({
  tasks,
  orders = [],
  region,
  onConfirmPickup,
  onConfirmDrop,
  onShowToast,
}: {
  tasks: DeliveryTask[];
  orders?: Order[];
  region: RegionConfig;
  onConfirmPickup: (orderId: string) => void;
  onConfirmDrop: (orderId: string) => void;
  onShowToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  const [online, setOnline] = useState(true);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);
  const [taskFilter, setTaskFilter] = useState<'all' | 'active' | 'delivered'>('all');

  // Real browser geolocation tracking state (never fakes GPS coordinates)
  const [gpsActive, setGpsActive] = useState(false);
  const [gpsPosition, setGpsPosition] = useState<LatLngPoint | null>(null);
  const [gpsAccuracyM, setGpsAccuracyM] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const stopGpsTracking = () => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsActive(false);
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const toggleLiveGps = () => {
    if (gpsActive) {
      stopGpsTracking();
      setGpsError(null);
      onShowToast('Live GPS sharing paused.', 'info');
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost') {
      setGpsError('Live GPS requires HTTPS (secure context). Open the site over HTTPS to share location.');
      return;
    }

    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported by this browser or device.');
      return;
    }

    setGpsError(null);
    setGpsActive(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Live Partner GPS',
          subtitle: `Accuracy ±${Math.round(pos.coords.accuracy)} m`,
        });
        setGpsAccuracyM(Math.round(pos.coords.accuracy));
        setGpsError(null);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Location permission was denied. Allow location access in browser settings to display your live position.');
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError('Location information is currently unavailable on this device.');
        } else if (err.code === err.TIMEOUT) {
          setGpsError('GPS request timed out. Move to an open area or tap Enable Live GPS again.');
        } else {
          setGpsError('Unable to read live location. Please try again.');
        }
        stopGpsTracking();
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      },
    );
  };

  const completedEarnings = tasks
    .filter((t) => t.stage === 'delivered')
    .reduce((s, t) => s + t.payoutInr, 420);

  const routePlan = useMemo(
    () => buildDeliveryRoutePlan(tasks, orders, focusedOrderId),
    [tasks, orders, focusedOrderId],
  );

  const activeStopsCount = tasks.filter((t) => t.stage !== 'delivered').length;
  const completedStopsCount = tasks.filter((t) => t.stage === 'delivered').length;
  const filteredTasks = useMemo(() => {
    if (taskFilter === 'active') return tasks.filter((t) => t.stage !== 'delivered');
    if (taskFilter === 'delivered') return tasks.filter((t) => t.stage === 'delivered');
    return tasks;
  }, [tasks, taskFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)]">
            Delivery Partner View
          </h1>
          <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">
            Express Fresh Fleet · {activeStopsCount} active stop{activeStopsCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={toggleLiveGps}
            className={`min-h-[44px] px-4 rounded-xl font-semibold text-xs sm:text-sm cursor-pointer inline-flex items-center gap-2 border transition-colors ${
              gpsActive
                ? 'bg-[#FF6B1A] border-[#FF6B1A] text-white'
                : 'bg-[var(--f2h-surface)] border-[var(--f2h-border)] text-[var(--f2h-ink)] hover:border-[#2E7D32]'
            }`}
          >
            {gpsActive ? (
              <LocateFixed className="w-4 h-4" aria-hidden="true" />
            ) : (
              <LocateOff className="w-4 h-4" aria-hidden="true" />
            )}
            {gpsActive ? 'Stop Live GPS' : 'Enable Live GPS'}
          </button>

          <button
            type="button"
            onClick={() => setOnline((v) => !v)}
            className={`min-h-[44px] px-5 rounded-xl font-bold text-sm cursor-pointer transition-colors ${
              online
                ? 'bg-[#2E7D32] text-white'
                : 'bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink-muted)]'
            }`}
          >
            {online ? 'Online · Accepting Orders' : 'Offline · Paused'}
          </button>
        </div>
      </div>

      {gpsError && (
        <div
          role="alert"
          className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1B1B] border border-[#FECACA] dark:border-[#7F1D1D] px-4 py-3 text-xs sm:text-sm text-[#B91C1C] dark:text-[#FCA5A5] flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{gpsError}</span>
        </div>
      )}

      {gpsActive && gpsPosition && (
        <div className="rounded-xl bg-[var(--f2h-primary-light)] border border-[#2E7D32]/25 px-4 py-2.5 text-xs text-[#2E7D32] dark:text-[#81C784] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 font-semibold">
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
            Live GPS active ({gpsPosition.lat.toFixed(4)}, {gpsPosition.lng.toFixed(4)})
          </span>
          {gpsAccuracyM !== null && (
            <span className="tabular-nums font-medium">Accuracy ±{gpsAccuracyM} m</span>
          )}
        </div>
      )}

      {/* Earnings Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5">
          <div className="text-xs font-semibold text-[var(--f2h-ink-muted)] inline-flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-[#2E7D32] dark:text-[#81C784]" aria-hidden="true" />
            Today's Earnings
          </div>
          <div className="text-2xl font-extrabold text-[var(--f2h-ink)] mt-1 tabular-nums">
            {formatMoney(completedEarnings, region)}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5">
          <div className="text-xs font-semibold text-[var(--f2h-ink-muted)]">Assigned Stops</div>
          <div className="text-2xl font-extrabold text-[var(--f2h-ink)] mt-1 tabular-nums">
            {activeStopsCount}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5">
          <div className="text-xs font-semibold text-[var(--f2h-ink-muted)]">Completed Deliveries</div>
          <div className="text-2xl font-extrabold text-[#2E7D32] dark:text-[#81C784] mt-1 tabular-nums">
            {completedStopsCount}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Google Maps Multi-Stop Route */}
        <div className="lg:col-span-6 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFocusedOrderId(null)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer border ${
                focusedOrderId === null
                  ? 'bg-[#2E7D32] border-[#2E7D32] text-white'
                  : 'bg-[var(--f2h-bg)] border-[var(--f2h-border)] text-[var(--f2h-ink-muted)] hover:border-[#2E7D32]'
              }`}
            >
              All Active Stops
            </button>
            {tasks.map((task) => (
              <button
                key={task.orderId}
                type="button"
                onClick={() => setFocusedOrderId(task.orderId)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-mono font-semibold cursor-pointer border ${
                  focusedOrderId === task.orderId
                    ? 'bg-[#2E7D32] border-[#2E7D32] text-white'
                    : 'bg-[var(--f2h-bg)] border-[var(--f2h-border)] text-[var(--f2h-ink-muted)] hover:border-[#2E7D32]'
                }`}
              >
                {task.orderId}
              </button>
            ))}
          </div>

          {routePlan ? (
            <FarmLiveRouteMap
              origin={routePlan.origin}
              waypoints={routePlan.waypoints}
              destination={routePlan.destination}
              riderPosition={gpsPosition ?? undefined}
              optimizeStops={routePlan.waypoints.length > 1}
              regionCode={region.code}
              heightClass="h-[360px]"
              title={focusedOrderId ? `Route for ${focusedOrderId}` : 'Optimized Multi-Stop Route'}
              fallbackDistanceKm={routePlan.fallbackDistanceKm}
              fallbackEtaMin={routePlan.fallbackEtaMin}
            />
          ) : (
            <div className="h-[360px] rounded-xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)] flex flex-col items-center justify-center p-6 text-center gap-2">
              <MapPin className="w-8 h-8 text-[var(--f2h-ink-subtle)]" aria-hidden="true" />
              <p className="text-sm font-semibold text-[var(--f2h-ink)]">No assigned delivery stops</p>
              <p className="text-xs text-[var(--f2h-ink-muted)]">
                New pickup and drop routes will appear here automatically once orders are assigned.
              </p>
            </div>
          )}
        </div>

        {/* Assigned Tasks & Delivery History */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--f2h-ink)]">Deliveries</h2>
            <div
              role="tablist"
              aria-label="Filter deliveries"
              className="inline-flex p-1 rounded-xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)] text-xs font-semibold"
            >
              {(
                [
                  { id: 'all', label: `All (${tasks.length})` },
                  { id: 'active', label: `Active (${activeStopsCount})` },
                  { id: 'delivered', label: `History (${completedStopsCount})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={taskFilter === item.id}
                  onClick={() => setTaskFilter(item.id)}
                  className={`min-h-[32px] px-3 rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                    taskFilter === item.id
                      ? 'bg-[var(--f2h-surface)] text-[#2E7D32] dark:text-[#81C784] shadow-xs'
                      : 'text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-8 text-center space-y-1.5">
              <p className="text-sm font-semibold text-[var(--f2h-ink)]">
                {taskFilter === 'delivered'
                  ? 'No completed deliveries yet'
                  : taskFilter === 'active'
                    ? 'All assigned stops are completed'
                    : 'No delivery tasks assigned'}
              </p>
              <p className="text-xs text-[var(--f2h-ink-muted)]">
                {taskFilter === 'delivered'
                  ? 'Completed OTP handovers will appear in your history here.'
                  : 'New pickups will appear automatically as orders are dispatched.'}
              </p>
            </div>
          ) : (
            filteredTasks.map((task) => {
              const inputVal = otpInputs[task.orderId] ?? '';
              const isFocused = focusedOrderId === task.orderId;
              return (
                <div
                  key={task.orderId}
                  className={`rounded-2xl bg-[var(--f2h-surface)] border p-5 space-y-4 transition-colors ${
                    isFocused ? 'border-[#2E7D32] shadow-sm' : 'border-[var(--f2h-border)]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-[#2E7D32] dark:text-[#81C784]">
                          {task.orderId}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFocusedOrderId(task.orderId)}
                          className="text-[11px] font-semibold text-[#1565C0] dark:text-[#93C5FD] hover:underline cursor-pointer"
                        >
                          Show on map
                        </button>
                      </div>
                      <div className="text-sm font-semibold text-[var(--f2h-ink)] mt-1 inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#FF6B1A] shrink-0" aria-hidden="true" />
                        {task.dropAddress}
                      </div>
                      <div className="text-xs text-[var(--f2h-ink-muted)] mt-1 tabular-nums">
                        Pickup: {task.pickupFarm} · {task.distanceKm} km · ETA {task.etaMinutes} min · Pay: {formatMoney(task.payoutInr, region)}
                      </div>
                    </div>
                    <span className="text-xs font-bold capitalize px-3 py-1 rounded-lg bg-[var(--f2h-primary-light)] text-[#2E7D32] dark:text-[#81C784] whitespace-nowrap">
                      {task.stage.replace('_', ' ')}
                    </span>
                  </div>

                  {task.stage === 'assigned' && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onConfirmPickup(task.orderId)}
                        className="btn-primary-green min-h-[44px] px-5 rounded-xl bg-[#2E7D32] hover:bg-[#256628] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
                      >
                        <QrCode className="w-4 h-4" aria-hidden="true" />
                        Confirm Pickup (Scan QR)
                      </button>
                    </div>
                  )}

                  {task.stage === 'picked_up' && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--f2h-border)]">
                      <input
                        type="text"
                        value={inputVal}
                        onChange={(e) =>
                          setOtpInputs((prev) => ({ ...prev, [task.orderId]: e.target.value }))
                        }
                        placeholder={`Enter OTP (${task.otp})`}
                        aria-label={`Customer delivery OTP for ${task.orderId}`}
                        className="min-h-[44px] w-44 px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm font-mono tabular-nums text-[var(--f2h-ink)] focus:border-[#FF6B1A] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (inputVal.trim() !== task.otp) {
                            onShowToast(`Please enter customer OTP ${task.otp} to confirm drop.`, 'error');
                            return;
                          }
                          onConfirmDrop(task.orderId);
                        }}
                        className="btn-primary-orange min-h-[44px] px-5 rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Verify OTP & Deliver
                      </button>
                    </div>
                  )}

                  {task.stage === 'delivered' && (
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2E7D32] dark:text-[#81C784]">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Handover verified and payout credited.
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
