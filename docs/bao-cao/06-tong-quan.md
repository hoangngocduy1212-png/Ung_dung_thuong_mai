# Tổng quan TechStore để rà soát

## 1. Số liệu thật

- Baseline trước P0: `npm test` 135 đạt, `npm run test:local` 135 đạt.
- Sau sửa: `npm test` 137 đạt, `npm run test:local` 137 đạt, 0 lỗi mỗi lệnh.
- `node test/test-checkout-pricing.js`: 65 PASS, 0 FAIL.
- `frontend-react`: `npm run build` thành công; có cảnh báo chunk JS >500 kB.
- Demo sạch: groupCode `TT261203MQSE0Q`, tổng group `7.700.000đ`.
- Hai đơn đều phí ship `60.000đ` (30.000đ chuẩn + 30.000đ express).
- Voucher: `SAN100K`, giảm `100.000đ`; điểm cộng `758`; cả hai đơn `hoan_tat`.

## 2. Kiến trúc

- Backend Node.js ES modules, Express 4, Mongoose 8, MongoDB, JWT/bcryptjs/Zod/Multer/VNPay.
- Frontend chính React 19 + TypeScript + Vite + Tailwind; Vanilla `frontend/` là bản cũ.
- API mặc định `http://localhost:5000`; React `5173`; Vanilla Live Server `5500`.
- Thư mục chính: `server/src/{routes,models,services,middleware}`, `server/test`, `frontend-react/src`, `frontend`.
- Chạy backend: `cd server && npm install && npm run seed:demo && npm start`.
- Chạy React: `cd frontend-react && npm install && npm run dev`.
- Mẫu: `admin@shop.local/Admin@123`, `cskh@shop.local/Cskh@123`, `owner@shop.local/Owner@123`, `khach@shop.local/Khach@123`.

## 3. Máy trạng thái đơn hàng

```mermaid
stateDiagram-v2
    [*] --> cho_xac_nhan: checkout / khách
    cho_xac_nhan --> da_xac_nhan: seller hoặc staff xác nhận
    cho_xac_nhan --> da_huy: khách tự hủy / seller từ chối
    da_xac_nhan --> dang_giao: seller chuyển trạng thái
    da_xac_nhan --> da_huy: seller chấp nhận yêu cầu hủy
    dang_giao --> da_giao: seller xác nhận giao
    da_giao --> hoan_tat: khách xác nhận nhận hàng
    da_giao --> hoan_tat: cron sau 3 ngày, không có hậu mãi chờ xử lý
    da_giao --> da_tra_hang: yêu cầu hoàn tiền được seller/admin chấp nhận
    hoan_tat --> da_tra_hang: yêu cầu hoàn tiền được seller/admin chấp nhận trong 7 ngày
```

| Chuyển trạng thái | Ai kích hoạt | Điều kiện | File/hàm kiểm tra |
|---|---|---|---|
| checkout → cho_xac_nhan | khách | Giỏ hợp lệ, đủ stock | `orderService.checkout` |
| cho_xac_nhan → da_xac_nhan → dang_giao → da_giao | seller/staff | Đúng bước kế tiếp; không có hậu mãi chờ | `seller.js`, `NEXT` |
| cho_xac_nhan → da_huy | khách hoặc seller | Khách chỉ tự hủy khi chờ; seller có thể reject | `customer.js`, `seller.js`, `cancelOrder` |
| da_giao → hoan_tat | khách | Order phải ở `da_giao`, không có hậu mãi chờ | `customer.js`, `completeOrder` |
| da_giao → hoan_tat | cron | Quá 3 ngày từ `deliveredAt`, không có `AfterSales` `cho_xu_ly` | `server.js`, `autoCompleteOrders` |
| da_giao/hoan_tat → da_tra_hang | seller/admin | Yêu cầu `hoan_tien`, cửa sổ 7 ngày; admin `forceRefund` cũng chỉ hai trạng thái này | `customer.js`, `seller.js`, `admin.js`, `refundOrder` |

Kết luận: `hoan_tat → da_tra_hang` là chuyển hợp lệ qua hậu mãi, không phải chuyển tự do. Điểm kiểm tra nằm ở route customer `['da_giao','hoan_tat']` + `withinReturnWindow`, seller khi accept `hoan_tien`, và admin khi `forceRefund=true`; cả ba gọi `orderService.refundOrder`.

## 4. Nghiệp vụ tiền

- `shippingFee = config.shippingFee + (express ? config.expressShippingSurcharge : 0)` cho từng shop Order.
- `total = subtotal - discount + shippingFee`.
- `discountBy=shop` làm giảm `sellerRevenue`; `discountBy=platform` không làm giảm doanh thu seller.
- `sellerRevenue = subtotal - discount` chỉ khi voucher shop; voucher sàn giữ đủ subtotal cho shop.
- Điểm: `floor((subtotal-discount)/config.pointUnit)`, không tính phí ship.
- `groupCode` gom các Order của một checkout; VNPay cộng `order.total` của cả group.
- IPN kiểm số tiền query bằng `PaymentTransaction.amount` và tổng Order trong group, cùng chữ ký/currency/txn.
- Ví dụ demo: hai phí ship 60.000đ, voucher SAN100K giảm 100.000đ, group total 7.700.000đ, điểm 758.

