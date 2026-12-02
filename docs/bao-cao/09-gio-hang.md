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

## 6. Kiểm chứng lại bằng lệnh thật

- **ĐÚNG — seed/DB:** `npm.cmd run seed:demo` kết nối DB `ecommerce_electronics_lab`, host `127.0.0.1`; `server/src/config.js:10-11`, `server/src/db.js:7-18`. Lưu ý seed báo thành công nhưng không xóa Cart cũ; vì vậy count `carts` trước test là 1, không mặc định là 0.
- **ĐÚNG — ghi MongoDB:** script Mongoose + API login/add in trực tiếp collection `carts`: `{ user, items: [{ product, variant, quantity: 1 }] }`; tên collection là `carts` do `mongoose.model('Cart', ...)` (`server/src/models/Cart.js:26`).
- **ĐÚNG — cộng dồn/chặn tồn:** POST cùng variant lần hai trả 201 và quantity thành 3 (`customer.js:92-97`); POST vượt stock trả 409 tại `customer.js:94`.
- **ĐÚNG — checkout không tin client:** request có `price=1,total=1,name=FAKE,shopId` vẫn tạo order 201 với total `2.820.000`, price `2.790.000`, tên lấy DB; bằng chứng `orderService.js:43-60,116-134`.
- **ĐÚNG — lỗi dữ liệu không hợp lệ:** sửa trực tiếp Cart thành quantity vượt stock trả 409; variant deleted, product hidden, shop locked đều trả 400 “đã ngừng bán”, tại `orderService.js:43-57`.
- **ĐÚNG — xóa sau checkout:** Cart không còn item đã mua; code `orderService.js:151-154`, đã xác nhận qua truy vấn Cart sau response checkout.
- **ĐÚNG — guest không merge:** Playwright đặt `techstore_guest_cart` rồi đăng nhập; localStorage vẫn còn, nhưng User không có document Cart (`cart: null`). `CartProvider.tsx:44-56,59-66` chỉ đọc/reset; không có lệnh merge hoặc gọi `addToCart` khi đăng nhập.
- **ĐÚNG — giả thuyết thầy không thấy Cart:** có thể vì khách chưa đăng nhập (chỉ localStorage), đã checkout hết (Cart bị lọc item), tài khoản khác, hoặc đang xem sai DB. Đã chạy guest-login và truy vấn đúng DB; các trường hợp tài khoản khác/sai DB chưa tạo riêng vì code và guard đã xác định nguồn DB ở `config.js:10-11`.
- **ĐÚNG — trích dẫn:** các dòng đã mở lại đều khớp nội dung nêu trong báo cáo; không phát hiện trích dẫn file/dòng lệch. Chỉ bổ sung caveat seed không reset Cart và hành vi guest không merge.
