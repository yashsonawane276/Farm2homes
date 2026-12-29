import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAppRoutePath,
  canNavigateBackInApp,
  getAuthRoleForAppRole,
  getRoleHomePath,
  parseAppRoute,
  shouldClearSessionOnVerifyFailure,
} from './appRoutes.ts';

test('parseAppRoute handles customer storefront, categories, product, cart, orders, and account tabs', () => {
  assert.deepEqual(parseAppRoute('/').page, 'home');
  assert.equal(parseAppRoute('/shop', '?category=Fruits&q=apple').shopCategory, 'Fruits');
  assert.equal(parseAppRoute('/shop', '?category=Fruits&q=apple').shopQuery, 'apple');
  assert.equal(parseAppRoute('/categories', '?category=Vegetables').page, 'shop');
  assert.equal(parseAppRoute('/product/p12').productId, 'p12');
  assert.equal(parseAppRoute('/farmer-profile/f2').farmerId, 'f2');
  assert.equal(parseAppRoute('/cart').page, 'cart');
  assert.equal(parseAppRoute('/checkout').page, 'checkout');
  assert.equal(parseAppRoute('/orders', '?id=F2H-1024').orderId, 'F2H-1024');
  assert.equal(parseAppRoute('/account', '?tab=wishlist').accountTab, 'wishlist');
  assert.equal(parseAppRoute('/wishlist').accountTab, 'wishlist');
  assert.equal(parseAppRoute('/support').page, 'support');
  assert.equal(parseAppRoute('/support').accountTab, 'support');
});

test('parseAppRoute handles all protected role portals and sub-tabs', () => {
  const farmer = parseAppRoute('/farmer/products');
  assert.equal(farmer.role, 'farmer');
  assert.equal(farmer.farmerTab, 'products');

  const delivery = parseAppRoute('/delivery');
  assert.equal(delivery.role, 'delivery');

  const admin = parseAppRoute('/admin/users');
  assert.equal(admin.role, 'admin');
  assert.equal(admin.adminTab, 'users');

  const design = parseAppRoute('/design/tokens');
  assert.equal(design.role, 'design');
  assert.equal(design.designTab, 'tokens');

  const login = parseAppRoute('/login');
  assert.equal(login.isLoginRoute, true);
});

test('buildAppRoutePath round-trips cleanly with parseAppRoute', () => {
  const shopPath = buildAppRoutePath({ role: 'customer', page: 'shop', shopCategory: 'Milk & Dairy', shopQuery: 'ghee' });
  assert.equal(shopPath, '/shop?category=Milk+%26+Dairy&q=ghee');
  const parsedShop = parseAppRoute('/shop', shopPath.split('?')[1]);
  assert.equal(parsedShop.shopCategory, 'Milk & Dairy');
  assert.equal(parsedShop.shopQuery, 'ghee');

  assert.equal(buildAppRoutePath({ role: 'customer', page: 'product', productId: 'p5' }), '/product/p5');
  assert.equal(buildAppRoutePath({ role: 'customer', page: 'account', accountTab: 'rewards' }), '/account?tab=rewards');
  assert.equal(buildAppRoutePath({ role: 'farmer', farmerTab: 'orders' }), '/farmer/orders');
  assert.equal(buildAppRoutePath({ role: 'admin', adminTab: 'approvals' }), '/admin/approvals');
  assert.equal(buildAppRoutePath({ role: 'delivery' }), '/delivery');
  assert.equal(getRoleHomePath('farmer'), '/farmer/dashboard');
  assert.equal(getRoleHomePath('delivery'), '/delivery');
  assert.equal(getRoleHomePath('admin'), '/admin/analytics');
  assert.equal(getAuthRoleForAppRole('design'), 'customer');
});

test('shouldClearSessionOnVerifyFailure only clears on genuine 401 expiry', () => {
  assert.equal(shouldClearSessionOnVerifyFailure({ ok: true, status: 200 }), false);
  assert.equal(shouldClearSessionOnVerifyFailure({ ok: false, status: 500 }), false);
  assert.equal(shouldClearSessionOnVerifyFailure({ ok: false, status: 404, isStaticFallback: true }), false);
  assert.equal(shouldClearSessionOnVerifyFailure({ ok: false, status: 503 }), false);
  assert.equal(shouldClearSessionOnVerifyFailure({ ok: false, status: 401 }), true);
});

test('shopPage and canNavigateBackInApp protect history stack integrity', () => {
  const path = buildAppRoutePath({ role: 'customer', page: 'shop', shopCategory: 'Fruits', shopPage: 2 });
  assert.equal(path, '/shop?category=Fruits&page=2');
  const parsed = parseAppRoute('/shop', path.split('?')[1]);
  assert.equal(parsed.shopCategory, 'Fruits');
  assert.equal(parsed.shopPage, 2);

  assert.equal(buildAppRoutePath({ role: 'customer', page: 'shop', shopCategory: 'Fruits', shopPage: 1 }), '/shop?category=Fruits');
  assert.equal(parseAppRoute('/shop', '?page=abc').shopPage, 1);
  assert.equal(parseAppRoute('/shop', '?page=0').shopPage, 1);

  assert.equal(canNavigateBackInApp(null), false);
  assert.equal(canNavigateBackInApp({}), false);
  assert.equal(canNavigateBackInApp({ idx: 0 }), false);
  assert.equal(canNavigateBackInApp({ idx: 1 }), true);
  assert.equal(canNavigateBackInApp({ idx: 3 }), true);
});