## 5. Bảo mật và độ tin cậy

- JWT | localStorage khi “ghi nhớ”, sessionStorage mặc định; hạn 7 ngày; logout xóa token/user hai storage, không revoke server | `frontend-react/src/lib/session.ts`, `authService.ts`, `server/src/config.js`.
- Fake-pay | 404 nếu production hoặc `ALLOW_FAKE_PAY` khác `true`; vẫn là mô phỏng dev | `routes/customer.js`.
- VNPay | HMAC-SHA512, kiểm amount/currency/txn, khóa processing và idempotency IPN | `services/vnpayService.js`.
- Owner/staff | `requireRole`, `requireOwner`, `requireActiveShop`; staff bị chặn shop/staff/stats/voucher owner-only | `middleware/auth.js`, `routes/seller.js`.
- Rate limit | Có limiter riêng cho login, register customer và register seller | `middleware/rateLimiter.js`, `routes/auth.js`.
- Upload | PNG/JPG/JPEG/WebP/GIF, tối đa 3 MiB, lưu `server/uploads`; chỉ kiểm MIME, chưa kiểm magic bytes | `middleware/upload.js`.
- Reset password | Token lưu SHA-256, hạn 15 phút; dev mới trả `devResetToken` | `routes/auth.js`.
- Checkout | Có rollback order/voucher/stock khi lỗi; chưa có transaction MongoDB đa document | `orderService.checkout`.
- Cron | Tự hoàn tất sau 3 ngày, bỏ qua hậu mãi chờ | `server.js`, `autoCompleteOrders`.
- Stats/index | Tính bằng vòng lặp JS trên `Order.find().lean()`, không aggregate; Order có index đơn `groupCode/customer/shop/status`, chưa có compound stats | `statsService.js`, `models/Order.js`.

## 6. Tám câu hỏi khó

1. **Server sập giữa checkout?** Có `catch` hoàn tác order đã tạo, voucher đã dùng và stock đã trừ. Chưa có transaction đa document nên vẫn còn cửa sổ rủi ro; bằng chứng `orderService.checkout`.
2. **Hai người mua món cuối?** Update stock có điều kiện `stock >= quantity`, một request thắng và request kia 409; `orderService.checkout`, test smoke.
3. **JWT lưu ở đâu?** `techstore.token/user` vào localStorage khi remember, sessionStorage mặc định; không phải HttpOnly cookie, nên có rủi ro XSS; `session.ts`.
4. **Hoàn tiền một phần?** Chưa hỗ trợ partial refund theo item; `refundOrder` xử lý toàn Order và chuyển `da_tra_hang`.
5. **Vì sao 2 frontend?** React là bản chính, Vanilla là bản cũ giữ tham khảo; README và cấu trúc repo xác nhận.
6. **Chống tự đánh dấu paid?** Fake-pay bị khóa mặc định/production; VNPay chỉ cập nhật qua IPN đã xác thực chữ ký và amount; `customer.js`, `vnpayService.js`.
7. **Voucher sàn vs shop?** Voucher shop trừ sellerRevenue; voucher sàn chỉ giảm tiền khách, seller nhận đủ subtotal; `checkout` và `Order` schema.
8. **Vì sao chưa có chat?** `app.js` chỉ ghi Socket.IO chat sẽ bổ sung sau; repo chưa có module chat được xác minh.

## 7. Rủi ro và bước demo

- VNPay cần credential/tunnel để IPN vào được; dùng COD nếu sandbox chậm.
- Seed lại bằng `npm run seed:demo`; bảo đảm API 5000 và React 5173 trước khi mở trình duyệt.
- Bước demo: admin `admin@shop.local` duyệt shop → owner `owner@shop.local` thêm sản phẩm → khách `khach@shop.local` claim voucher, mua 2 shop express → seller giao hàng → khách xác nhận/đánh giá → CSKH `cskh@shop.local` chuyển complaint → admin xử lý.

## 8. Phát hiện còn tồn đọng

- **Cao:** chưa có transaction checkout đa document; rollback thủ công có thể không nguyên tử.
- **Trung:** upload chỉ tin MIME, chưa kiểm magic bytes; stats chưa aggregate/compound index cho dữ liệu lớn.
- **Trung:** VNPay IPN localhost phụ thuộc tunnel; partial refund và chat chưa có.
- **Thấp:** cảnh báo build chunk >500 kB; `docs/bao-cao.zip` và tài liệu audit lịch sử có thể chưa phản ánh toàn bộ runtime mới.

## 9. Tài sản thừa

- `UI/`: bộ ảnh/code thiết kế, chưa đo tổng thư mục trong lượt này — **chưa xác minh**.
- `raw/`, `Collection.docx`: được yêu cầu liệt kê nhưng không thấy đường dẫn cụ thể trong lượt này — **chưa xác minh**.
- `TECHSTORE_project_clean.zip`: 110.455.206 bytes (~105,3 MiB).
- `docs/bao-cao.zip`: 8.886 bytes (~8,7 KiB).
