const base = process.env.API_BASE_URL || 'http://localhost:5000/api';
const address = { receiver: 'Nguyễn Văn Khách', phone: '0900000003', detail: '123 Đường Demo', ward: 'Bến Nghé', district: 'Quận 1', province: 'TP HCM' };
async function api(path, options = {}) {
  const res = await fetch(`${base}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${options.method || 'GET'} ${path} -> ${res.status}: ${JSON.stringify(data)}`);
  return data;
}
const login = (email, password) => api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
const report = (step, data) => console.log(JSON.stringify({ step, ...data }, null, 2));

const customer = (await login('khach@shop.local', 'Khach@123')).token;
const shops = await api('/auth/shops');
const chosen = shops.filter((s) => ['TechZone Flagship Store', 'GearVN Pro Gaming'].includes(s.name));
if (chosen.length !== 2) throw new Error('Không tìm thấy đủ hai shop demo');
const selected = [];
for (const shop of chosen) {
  const page = await api(`/products?shop=${shop._id}&limit=10`);
  const product = page.items.find((p) => p.totalStock > 0);
  const detail = await api(`/products/${product._id}`);
  const variant = detail.variants.find((v) => v.stock > 0);
  await api('/customer/cart/items', { method: 'POST', token: customer, body: JSON.stringify({ productId: product._id, variantId: variant._id, quantity: 1 }) });
  selected.push({ shop, product, variant });
}
report('cart', { shops: selected.map((x) => x.shop.name), products: selected.map((x) => x.product.name) });

const subtotal = selected.reduce((sum, x) => sum + x.variant.price, 0);
const available = await api('/customer/vouchers/available', { token: customer });
const voucher = available.find((v) => v.scope === 'platform' && !v.alreadyClaimed && v.pointsCost === 0 && v.minOrder <= subtotal);
if (!voucher) throw new Error('Seed không có voucher platform miễn phí phù hợp với subtotal demo');
await api(`/customer/vouchers/${voucher._id}/claim`, { method: 'POST', token: customer });
const mine = await api('/customer/my-vouchers?status=unused', { token: customer });
const userVoucher = mine.find((uv) => String(uv.voucher?._id) === String(voucher._id));
report('voucher', { code: voucher.code, amount: voucher.amount, minOrder: voucher.minOrder, userVoucherId: userVoucher._id });

const checkout = await api('/customer/orders/checkout', { method: 'POST', token: customer, body: JSON.stringify({ address, paymentMethod: 'cod', shippingMethod: 'express', vouchers: { [selected[0].shop._id]: userVoucher._id } }) });
const orders = checkout.orders;
report('checkout', { groupCode: checkout.groupCode, orders: orders.map((o) => ({ code: o.code, shop: o.shop, shippingFee: o.shippingFee, discount: o.discount, total: o.total })), groupTotal: orders.reduce((sum, o) => sum + o.total, 0) });

for (const order of orders) {
  const shop = selected.find((x) => String(x.shop._id) === String(order.shop)).shop;
  const email = shop.name === 'TechZone Flagship Store' ? 'owner@shop.local' : 'gearvn@shop.local';
  const seller = (await login(email, 'Owner@123')).token;
  for (const status of ['da_xac_nhan', 'dang_giao', 'da_giao']) await api(`/seller/orders/${order._id}/status`, { method: 'PATCH', token: seller, body: JSON.stringify({ status }) });
  report('seller-delivery', { order: order.code, status: 'da_giao' });
  await api(`/customer/orders/${order._id}/confirm-received`, { method: 'POST', token: customer });
}
const reviewTarget = selected[0];
await api('/customer/reviews', { method: 'POST', token: customer, body: JSON.stringify({ orderId: orders[0]._id, productId: reviewTarget.product._id, rating: 5, content: 'Demo: sản phẩm tốt' }) });
report('review', { order: orders[0].code, product: reviewTarget.product.name, result: 'created' });

const complaint = await api('/customer/complaints', { method: 'POST', token: customer, body: JSON.stringify({ contactName: address.receiver, contactPhone: address.phone, orderId: orders[0]._id, reason: 'Demo cần CSKH kiểm tra đơn hàng' }) });
report('complaint-created', { code: complaint.code, status: complaint.status });
const cskh = (await login('cskh@shop.local', 'Cskh@123')).token;
await api(`/staff/complaints/${complaint._id}/escalate`, { method: 'POST', token: cskh, body: JSON.stringify({ note: 'Demo chuyển admin xử lý' }) });
report('cskh-escalated', { complaint: complaint.code, status: 'chuyen_admin' });
const admin = (await login('admin@shop.local', 'Admin@123')).token;
const resolved = await api(`/admin/complaints/${complaint._id}/resolve`, { method: 'POST', token: admin, body: JSON.stringify({ result: 'Đã tiếp nhận và giải đáp khiếu nại demo' }) });
report('admin-resolved', { complaint: resolved.code, status: resolved.status });

const finalOrders = await api('/customer/orders?limit=20', { token: customer });
const completed = finalOrders.items.filter((o) => o.groupCode === checkout.groupCode);
report('completed', { groupCode: checkout.groupCode, statuses: completed.map((o) => o.status), pointsEarned: completed.reduce((sum, o) => sum + (o.pointsEarned || 0), 0) });
