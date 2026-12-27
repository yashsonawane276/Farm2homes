/**
 * ============================================================================
 * SECTION: CHECKOUT & PAYMENT SELECTION PAGE
 * FILE:    src/components/storefront/CheckoutView.tsx
 * PURPOSE: Address book/add form, delivery slot picker, PhonePe / Paytm / Google Pay / UPI QR selectors, Farm Coins slider, referral code, and PaymentGatewayModal launch.
 * API/ENV: paymentsApi (POST /api/payments/create) before placing UPI orders
 * EDIT:    Edit delivery slot windows, default payment option, or coin redemption cap here.
 * ============================================================================
 */
import { useState } from 'react';
import { CreditCard, Loader2, MapPin, QrCode, ShieldCheck, Wallet, Banknote } from 'lucide-react';
import type { CartItem, PaymentMethod, Product, RegionConfig, SavedAddress } from '../../types';
import { calculateCartSummary, formatMoney } from '../../utils/commerce';
import { paymentsApi, type PaymentIntentResponse, type PaymentProvider } from '../../services/api';
import { PaymentFailedState } from '../layout/StateViews';
import { PaymentGatewayModal, PROVIDER_META } from './PaymentGatewayModal';

interface CheckoutViewProps {
  cart: CartItem[];
  products: Product[];
  addresses: SavedAddress[];
  region: RegionConfig;
  couponCode: string;
  coinsBalance: number;
  onAddAddress: (address: Omit<SavedAddress, 'id'>) => void;
  onPlaceOrder: (payload: {
    address: SavedAddress;
    slot: string;
    paymentMethod: PaymentMethod;
    transactionRef?: string;
    coinsUsed: number;
  }) => void;
  onBackToCart: () => void;
}

const SLOTS = [
  'Today, 8:00 AM – 9:30 AM (Express)',
  'Today, 5:00 PM – 6:30 PM',
  'Tomorrow, 7:00 AM – 8:30 AM',
  'Tomorrow, 10:30 AM – 12:00 PM',
];

