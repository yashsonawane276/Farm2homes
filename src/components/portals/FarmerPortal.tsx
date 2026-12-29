/**
 * ============================================================================
 * SECTION: FARMER PORTAL WORKSPACE
 * FILE:    src/components/portals/FarmerPortal.tsx
 * PURPOSE: Farmer onboarding/verification status, sales charts (7/30d), product add/edit & CSV bulk upload, incoming orders/packing checklist, payouts, and farm profile editor.
 * API/ENV: Protected by AuthGate (farmer role) | Uses parseProductCsv() from utils/commerce.ts
 * EDIT:    Add new inventory fields, payout columns, or onboarding steps here.
 * ============================================================================
 */
import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  LayoutDashboard,
  PackagePlus,
  ShoppingBag,
  Star,
  Upload,
  UserPlus,
  Wallet,
} from 'lucide-react';
import type {
  Category,
  Farmer,
  Order,
  PayoutRecord,
  Product,
  RegionConfig,
  Review,
  UnitType,
} from '../../types';
import { CATEGORIES, SALES_30D, SALES_7D } from '../../data/seed';
import { formatMoney, parseProductCsv } from '../../utils/commerce';
import { compressImageFile, isSafeImageUrl } from '../../utils/imageUpload';
import { ProduceIllustration } from '../storefront/ProduceVisual';
import { FarmerPendingBanner } from '../layout/StateViews';

type FarmerTab = 'dashboard' | 'products' | 'orders' | 'earnings' | 'profile' | 'onboarding';

