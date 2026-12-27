/**
 * ============================================================================
 * SECTION: DELIVERY PARTNER VIEW
 * FILE:    src/components/portals/DeliveryPartnerView.tsx
 * PURPOSE: Availability toggle, assigned order queue, live Google Maps route, pickup & OTP/QR drop confirmation, and earnings summary.
 * API/ENV: Protected by AuthGate (delivery role) | Uses FarmLiveRouteMap (VITE_GOOGLE_MAPS_API_KEY)
 * EDIT:    Customize handover verification steps or partner earnings widgets here.
 * ============================================================================
 */
import { useState } from 'react';
import { CheckCircle2, MapPin, QrCode, Wallet } from 'lucide-react';
import type { DeliveryTask, RegionConfig } from '../../types';
import { formatMoney } from '../../utils/commerce';
import { FarmLiveRouteMap, HUB_AND_DROP_BY_PIN } from '../maps/FarmMap';

export function DeliveryPartnerView({
  tasks,
  region,
  onConfirmPickup,
  onConfirmDrop,
  onShowToast,
}: {
  tasks: DeliveryTask[];
  region: RegionConfig;
  onConfirmPickup: (orderId: string) => void;
  onConfirmDrop: (orderId: string) => void;
  onShowToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  const [online, setOnline] = useState(true);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const completedEarnings = tasks
    .filter((t) => t.stage === 'delivered')
    .reduce((s, t) => s + t.payoutInr, 420);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)]">
            Delivery Partner View
          </h1>
          <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">
            Rohan Shinde · Express Fresh Fleet · Zone 400001
          </p>
        </div>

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

      {/* Earnings Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5">
          <div className="text-xs font-semibold text-[var(--f2h-ink-muted)] inline-flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-[#2E7D32]" aria-hidden="true" />
            Today's Earnings
          </div>
          <div className="text-2xl font-extrabold text-[var(--f2h-ink)] mt-1 tabular-nums">
            {formatMoney(completedEarnings, region)}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5">
          <div className="text-xs font-semibold text-[var(--f2h-ink-muted)]">Assigned Stops</div>
          <div className="text-2xl font-extrabold text-[var(--f2h-ink)] mt-1 tabular-nums">
            {tasks.filter((t) => t.stage !== 'delivered').length}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5">
          <div className="text-xs font-semibold text-[var(--f2h-ink-muted)]">On-Time Rating</div>
          <div className="text-2xl font-extrabold text-[#2E7D32] mt-1 tabular-nums">4.9 ★</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Real Interactive Google Maps Multi-Stop Route */}
        <div className="lg:col-span-6 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-4 sm:p-5">
          <FarmLiveRouteMap
            origin={HUB_AND_DROP_BY_PIN['400001'].hub}
            waypoints={[HUB_AND_DROP_BY_PIN['400001'].riderMid]}
            destination={HUB_AND_DROP_BY_PIN['400001'].drop}
            riderPosition={HUB_AND_DROP_BY_PIN['400001'].riderMid}
            regionCode={region.code}
            heightClass="h-[360px]"
            title="Optimized Multi-Stop Route"
            fallbackDistanceKm={tasks.reduce((sum, t) => sum + t.distanceKm, 0)}
            fallbackEtaMin={tasks[0]?.etaMinutes ?? 12}
          />
        </div>

        {/* Assigned Tasks */}
        <div className="lg:col-span-6 space-y-4">
          {tasks.map((task) => {
            const inputVal = otpInputs[task.orderId] ?? '';
            return (
              <div
                key={task.orderId}
                className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono font-bold text-sm text-[#2E7D32]">{task.orderId}</div>
                    <div className="text-sm font-semibold text-[var(--f2h-ink)] mt-1 inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#FF6B1A]" aria-hidden="true" />
                      {task.dropAddress}
                    </div>
                    <div className="text-xs text-[var(--f2h-ink-muted)] mt-1 tabular-nums">
                      Pickup: {task.pickupFarm} · {task.distanceKm} km · ETA {task.etaMinutes} min · Pay: {formatMoney(task.payoutInr, region)}
                    </div>
                  </div>
                  <span className="text-xs font-bold capitalize px-3 py-1 rounded-lg bg-[var(--f2h-primary-light)] text-[#2E7D32]">
                    {task.stage.replace('_', ' ')}
                  </span>
                </div>

                {task.stage === 'assigned' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onConfirmPickup(task.orderId)}
                      className="min-h-[44px] px-5 rounded-xl bg-[#2E7D32] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-2"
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
                      className="min-h-[44px] w-44 px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm font-mono tabular-nums"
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
                      className="min-h-[44px] px-5 rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] text-white text-sm font-semibold cursor-pointer"
                    >
                      Verify OTP & Deliver
                    </button>
                  </div>
                )}

                {task.stage === 'delivered' && (
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2E7D32]">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Handover verified and payout credited.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
