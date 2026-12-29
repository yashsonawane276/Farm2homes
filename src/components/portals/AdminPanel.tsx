/**
 * ============================================================================
 * SECTION: ADMIN PANEL WORKSPACE
 * FILE:    src/components/portals/AdminPanel.tsx
 * PURPOSE: Farmer approval queue, product moderation, order oversight, refunds, promotional banners manager, GMV analytics, and support ticket resolution.
 * API/ENV: Protected by AuthGate (admin role — ADMIN_PASSCODE or one-time setup)
 * EDIT:    Add new moderation tables, analytics KPIs, or admin controls here.
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Flag,
  Image as ImageIcon,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type {
  AuthUser,
  Farmer,
  HeroBanner,
  Order,
  Product,
  RegionConfig,
  SupportTicket,
} from '../../types';
import { authApi } from '../../services/api';
import { formatMoney } from '../../utils/commerce';
import { compressImageFile, isSafeImageUrl } from '../../utils/imageUpload';
import { ProduceIllustration } from '../storefront/ProduceVisual';

type AdminTab =
  | 'analytics'
  | 'approvals'
  | 'moderation'
  | 'orders'
  | 'users'
  | 'banners'
  | 'tickets';

export function AdminPanel({
  farmers,
  products,
  orders,
  banners,
  tickets,
  region,
  adminToken,
  onApproveFarmer,
  onModerateProduct,
  onUpdateProductImage,
  onUpdateProductDetails,
  onDeleteProduct,
  onProcessRefund,
  onToggleBanner,
  onResolveTicket,
  activeTab,
  onTabChange,
}: {
  activeTab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
  farmers: Farmer[];
  products: Product[];
  orders: Order[];
  banners: HeroBanner[];
  tickets: SupportTicket[];
  region: RegionConfig;
  adminToken: string;
  onApproveFarmer: (farmerId: string, approve: boolean) => void;
  onModerateProduct: (productId: string, status: Product['moderationStatus']) => void;
  onUpdateProductImage: (productId: string, imageUrl: string | undefined) => void;
  onUpdateProductDetails: (productId: string, updates: { priceInr: number; stock: number }) => void;
  onDeleteProduct: (productId: string) => void;
  onProcessRefund: (orderId: string) => void;
  onToggleBanner: (bannerId: string) => void;
  onResolveTicket: (ticketId: string) => void;
}) {
  const [internalTab, setInternalTab] = useState<AdminTab>('analytics');
  const tab = activeTab ?? internalTab;
  const setTab = (next: AdminTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [urlEditorId, setUrlEditorId] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [registeredUsers, setRegisteredUsers] = useState<Array<AuthUser & { authProvider: string; createdAt: string }>>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const pendingFarmers = farmers.filter((f) => f.verificationStatus === 'pending');
  const gmvInr = orders.reduce((s, o) => s + (o.status === 'cancelled' ? 0 : o.totalInr), 1684200);

  const loadUsers = () => {
    setUsersLoading(true);
    setUsersError(null);
    authApi
      .listUsers(adminToken)
      .then((res) => {
        if (!res.ok || !res.data) {
          setUsersError(res.error ?? 'Could not load registered users.');
          return;
        }
        setRegisteredUsers(res.data.users);
      })
      .catch(() => setUsersError('Unable to reach server.'))
      .finally(() => setUsersLoading(false));
  };

  useEffect(() => {
    if (tab === 'users') {
      loadUsers();
    }
  }, [tab]);

  const handleFilePick = async (productId: string, file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    try {
      const dataUrl = await compressImageFile(file);
      onUpdateProductImage(productId, dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload image.');
    }
  };

  const handleSaveUrl = (productId: string) => {
    const trimmed = urlDraft.trim();
    if (!isSafeImageUrl(trimmed)) {
      setPhotoError('Enter a valid https:// image URL.');
      return;
    }
    setPhotoError(null);
    onUpdateProductImage(productId, trimmed);
    setUrlEditorId(null);
    setUrlDraft('');
  };

  const tabs: Array<{ id: AdminTab; label: string; Icon: typeof BarChart3 }> = [
    { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
    { id: 'approvals', label: `Farmer Queue (${pendingFarmers.length})`, Icon: ShieldCheck },
    { id: 'moderation', label: 'Product Moderation', Icon: Flag },
    { id: 'orders', label: 'Orders & Refunds', Icon: ShoppingCart },
    { id: 'users', label: 'Users', Icon: Users },
    { id: 'banners', label: 'Banners', Icon: ImageIcon },
    { id: 'tickets', label: `Tickets (${tickets.filter((t) => t.status !== 'resolved').length})`, Icon: MessageSquare },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)]">Admin Panel</h1>
        <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">
          Marketplace governance, farmer KYC approvals, moderation, refunds, and analytics.
        </p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-3 border-b border-[var(--f2h-border)]">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id
                ? 'bg-[#1F2A24] text-white dark:bg-[#2E7D32]'
                : 'bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink)] hover:bg-[var(--f2h-primary-light)]'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Gross Merchandise Value', value: formatMoney(gmvInr, region), sub: '+18.4% MoM' },
              { label: 'Active Verified Farmers', value: `${farmers.filter((f) => f.verified).length}`, sub: `${pendingFarmers.length} awaiting review` },
              { label: 'On-Time Delivery Rate', value: '96.4%', sub: 'Avg 14.2 min express' },
              { label: 'Open Support Tickets', value: `${tickets.filter((t) => t.status !== 'resolved').length}`, sub: 'Avg SLA 2.1 hrs' },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5">
                <div className="text-xs font-semibold text-[var(--f2h-ink-muted)]">{k.label}</div>
                <div className="text-2xl font-extrabold text-[var(--f2h-ink)] mt-1 tabular-nums">{k.value}</div>
                <div className="text-xs text-[#2E7D32] dark:text-[#81C784] mt-1">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4">
              <h2 className="font-bold text-lg text-[var(--f2h-ink)]">Top Performing Produce</h2>
              <div className="space-y-3">
                {[
                  { name: 'A2 Gir Cow Farm Milk', share: 88 },
                  { name: 'Shimla Honey Crisp Apples', share: 72 },
                  { name: 'Heirloom Vine Tomatoes', share: 64 },
                  { name: 'Raw Forest Multiflora Honey', share: 48 },
                ].map((item) => (
                  <div key={item.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{item.name}</span>
                      <span className="font-mono tabular-nums">{item.share}% index</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--f2h-surface-muted)] overflow-hidden">
                      <div className="h-full bg-[#2E7D32] rounded-full" style={{ width: `${item.share}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4">
              <h2 className="font-bold text-lg text-[var(--f2h-ink)]">Delivery Performance</h2>
              <div className="space-y-3 text-sm">
                {[
                  { zone: 'Mumbai Hub (400001)', rate: 98, avg: '12 min' },
                  { zone: 'Pune Hub (411004)', rate: 95, avg: '15 min' },
                  { zone: 'Bengaluru Hub (560038)', rate: 96, avg: '14 min' },
                  { zone: 'New Delhi Hub (110003)', rate: 94, avg: '18 min' },
                ].map((z) => (
                  <div key={z.zone} className="flex items-center justify-between py-2 border-b border-[var(--f2h-border)] last:border-b-0">
                    <span className="font-medium text-[var(--f2h-ink)]">{z.zone}</span>
                    <span className="font-mono text-xs text-[#2E7D32] tabular-nums">
                      {z.rate}% on-time · {z.avg}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'approvals' && (
        <div className="space-y-4">
          {farmers.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="font-bold text-base text-[var(--f2h-ink)]">
                  {f.name} · <span className="font-normal text-sm text-[var(--f2h-ink-muted)]">{f.ownerName}</span>
                </div>
                <div className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">
                  {f.location} ({f.pinCode}) · {f.acres} acres · {f.certifications.join(', ')}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {f.verificationStatus === 'verified' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2E7D32] bg-[var(--f2h-primary-light)] px-3 py-1.5 rounded-lg">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Verified
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onApproveFarmer(f.id, true)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#2E7D32] text-white text-xs font-semibold hover:bg-[#256628] cursor-pointer"
                    >
                      Approve Farm
                    </button>
                    <button
                      type="button"
                      onClick={() => onApproveFarmer(f.id, false)}
                      className="min-h-[40px] px-4 rounded-xl border border-[#C62828]/40 text-[#C62828] text-xs font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'moderation' && (
        <div className="space-y-3">
          {photoError && (
            <div role="alert" className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs font-medium text-[#B91C1C]">
              {photoError}
            </div>
          )}
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--f2h-surface-muted)] text-xs font-semibold text-[var(--f2h-ink-muted)]">
                <tr>
                  <th className="px-4 py-3 text-start">Photo & Product</th>
                  <th className="px-4 py-3 text-start">Category</th>
                  <th className="px-4 py-3 text-end">Price</th>
                  <th className="px-4 py-3 text-start">Status</th>
                  <th className="px-4 py-3 text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--f2h-border)]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[var(--f2h-border)]" style={{ backgroundColor: p.bgTone }}>
                          <ProduceIllustration productId={p.id} visualKey={p.visualKey} imageUrl={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="font-semibold text-[var(--f2h-ink)]">{p.name}</div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F5E9] text-[#2E7D32] font-semibold cursor-pointer hover:bg-[#d7ecd8]">
                              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                              Upload Photo
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  void handleFilePick(p.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setUrlEditorId(urlEditorId === p.id ? null : p.id);
                                setUrlDraft(p.imageUrl?.startsWith('http') ? p.imageUrl : '');
                                setPhotoError(null);
                              }}
                              className="text-[var(--f2h-ink-muted)] hover:text-[#2E7D32] font-medium cursor-pointer"
                            >
                              {urlEditorId === p.id ? 'Cancel URL' : 'Use URL'}
                            </button>
                            {p.imageUrl && (
                              <button
                                type="button"
                                onClick={() => onUpdateProductImage(p.id, undefined)}
                                aria-label={`Remove custom photo for ${p.name}`}
                                className="inline-flex items-center gap-0.5 text-[#C62828] hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                                Reset
                              </button>
                            )}
                          </div>
                          {urlEditorId === p.id && (
                            <div className="flex items-center gap-1.5 pt-1">
                              <input
                                type="url"
                                value={urlDraft}
                                onChange={(e) => setUrlDraft(e.target.value)}
                                placeholder="https://example.com/photo.jpg"
                                className="min-h-[32px] w-48 sm:w-56 px-2.5 rounded-lg bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveUrl(p.id)}
                                className="min-h-[32px] px-2.5 rounded-lg bg-[#2E7D32] text-white text-xs font-semibold cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[var(--f2h-ink-muted)]">{p.category}</td>
                    <td className="px-4 py-3 text-end tabular-nums whitespace-nowrap">
                      <div className="inline-flex flex-col items-end gap-1">
                        <label className="inline-flex items-center gap-1 text-[11px] text-[var(--f2h-ink-muted)]">
                          <span>₹</span>
                          <input
                            type="number"
                            min={1}
                            value={p.priceInr}
                            onChange={(e) => {
                              const next = Number(e.target.value);
                              if (Number.isFinite(next) && next > 0) {
                                onUpdateProductDetails(p.id, { priceInr: Math.round(next), stock: p.stock });
                              }
                            }}
                            className="w-16 min-h-[28px] px-1.5 rounded border border-[var(--f2h-border)] bg-[var(--f2h-bg)] text-end text-xs text-[var(--f2h-ink)]"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1 text-[11px] text-[var(--f2h-ink-muted)]">
                          <span>Qty</span>
                          <input
                            type="number"
                            min={0}
                            value={p.stock}
                            onChange={(e) => {
                              const next = Number(e.target.value);
                              if (Number.isFinite(next) && next >= 0) {
                                onUpdateProductDetails(p.id, { priceInr: p.priceInr, stock: Math.round(next) });
                              }
                            }}
                            className="w-16 min-h-[28px] px-1.5 rounded border border-[var(--f2h-border)] bg-[var(--f2h-bg)] text-end text-xs text-[var(--f2h-ink)]"
                          />
                        </label>
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize font-medium">{p.moderationStatus}</td>
                    <td className="px-4 py-3 text-end space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onModerateProduct(p.id, 'approved')}
                        className="text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onModerateProduct(p.id, 'flagged')}
                        className="text-xs font-semibold text-[#B45309] hover:underline cursor-pointer"
                      >
                        Flag
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(p.id)}
                        className="text-xs font-semibold text-[#C62828] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-8 text-center text-sm text-[var(--f2h-ink-muted)]">
              No marketplace orders recorded yet.
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono font-bold text-sm text-[#2E7D32] dark:text-[#81C784]">{o.id}</div>
                  <div className="text-xs text-[var(--f2h-ink-muted)]">
                    {o.address.recipient} · Status: <strong className="capitalize text-[var(--f2h-ink)]">{o.status.replace(/_/g, ' ')}</strong> · Refund: {o.refundStatus ?? 'none'}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold tabular-nums">{formatMoney(o.totalInr, region)}</span>
                  {o.refundStatus !== 'refunded' && (
                    <button
                      type="button"
                      onClick={() => onProcessRefund(o.id)}
                      className="btn-tactile min-h-[38px] px-3.5 rounded-lg border border-[#C62828]/40 text-[#C62828] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1B1B] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Issue Refund
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-[var(--f2h-ink-muted)] tabular-nums">
              Live registered accounts stored in PostgreSQL ({registeredUsers.length})
            </p>
            <button
              type="button"
              onClick={loadUsers}
              disabled={usersLoading}
              className="btn-tactile min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[var(--f2h-border)] bg-[var(--f2h-surface)] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${usersLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh
            </button>
          </div>
          {usersError && (
            <div role="alert" className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1B1B] border border-[#FECACA] dark:border-[#7F1D1D] px-4 py-2.5 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
              {usersError}
            </div>
          )}
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--f2h-surface-muted)] text-xs font-semibold text-[var(--f2h-ink-muted)]">
                <tr>
                  <th className="px-4 py-3 text-start">Name</th>
                  <th className="px-4 py-3 text-start">Email</th>
                  <th className="px-4 py-3 text-start">Role</th>
                  <th className="px-4 py-3 text-start">Sign-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--f2h-border)]">
                {usersLoading && registeredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-xs text-[var(--f2h-ink-muted)]">
                      Loading users from PostgreSQL...
                    </td>
                  </tr>
                ) : registeredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-xs text-[var(--f2h-ink-muted)]">
                      No registered accounts found yet.
                    </td>
                  </tr>
                ) : (
                  registeredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-semibold">{u.name}</td>
                      <td className="px-4 py-3 text-[var(--f2h-ink-muted)]">{u.email}</td>
                      <td className="px-4 py-3 capitalize font-medium text-[#2E7D32]">{u.role}</td>
                      <td className="px-4 py-3 capitalize text-[var(--f2h-ink-muted)]">{u.authProvider}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'banners' && (
        <div className="space-y-3">
          {banners.map((b) => (
            <div key={b.id} className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-base text-[var(--f2h-ink)]">{b.title}</h3>
                <p className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">{b.accentLabel} · CTA: {b.ctaLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => onToggleBanner(b.id)}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
                  b.active ? 'bg-[#2E7D32] text-white' : 'bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-muted)]'
                }`}
              >
                {b.active ? 'Active on Home' : 'Hidden'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-mono text-xs font-bold text-[#2E7D32]">{t.id} · {t.category}</div>
                <div className="font-bold text-sm text-[var(--f2h-ink)] mt-0.5">{t.subject}</div>
                <div className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">{t.user}: {t.message}</div>
              </div>
              {t.status === 'resolved' ? (
                <span className="text-xs font-bold text-[#2E7D32]">Resolved</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onResolveTicket(t.id)}
                  className="min-h-[38px] px-4 rounded-lg bg-[#2E7D32] text-white text-xs font-semibold cursor-pointer"
                >
                  Mark Resolved
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