export function FarmerPortal({
  farmers,
  activeFarmerId,
  products,
  orders,
  payouts,
  reviews,
  region,
  onSelectFarmer,
  onAddProduct,
  onToggleProductActive,
  onUpdateProductImage,
  onDeleteProduct,
  onBulkAddProducts,
  onUpdateOrderAccept,
  onTogglePackingItem,
  onDispatchOrder,
  onSubmitOnboarding,
  onGoAdmin,
  onShowToast,
  activeTab,
  onTabChange,
}: {
  activeTab?: FarmerTab;
  onTabChange?: (tab: FarmerTab) => void;
  farmers: Farmer[];
  activeFarmerId: string;
  products: Product[];
  orders: Order[];
  payouts: PayoutRecord[];
  reviews: Review[];
  region: RegionConfig;
  onSelectFarmer: (id: string) => void;
  onAddProduct: (p: Omit<Product, 'id' | 'rating' | 'reviewCount' | 'moderationStatus'>) => void;
  onToggleProductActive: (id: string) => void;
  onUpdateProductImage: (id: string, imageUrl: string | undefined) => void;
  onDeleteProduct: (id: string) => void;
  onBulkAddProducts: (
    rows: Array<{
      name: string;
      category: Category;
      priceInr: number;
      baseUnit: UnitType;
      stock: number;
      organic: boolean;
      description: string;
    }>,
  ) => void;
  onUpdateOrderAccept: (orderId: string, accepted: boolean) => void;
  onTogglePackingItem: (orderId: string, productId: string) => void;
  onDispatchOrder: (orderId: string) => void;
  onSubmitOnboarding: (farm: {
    name: string;
    ownerName: string;
    location: string;
    pinCode: string;
    acres: number;
    cert: string;
    bankLast4: string;
  }) => void;
  onGoAdmin: () => void;
  onShowToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  const [internalTab, setInternalTab] = useState<FarmerTab>('dashboard');
  const tab = activeTab ?? internalTab;
  const setTab = (next: FarmerTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [chartRange, setChartRange] = useState<'7d' | '30d'>('7d');

  // Add product form state
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState<Category>('Vegetables');
  const [pPrice, setPPrice] = useState('90');
  const [pUnit, setPUnit] = useState<UnitType>('kg');
  const [pStock, setPStock] = useState('25');
  const [pOrganic, setPOrganic] = useState(true);
  const [pDesc, setPDesc] = useState('');
  const [pImageUrl, setPImageUrl] = useState<string>('');
  const [csvText, setCsvText] = useState(
    'name,category,price,unit,stock,organic,description\nSweet Corn,Vegetables,65,piece,40,true,Picked at sunrise\nOrganic Okra,Vegetables,72,kg,30,true,Tender green bhindi',
  );
  const [csvErrors, setCsvErrors] = useState<string[]>([]);

  // Onboarding form
  const [obName, setObName] = useState('');
  const [obOwner, setObOwner] = useState('');
  const [obLocation, setObLocation] = useState('');
  const [obPin, setObPin] = useState('');
  const [obAcres, setObAcres] = useState('12');
  const [obCert, setObCert] = useState('NPOP Organic');
  const [obBank, setObBank] = useState('');

  const farmer = farmers.find((f) => f.id === activeFarmerId) ?? farmers[0];
  const myProducts = products.filter((p) => p.farmerId === farmer.id);
  const myLowStock = myProducts.filter((p) => p.stock < 15);
  const myOrders = orders.filter((o) => o.items.some((i) => i.farmerId === farmer.id));
  const myPayouts = payouts.filter((p) => p.farmerId === farmer.id);
  const chartData = chartRange === '7d' ? SALES_7D : SALES_30D;
  const maxRev = Math.max(...chartData.map((d) => d.revenue));

  const tabs: Array<{ id: FarmerTab; label: string; Icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { id: 'products', label: `Products (${myProducts.length})`, Icon: PackagePlus },
    { id: 'orders', label: `Orders (${myOrders.length})`, Icon: ShoppingBag },
    { id: 'earnings', label: 'Earnings', Icon: Wallet },
    { id: 'profile', label: 'Reviews & Farm', Icon: Star },
    { id: 'onboarding', label: 'Onboarding', Icon: UserPlus },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)]">Farmer Portal</h1>
          <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">
            Manage harvest listings, packing checklists, payouts, and farm profile.
          </p>
        </div>

        <label className="text-xs font-medium text-[var(--f2h-ink-muted)] flex items-center gap-2">
          <span>Active Farm:</span>
          <select
            value={farmer.id}
            onChange={(e) => onSelectFarmer(e.target.value)}
            className="min-h-[40px] px-3 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-sm font-semibold text-[var(--f2h-ink)]"
          >
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.verificationStatus})
              </option>
            ))}
          </select>
        </label>
      </div>

      {farmer.verificationStatus === 'pending' && (
        <FarmerPendingBanner farmName={farmer.name} onGoAdmin={onGoAdmin} />
      )}

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-3 border-b border-[var(--f2h-border)]">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id
                ? 'bg-[#2E7D32] text-white'
                : 'bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink)] hover:bg-[var(--f2h-primary-light)]'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Today's Orders", value: `${myOrders.length}`, note: 'Direct household baskets' },
              {
                label: 'Total Farm Earnings',
                value: formatMoney(farmer.totalSalesInr, region),
                note: `Next payout: ${farmer.nextPayoutDate}`,
              },
              {
                label: 'Active Listings',
                value: `${myProducts.filter((p) => p.active).length}/${myProducts.length}`,
                note: 'Live on storefront',
              },
              {
                label: 'Low-Stock Alerts',
                value: `${myLowStock.length}`,
                note: myLowStock.length ? 'Replenish soon' : 'All stocked',
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5"
              >
                <div className="text-xs font-semibold text-[var(--f2h-ink-muted)]">{kpi.label}</div>
                <div className="text-2xl font-extrabold text-[var(--f2h-ink)] mt-1 tabular-nums">
                  {kpi.value}
                </div>
                <div className="text-xs text-[#2E7D32] dark:text-[#81C784] mt-1">{kpi.note}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Sales SVG Chart */}
            <div className="lg:col-span-8 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Farm-Gate Sales</h2>
                <div className="inline-flex rounded-lg bg-[var(--f2h-surface-muted)] p-0.5 text-xs font-semibold">
                  {(['7d', '30d'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setChartRange(r)}
                      className={`px-3 py-1 rounded-md cursor-pointer ${
                        chartRange === r
                          ? 'bg-[var(--f2h-surface)] text-[#2E7D32] shadow-sm'
                          : 'text-[var(--f2h-ink-muted)]'
                      }`}
                    >
                      {r === '7d' ? '7 Days' : '30 Days'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-56 grid grid-cols-7 gap-2 sm:gap-4 pt-4">
                {chartData.map((d) => {
                  const pct = Math.max(10, Math.round((d.revenue / maxRev) * 100));
                  return (
                    <div key={d.label} className="flex flex-col items-center h-full">
                      <span className="text-[11px] font-mono text-[var(--f2h-ink-muted)] tabular-nums mb-1.5 whitespace-nowrap">
                        {formatMoney(d.revenue, region)}
                      </span>
                      <div className="w-full flex-1 flex items-end justify-center min-h-[120px]">
                        <div
                          className="w-full max-w-[48px] rounded-t-xl bg-[#2E7D32] hover:bg-[#FF6B1A] transition-colors"
                          style={{ height: `${pct}%` }}
                          title={`${d.label}: ${formatMoney(d.revenue, region)} (${d.orders} orders)`}
                        />
                      </div>
                      <span className="text-xs font-medium text-[var(--f2h-ink-muted)] mt-2">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Alerts & Actions */}
            <div className="lg:col-span-4 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Low-Stock Alerts</h2>
              {myLowStock.length === 0 ? (
                <p className="text-sm text-[var(--f2h-ink-muted)]">All harvest stocks look healthy.</p>
              ) : (
                <ul className="space-y-3">
                  {myLowStock.map((p) => (
                    <li
                      key={p.id}
                      className="rounded-xl bg-[#FFF8E1] dark:bg-[#332B15] p-3 flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-[var(--f2h-ink)]">
                        <AlertCircle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0" aria-hidden="true" />
                        {p.name}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#B45309] dark:text-[#FCD34D] tabular-nums whitespace-nowrap">
                        {p.stock} left
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                onClick={() => setTab('products')}
                className="w-full min-h-[44px] rounded-xl bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#E55A0E] cursor-pointer"
              >
                + Add Fresh Harvest
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Add New Product Form (< 3 min flow) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const priceNum = Number(pPrice);
                const stockNum = Number(pStock);
                if (!pName.trim() || !Number.isFinite(priceNum) || priceNum <= 0) {
                  onShowToast('Enter a valid product name and price.', 'error');
                  return;
                }
                onAddProduct({
                  name: pName.trim(),
                  category: pCat,
                  farmerId: farmer.id,
                  description:
                    pDesc.trim() || `Freshly harvested ${pName.trim()} from ${farmer.name}.`,
                  priceInr: priceNum,
                  mrpInr: Math.round(priceNum * 1.18),
                  baseUnit: pUnit,
                  unitLabel: pUnit === 'g' ? '500 g' : `1 ${pUnit}`,
                  pricePerKgInr: pUnit === 'kg' ? priceNum : undefined,
                  availableUnits: pUnit === 'kg' ? ['kg', 'g'] : [pUnit],
                  stock: Math.max(0, stockNum),
                  harvestDate: new Date().toISOString().slice(0, 10),
                  shelfLifeDays: 5,
                  organic: pOrganic,
                  pesticideFree: true,
                  deliveryMinutes: 15,
                  active: true,
                  visualKey: pCat === 'Fruits' ? 'apples' : pCat === 'Dairy' ? 'milk' : 'spinach',
                  imageUrl: pImageUrl.trim() && isSafeImageUrl(pImageUrl.trim()) ? pImageUrl.trim() : undefined,
                  bgTone: '#EEF6EE',
                  nutrition: {
                    calories: '32 kcal / 100g',
                    protein: '1.8 g',
                    carbs: '6.2 g',
                    fiber: '2.1 g',
                    vitaminHighlight: 'Fresh harvest micronutrients',
                  },
                });
                setPName('');
                setPDesc('');
                setPImageUrl('');
              }}
              className="lg:col-span-7 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Add New Produce Listing</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Product Name (e.g., Fresh Broccoli)"
                  required
                  className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                />
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-[var(--f2h-border)] p-3 bg-[var(--f2h-bg)]">
                  {pImageUrl && isSafeImageUrl(pImageUrl) ? (
                    <img src={pImageUrl} alt="Preview" className="w-14 h-14 rounded-lg object-cover border border-[var(--f2h-border)]" />
                  ) : null}
                  <label className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#E8F5E9] text-[#2E7D32] text-xs font-semibold cursor-pointer hover:bg-[#d7ecd8]">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Choose Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const compressed = await compressImageFile(file);
                          setPImageUrl(compressed);
                        } catch (err) {
                          onShowToast(err instanceof Error ? err.message : 'Invalid photo.', 'error');
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <input
                    type="url"
                    value={pImageUrl.startsWith('data:') ? '' : pImageUrl}
                    onChange={(e) => setPImageUrl(e.target.value)}
                    placeholder="Or paste https:// image URL"
                    className="flex-1 min-w-[160px] min-h-[36px] px-2.5 rounded-lg bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-xs"
                  />
                  {pImageUrl && (
                    <button
                      type="button"
                      onClick={() => setPImageUrl('')}
                      className="text-xs font-semibold text-[#C62828] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <select
                  value={pCat}
                  onChange={(e) => setPCat(e.target.value as Category)}
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={pUnit}
                  onChange={(e) => setPUnit(e.target.value as UnitType)}
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                >
                  <option value="kg">Per kg</option>
                  <option value="g">Per 500 g</option>
                  <option value="piece">Per piece / bottle</option>
                  <option value="bunch">Per bunch</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  placeholder="Price (INR)"
                  required
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  placeholder="Stock Quantity"
                  required
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm tabular-nums"
                />
                <textarea
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  rows={2}
                  placeholder="Short description & harvest notes..."
                  className="sm:col-span-2 p-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-[var(--f2h-ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pOrganic}
                  onChange={(e) => setPOrganic(e.target.checked)}
                  className="w-4 h-4 accent-[#2E7D32]"
                />
                <span>Certified Organic Badge</span>
              </label>
              <div>
                <button
                  type="submit"
                  className="min-h-[44px] px-6 rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] text-white font-semibold text-sm cursor-pointer"
                >
                  Publish Produce Listing
                </button>
              </div>
            </form>

            {/* Bulk CSV Upload */}
            <div className="lg:col-span-5 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-3">
              <h2 className="text-lg font-bold text-[var(--f2h-ink)] inline-flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#2E7D32]" aria-hidden="true" />
                Bulk Upload via CSV
              </h2>
              <p className="text-xs text-[var(--f2h-ink-muted)]">
                Format: name,category,price,unit,stock,organic,description
              </p>
              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={5}
                className="w-full p-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-xs font-mono"
              />
              {csvErrors.length > 0 && (
                <div className="text-xs text-[#C62828] space-y-1">
                  {csvErrors.map((err) => (
                    <p key={err}>{err}</p>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const res = parseProductCsv(csvText);
                  setCsvErrors(res.errors);
                  if (res.products.length > 0) {
                    onBulkAddProducts(res.products);
                  }
                }}
                className="min-h-[42px] w-full rounded-xl bg-[#2E7D32] text-white text-sm font-semibold hover:bg-[#256628] cursor-pointer"
              >
                Import CSV Rows
              </button>
            </div>
          </div>

          {/* Product Management Table */}
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-[var(--f2h-surface-muted)] text-xs font-semibold text-[var(--f2h-ink-muted)]">
                <tr>
                  <th className="px-4 py-3 text-start">Product</th>
                  <th className="px-4 py-3 text-start">Category</th>
                  <th className="px-4 py-3 text-end">Price</th>
                  <th className="px-4 py-3 text-end">Stock</th>
                  <th className="px-4 py-3 text-start">Status</th>
                  <th className="px-4 py-3 text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--f2h-border)]">
                {myProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-[var(--f2h-border)]" style={{ backgroundColor: p.bgTone }}>
                          <ProduceIllustration productId={p.id} visualKey={p.visualKey} imageUrl={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="font-semibold text-[var(--f2h-ink)]">{p.name}</div>
                          <label className="text-[11px] font-semibold text-[#2E7D32] hover:underline cursor-pointer">
                            {p.imageUrl ? 'Change photo' : 'Add photo'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const compressed = await compressImageFile(file);
                                  onUpdateProductImage(p.id, compressed);
                                } catch (err) {
                                  onShowToast(err instanceof Error ? err.message : 'Invalid photo.', 'error');
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[var(--f2h-ink-muted)]">{p.category}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{formatMoney(p.priceInr, region)}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{p.stock}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-semibold ${
                          p.active ? 'text-[#2E7D32]' : 'text-[var(--f2h-ink-subtle)]'
                        }`}
                      >
                        {p.active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleProductActive(p.id)}
                        className="text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
                      >
                        {p.active ? 'Pause' : 'Activate'}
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
        <div className="space-y-4">
          {myOrders.map((o) => (
            <div
              key={o.id}
              className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono font-bold text-sm text-[#2E7D32]">{o.id}</div>
                  <div className="text-xs text-[var(--f2h-ink-muted)]">
                    Slot: {o.slot} · Status: <strong className="capitalize">{o.status.replace(/_/g, ' ')}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!o.farmerAccepted && o.status === 'placed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderAccept(o.id, true)}
                        className="min-h-[38px] px-4 rounded-lg bg-[#2E7D32] text-white text-xs font-semibold cursor-pointer"
                      >
                        Accept Order
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderAccept(o.id, false)}
                        className="min-h-[38px] px-4 rounded-lg border border-[#C62828]/40 text-[#C62828] text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {o.farmerAccepted && (o.status === 'placed' || o.status === 'packed') && (
                    <button
                      type="button"
                      onClick={() => onDispatchOrder(o.id)}
                      className="min-h-[38px] px-4 rounded-lg bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Mark Dispatched
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--f2h-border)] pt-3">
                <div className="text-xs font-semibold text-[var(--f2h-ink-muted)]">Packing Checklist</div>
                {o.items
                  .filter((i) => i.farmerId === farmer.id)
                  .map((it) => {
                    const checked = !!o.packingChecklist[it.productId];
                    return (
                      <label key={it.productId} className="flex items-center gap-2.5 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onTogglePackingItem(o.id, it.productId)}
                          className="w-4 h-4 accent-[#2E7D32]"
                        />
                        <span className={checked ? 'line-through text-[var(--f2h-ink-subtle)]' : 'text-[var(--f2h-ink)]'}>
                          {it.name} ({it.quantity} × {it.unit})
                        </span>
                      </label>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'earnings' && (
        <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-x-auto">
          <div className="p-5 border-b border-[var(--f2h-border)] flex flex-wrap justify-between gap-2">
            <div>
              <h2 className="font-bold text-lg text-[var(--f2h-ink)]">Payouts & Invoices</h2>
              <p className="text-xs text-[var(--f2h-ink-muted)]">
                Linked Bank Account ending •••• {farmer.bankLast4} · Twice-weekly settlements
              </p>
            </div>
            <div className="text-end font-bold text-xl text-[#2E7D32] tabular-nums">
              {formatMoney(farmer.totalSalesInr, region)}
            </div>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--f2h-surface-muted)] text-xs font-semibold text-[var(--f2h-ink-muted)]">
              <tr>
                <th className="px-4 py-3 text-start">Payout ID</th>
                <th className="px-4 py-3 text-start">Date</th>
                <th className="px-4 py-3 text-end">Orders</th>
                <th className="px-4 py-3 text-end">Amount</th>
                <th className="px-4 py-3 text-start">Status</th>
                <th className="px-4 py-3 text-start">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--f2h-border)] tabular-nums">
              {myPayouts.map((pay) => (
                <tr key={pay.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{pay.id}</td>
                  <td className="px-4 py-3">{pay.date}</td>
                  <td className="px-4 py-3 text-end">{pay.ordersCount}</td>
                  <td className="px-4 py-3 text-end font-semibold">{formatMoney(pay.amountInr, region)}</td>
                  <td className="px-4 py-3 capitalize text-[#2E7D32] font-medium">{pay.status}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--f2h-ink-muted)]">{pay.reference}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[var(--f2h-ink)]">{farmer.name}</h2>
            <p className="text-sm text-[var(--f2h-ink-muted)]">{farmer.story}</p>
            <p className="text-xs text-[var(--f2h-ink-subtle)]">
              Owner: {farmer.ownerName} · {farmer.location} · {farmer.acres} acres · Since {farmer.sinceYear}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {farmer.certifications.map((c) => (
                <span key={c} className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E7D32] bg-[var(--f2h-primary-light)] px-3 py-1 rounded-lg">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {c}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Recent Customer Reviews</h2>
            {reviews.slice(0, 3).map((r) => (
              <div key={r.id} className="border-b border-[var(--f2h-border)] pb-3 last:border-b-0">
                <div className="text-xs font-semibold text-[var(--f2h-ink)]">
                  {r.author} · {'★'.repeat(r.rating)}
                </div>
                <p className="text-sm text-[var(--f2h-ink-muted)] mt-0.5">{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'onboarding' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!obName.trim() || !obOwner.trim() || !obLocation.trim() || !obPin.trim()) return;
            onSubmitOnboarding({
              name: obName.trim(),
              ownerName: obOwner.trim(),
              location: obLocation.trim(),
              pinCode: obPin.trim(),
              acres: Math.max(1, Number(obAcres) || 5),
              cert: obCert,
              bankLast4: obBank.slice(-4) || '1024',
            });
            setObName('');
            setObOwner('');
            setObLocation('');
            setObPin('');
            setObBank('');
          }}
          className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4 max-w-2xl"
        >
          <h2 className="text-xl font-bold text-[var(--f2h-ink)]">New Farm Onboarding & KYC</h2>
          <p className="text-sm text-[var(--f2h-ink-muted)]">
            Register your farm to join Fam2Home. New farms start in Pending Verification until reviewed in the Admin Panel.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={obName} onChange={(e) => setObName(e.target.value)} placeholder="Farm Name" required className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm" />
            <input value={obOwner} onChange={(e) => setObOwner(e.target.value)} placeholder="Lead Farmer Name" required className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm" />
            <input value={obLocation} onChange={(e) => setObLocation(e.target.value)} placeholder="Village / District, State" required className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm" />
            <input value={obPin} onChange={(e) => setObPin(e.target.value)} placeholder="Farm Location PIN" required className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm" />
            <input value={obAcres} onChange={(e) => setObAcres(e.target.value)} type="number" placeholder="Acreage" className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm" />
            <input value={obCert} onChange={(e) => setObCert(e.target.value)} placeholder="Certification (e.g., NPOP Organic)" className="min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm" />
            <input value={obBank} onChange={(e) => setObBank(e.target.value)} placeholder="Bank Account Number (last 4 stored)" className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm" />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#2E7D32] text-white font-semibold text-sm hover:bg-[#256628] cursor-pointer"
          >
            Submit Farm for Verification
          </button>
        </form>
      )}
    </div>
  );
}
