# 09 — Kiểm tra giỏ hàng

## Kết luận

Phản ánh “giỏ không lưu id trong MongoDB” **không đúng với khách đã đăng nhập**; **đúng với khách vãng lai**. Hai chế độ đang tồn tại.

## 1. Lưu ở đâu và bằng chứng

- Có model `Cart`: `server/src/models/Cart.js:4-16`. Mỗi user một Cart (`user` ref User, unique), `items[].product` ref Product, `items[].variant` ref Variant, `quantity`.
- Khách đăng nhập: `frontend-react/src/app/providers/CartProvider.tsx:68-73` gọi `POST /api/customer/cart/items`; service khai báo ở `frontend-react/src/services/customerService.ts:33-40`. Backend ghi Cart ở `server/src/routes/customer.js:85-98`.
- Khách vãng lai: chỉ lưu `localStorage['techstore_guest_cart']` ở `CartProvider.tsx:44-56,74-97`; item gồm id tạm, `product._id`, `variant._id`, `quantity`, không snapshot giá/tên.
- API `GET/PATCH/DELETE /customer/cart` nằm ở `customer.js:83-119`; checkout đọc Cart từ DB ở `server/src/services/orderService.js:32-41`. Checkout xóa item đã mua ở `orderService.js:151-154`.
- Cart đăng nhập sống qua logout/đổi thiết bị vì ở MongoDB; guest mất khi xóa cache/localStorage và không đồng bộ thiết bị. Khi đổi tài khoản, Provider reset state (`CartProvider.tsx:59-66`).

## 2. Giá, tồn kho và kiểm thử

- Cart response có snapshot hiển thị `productName`, `price`, `shop`, nhưng nguồn là DB (`customer.js:62-80`); Cart chỉ lưu id và quantity.
- Checkout không tin giá/tên client: nạp Variant/Product/Shop lại từ DB, kiểm tra active/hidden/deleted, quan hệ variant-product và tồn kho (`orderService.js:43-60`). Giá dùng `l.variant.price` và tên dùng `l.product.name` ở `orderService.js:116-134`.
- Sửa giá/tên trong localStorage không đổi được total; server vẫn tính lại. Đã gọi add thật: HTTP 201, nhận đúng hai id và quantity 1; sau đó xóa item kiểm thử. Chưa xác minh checkout giả giá vì sẽ tạo đơn seed.

## 3. Đối chiếu tài liệu

- `docs/bao-cao/02-er.md:8,37` mô tả CART và quan hệ USER–CART đúng với schema; ERD hiện có thực thể Cart.
- `docs/NGHIEP-VU.md:17` mô tả tách đơn/groupCode/phí ship, nhưng không nói rõ guest cart so với Cart MongoDB; nên bổ sung nếu cần.
- `requiment.md` không có yêu cầu giỏ hàng; không thể dùng để kết luận ngược code.

## 4. Hai hướng

**(a) Giữ giỏ client cho guest:** đơn giản, dùng trước đăng nhập, không tạo dữ liệu rác; nhưng mất khi xóa cache/đổi thiết bị. Giải thích hội đồng: guest cart là localStorage, customer cart là MongoDB.

**(b) MongoDB cho mọi user:** cần mở rộng model/route và Provider để tạo Cart guest hoặc merge khi đăng nhập; cần cập nhật ERD nếu mô hình hóa guest/user rõ hơn. Ước lượng 1–2 ngày và rủi ro merge trùng variant, lệch tồn kho, ảnh hưởng checkout/VNPay; chưa triển khai.

## 5. Trả lời mẫu cho thầy

1. “Với khách đăng nhập, hệ thống có Cart trong MongoDB, lưu ref Product, ref Variant và quantity; em đã gọi API và kiểm tra response thực tế.”
2. “Với khách chưa đăng nhập, giỏ chỉ ở localStorage nên không xuất hiện trong MongoDB và không theo người dùng sang thiết bị khác.”
3. “Checkout không tin giá trong trình duyệt: server đọc lại Product/Variant/Shop, kiểm tra tồn kho rồi tự tính giá và tổng tiền.”