export function CheckoutView({
  cart,
  products,
  addresses,
  region,
  couponCode,
  coinsBalance,
  onAddAddress,
  onPlaceOrder,
  onBackToCart,
}: CheckoutViewProps) {
  const [selectedAddressId, setSelectedAddressId] = useState(addresses[0]?.id ?? '');
  const [showNewAddress, setShowNewAddress] = useState(addresses.length === 0);
  const [newLabel, setNewLabel] = useState('Home');
  const [newRecipient, setNewRecipient] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLine1, setNewLine1] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPin, setNewPin] = useState('');
  const [addrError, setAddrError] = useState('');

  const [slot, setSlot] = useState(SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('phonepe');
  const [upiId, setUpiId] = useState('');
  const [upiError, setUpiError] = useState('');
  const [initiatingPayment, setInitiatingPayment] = useState(false);
  const [activeIntent, setActiveIntent] = useState<PaymentIntentResponse | null>(null);
  const [coinsToUse, setCoinsToUse] = useState(0);
  const [referralCode, setReferralCode] = useState('');
  const [paymentFailed, setPaymentFailed] = useState(false);

  const isUpiGateway =
    paymentMethod === 'phonepe' ||
    paymentMethod === 'paytm' ||
    paymentMethod === 'gpay' ||
    paymentMethod === 'upi';

  const summary = calculateCartSummary(cart, products, region, couponCode, coinsToUse);
  const maxCoins = Math.min(coinsBalance, Math.floor(summary.subtotalInr * 0.2));
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) ?? addresses[0];

  const handleSaveNewAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecipient.trim() || !newPhone.trim() || !newLine1.trim() || !newCity.trim() || !newPin.trim()) {
      setAddrError('Please fill in all address fields before saving.');
      return;
    }
    setAddrError('');
    onAddAddress({
      label: newLabel,
      recipient: newRecipient.trim(),
      phone: newPhone.trim(),
      line1: newLine1.trim(),
      city: newCity.trim(),
      pinCode: newPin.trim(),
    });
    setNewRecipient('');
    setNewPhone('');
    setNewLine1('');
    setNewCity('');
    setNewPin('');
    setShowNewAddress(false);
  };

  const handleSubmitOrder = async () => {
    if (!selectedAddress) {
      setShowNewAddress(true);
      setAddrError('Please select or add a delivery address.');
      return;
    }
    setPaymentFailed(false);
    setUpiError('');

    if (isUpiGateway) {
      setInitiatingPayment(true);
      try {
        const provider = paymentMethod as PaymentProvider;
        const amountConverted = Math.round(summary.totalInr * region.rateFromInr * 100) / 100;
        const res = await paymentsApi.create({
          provider,
          amount: region.code === 'IN' ? Math.round(summary.totalInr * 100) / 100 : amountConverted,
          currency: region.currency,
          payerVpa: upiId.trim() || undefined,
          note: `Fam2Home Order (${cart.reduce((s, i) => s + i.quantity, 0)} items)`,
        });
        if (!res.ok || !res.data) {
          setUpiError(res.error ?? 'Could not initialize payment gateway. Please try again.');
          return;
        }
        setActiveIntent(res.data);
      } catch {
        setUpiError('Unable to reach payment gateway server. Please try again.');
      } finally {
        setInitiatingPayment(false);
      }
      return;
    }

    onPlaceOrder({
      address: selectedAddress,
      slot,
      paymentMethod,
      coinsUsed: coinsToUse,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)]">Checkout</h1>
          <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">
            Secure farm-direct checkout with transparent pricing.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToCart}
          className="text-sm font-semibold text-[#2E7D32] hover:underline cursor-pointer"
        >
          Back to Basket
        </button>
      </div>

      {paymentFailed && (
        <div className="mb-6">
          <PaymentFailedState
            amountLabel={formatMoney(summary.totalInr, region)}
            onRetry={handleSubmitOrder}
            onSwitchCod={() => {
              setPaymentMethod('cod');
              setPaymentFailed(false);
            }}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Delivery Address */}
          <section className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--f2h-ink)] inline-flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#2E7D32]" aria-hidden="true" />
                1. Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddress((v) => !v)}
                className="text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
              >
                {showNewAddress ? 'Cancel' : '+ Add New Address'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => setSelectedAddressId(addr.id)}
                  className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                    selectedAddress?.id === addr.id
                      ? 'border-[#2E7D32] bg-[var(--f2h-primary-light)]'
                      : 'border-[var(--f2h-border)] bg-[var(--f2h-bg)]'
                  }`}
                >
                  <div className="font-bold text-sm text-[var(--f2h-ink)]">
                    {addr.label} · {addr.recipient}
                  </div>
                  <div className="text-xs text-[var(--f2h-ink-muted)] mt-1">
                    {addr.line1}, {addr.city} – {addr.pinCode}
                  </div>
                  <div className="text-xs text-[var(--f2h-ink-subtle)] mt-0.5 tabular-nums">
                    {addr.phone}
                  </div>
                </button>
              ))}
            </div>

            {showNewAddress && (
              <form onSubmit={handleSaveNewAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--f2h-border)]">
                <input
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label (Home / Office)"
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                />
                <input
                  value={newRecipient}
                  onChange={(e) => setNewRecipient(e.target.value)}
                  placeholder="Recipient Full Name"
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                />
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Mobile Phone"
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                />
                <input
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="PIN / Postal Code"
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                />
                <input
                  value={newLine1}
                  onChange={(e) => setNewLine1(e.target.value)}
                  placeholder="Street, Apartment / House No."
                  className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                />
                <input
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="City"
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] rounded-xl bg-[#2E7D32] text-white text-sm font-semibold hover:bg-[#256628] cursor-pointer"
                >
                  Save Address
                </button>
                {addrError && (
                  <p className="sm:col-span-2 text-xs font-medium text-[#C62828]">{addrError}</p>
                )}
              </form>
            )}
          </section>

          {/* 2. Delivery Slot */}
          <section className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-4">
            <h2 className="text-lg font-bold text-[var(--f2h-ink)]">2. Delivery Slot</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SLOTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSlot(s)}
                  className={`min-h-[48px] px-4 rounded-xl border text-sm font-medium text-start cursor-pointer transition-colors ${
                    slot === s
                      ? 'border-[#2E7D32] bg-[var(--f2h-primary-light)] text-[#2E7D32] font-semibold'
                      : 'border-[var(--f2h-border)] bg-[var(--f2h-bg)] text-[var(--f2h-ink)]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </section>

          {/* 3. Payment Method */}
          <section className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[var(--f2h-ink)]">3. Payment Method</h2>
              <span className="text-xs font-medium text-[#2E7D32] bg-[var(--f2h-primary-light)] px-2.5 py-1 rounded-lg">
                PhonePe · Paytm · Google Pay Supported
              </span>
            </div>

            {/* Dedicated UPI App Gateways */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['phonepe', 'paytm', 'gpay', 'upi'] as const).map((provider) => {
                const meta = PROVIDER_META[provider];
                const selected = paymentMethod === provider;
                return (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(provider);
                      setUpiError('');
                    }}
                    className={`rounded-xl border p-4 flex items-center gap-3 text-start cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#2E7D32] bg-[var(--f2h-primary-light)] ring-1 ring-[#2E7D32]/25'
                        : 'border-[var(--f2h-border)] bg-[var(--f2h-bg)] hover:border-[#2E7D32]/40'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl ${meta.brandBg} ${meta.brandText} flex items-center justify-center font-black text-sm shrink-0 shadow-xs`}
                      aria-hidden="true"
                    >
                      {provider === 'upi' ? <QrCode className="w-5 h-5" /> : meta.shortLabel}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[var(--f2h-ink)]">{meta.name}</div>
                      <div className="text-xs text-[var(--f2h-ink-muted)] truncate">{meta.tagline}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {isUpiGateway && (
              <div className="rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] p-4 space-y-3 text-xs text-[var(--f2h-ink-muted)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-[var(--f2h-ink)]">
                    Pay instantly using {PROVIDER_META[paymentMethod as PaymentProvider].name}
                  </div>
                  <span className="text-[11px] font-medium text-[#2E7D32]">
                    Zero fee · Instant QR & App Link
                  </span>
                </div>
                <div className="space-y-1">
                  <label htmlFor="upi-vpa-input" className="text-xs font-medium text-[var(--f2h-ink)] block">
                    Your UPI ID (Optional — or scan QR on the next step)
                  </label>
                  <input
                    id="upi-vpa-input"
                    type="text"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                      if (upiError) setUpiError('');
                    }}
                    placeholder={PROVIDER_META[paymentMethod as PaymentProvider].handleHint}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] font-mono focus:border-[#2E7D32] focus:outline-none"
                  />
                  {upiError && (
                    <p className="text-xs font-medium text-[#C62828]">{upiError}</p>
                  )}
                </div>
              </div>
            )}

            {/* Other Payment Methods */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--f2h-border)]">
              {[
                { id: 'card' as const, label: 'Card', desc: 'Visa, Mastercard, RuPay', Icon: CreditCard },
                { id: 'wallet' as const, label: 'Fam2Home Wallet', desc: 'One-tap balance pay', Icon: Wallet },
                { id: 'cod' as const, label: 'Cash on Delivery', desc: 'Pay on arrival', Icon: Banknote },
              ].map(({ id, label, desc, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(id);
                    setUpiError('');
                  }}
                  className={`rounded-xl border p-3.5 flex items-center gap-3 text-start cursor-pointer transition-colors ${
                    paymentMethod === id
                      ? 'border-[#2E7D32] bg-[var(--f2h-primary-light)]'
                      : 'border-[var(--f2h-border)] bg-[var(--f2h-bg)]'
                  }`}
                >
                  <Icon className="w-5 h-5 text-[#2E7D32] shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-bold text-sm text-[var(--f2h-ink)]">{label}</div>
                    <div className="text-xs text-[var(--f2h-ink-muted)]">{desc}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* Rewards & Referral */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--f2h-border)]">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--f2h-ink)] flex justify-between">
                  <span>Redeem Farm Coins (Balance: {coinsBalance})</span>
                  <span className="font-mono text-[#2E7D32]">−{formatMoney(coinsToUse, region)}</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={maxCoins}
                  value={coinsToUse}
                  onChange={(e) => setCoinsToUse(Number(e.target.value))}
                  className="w-full accent-[#2E7D32]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ref-code" className="text-xs font-semibold text-[var(--f2h-ink)] block">
                  Referral Code (Optional)
                </label>
                <input
                  id="ref-code"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="FARMFRIEND50"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm font-mono uppercase"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Review Box */}
        <aside className="lg:col-span-4 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-5 shadow-sm lg:sticky lg:top-20">
          <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Order Review</h2>
          <dl className="space-y-2.5 text-sm tabular-nums">
            <div className="flex justify-between">
              <dt className="text-[var(--f2h-ink-muted)]">Items ({cart.reduce((s, i) => s + i.quantity, 0)})</dt>
              <dd>{formatMoney(summary.subtotalInr, region)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--f2h-ink-muted)]">Delivery</dt>
              <dd className="text-[#2E7D32]">
                {summary.deliveryFeeInr === 0 ? 'Free' : formatMoney(summary.deliveryFeeInr, region)}
              </dd>
            </div>
            {summary.discountInr > 0 && (
              <div className="flex justify-between text-[#2E7D32]">
                <dt>Coupon & Coins</dt>
                <dd>−{formatMoney(summary.discountInr, region)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[var(--f2h-ink-muted)]">Tax ({region.taxRate}%)</dt>
              <dd>{formatMoney(summary.taxInr, region)}</dd>
            </div>
            <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-[var(--f2h-border)]">
              <dt>Payable Total</dt>
              <dd>{formatMoney(summary.totalInr, region)}</dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={initiatingPayment}
            onClick={handleSubmitOrder}
            className="w-full min-h-[48px] rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] disabled:opacity-75 text-white font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            {initiatingPayment && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {initiatingPayment
              ? 'Opening payment gateway...'
              : isUpiGateway
                ? `Pay with ${PROVIDER_META[paymentMethod as PaymentProvider].name} · ${formatMoney(summary.totalInr, region)}`
                : `Place Order · ${formatMoney(summary.totalInr, region)}`}
          </button>

          <button
            type="button"
            onClick={() => setPaymentFailed(true)}
            className="w-full text-xs text-[var(--f2h-ink-subtle)] hover:text-[#C62828] cursor-pointer"
          >
            Preview payment failure state
          </button>

          <div className="flex items-center gap-2 text-xs text-[var(--f2h-ink-muted)] pt-2 border-t border-[var(--f2h-border)]">
            <ShieldCheck className="w-4 h-4 text-[#2E7D32] shrink-0" aria-hidden="true" />
            <span>SSL encrypted checkout · Easy 24-hour refund guarantee</span>
          </div>
        </aside>
      </div>

      {activeIntent && selectedAddress && (
        <PaymentGatewayModal
          intent={activeIntent}
          amountLabel={formatMoney(summary.totalInr, region)}
          onSuccess={(verified) => {
            setActiveIntent(null);
            onPlaceOrder({
              address: selectedAddress,
              slot,
              paymentMethod,
              transactionRef: verified.transactionRef,
              coinsUsed: coinsToUse,
            });
          }}
          onFailed={() => {
            setActiveIntent(null);
            setPaymentFailed(true);
          }}
          onClose={() => setActiveIntent(null)}
        />
      )}
    </div>
  );
}
