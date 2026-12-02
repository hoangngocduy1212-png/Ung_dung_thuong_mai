const base = process.env.API_BASE_URL || 'http://localhost:5000/api';
const address = { receiver: 'Nguyễn Văn Khách', phone: '0900000003', detail: '123 Đường Demo', ward: 'Bến Nghé', district: 'Quận 1', province: 'TP HCM' };
async function api(path, options = {}) {
  const res = await fetch(`${base}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${options.method || 'GET'} ${path} -> ${res.status}: ${JSON.stringify(data)}`);
  return data;
}
const login = (email, password) => api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
const customer = (await login('khach@shop.local', 'Khach@123')).token;
const shops = await api('/auth/shops');
const chosen = shops.filter((s) => ['TechZone Flagship Store', 'GearVN Pro Gaming'].includes(s.name));
if (chosen.length !== 2) throw new Error('Không tìm thấy đủ hai shop demo');
for (const shop of chosen) {
  const page = await api(`/products?shop=${shop._id}&limit=10`);
  const product = page.items.find((p) => p.totalStock > 0);
  const detail = await api(`/products/${product._id}`);
  const variant = detail.variants.find((v) => v.stock > 0);
  await api('/customer/cart/items', { method: 'POST', token: customer, body: JSON.stringify({ productId: product._id, variantId: variant._id, quantity: 1 }) });
}
const checkout = await api('/customer/orders/checkout', { method: 'POST', token: customer, body: JSON.stringify({ address, paymentMethod: 'cod', shippingMethod: 'express' }) });
const orders = checkout.orders;
console.log(JSON.stringify({ step: 'checkout', groupCode: checkout.groupCode, orders: orders.map((o) => ({ code: o.code, shop: o.shop, shippingFee: o.shippingFee, total: o.total })), groupTotal: orders.reduce((sum, o) => sum + o.total, 0) }, null, 2));
for (const order of orders) {
  const shop = chosen.find((s) => String(s._id) === String(order.shop));
  const email = shop.name === 'TechZone Flagship Store' ? 'owner@shop.local' : 'gearvn@shop.local';
  const seller = (await login(email, 'Owner@123')).token;
  for (const status of ['da_xac_nhan', 'dang_giao', 'da_giao']) await api(`/seller/orders/${order._id}/status`, { method: 'PATCH', token: seller, body: JSON.stringify({ status }) });
  await api(`/customer/orders/${order._id}/confirm-received`, { method: 'POST', token: customer });
}
const finalOrders = await api('/customer/orders?limit=20', { token: customer });
const completed = finalOrders.items.filter((o) => o.groupCode === checkout.groupCode);
console.log(JSON.stringify({ step: 'completed', groupCode: checkout.groupCode, statuses: completed.map((o) => o.status), pointsEarned: completed.reduce((sum, o) => sum + (o.pointsEarned || 0), 0) }, null, 2));
