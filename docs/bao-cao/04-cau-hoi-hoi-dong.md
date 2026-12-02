# Câu hỏi hội đồng và câu trả lời

1. **Vì sao tách đơn theo shop?** `orderService.checkout` nhóm cart theo shop, tạo một Order/shop cùng `groupCode`; `seller.js` luôn lọc đơn theo `req.shop._id`.
2. **Hai người mua món cuối cùng?** `checkout` dùng `Variant.updateOne` với điều kiện `stock >= quantity`; một cập nhật thành công, cập nhật còn lại nhận 409.
3. **Server sập giữa checkout?** `checkout` có `catch` xóa order đã tạo, hoàn voucher và cộng lại stock; chưa dùng transaction đa document.
4. **Chống tự đánh dấu paid?** `customer.js` chặn fake-pay nếu production hoặc `ALLOW_FAKE_PAY` không phải `true`; thanh toán thật đi qua `vnpayService.processIpn`, kiểm chữ ký và số tiền.
5. **Express tính thế nào?** `checkout` tính `config.shippingFee + config.expressShippingSurcharge` cho từng Order; `vnpayService.createPaymentUrl` cộng `order.total` theo group.
6. **Voucher sàn và shop?** `checkout` đặt `discountBy`; voucher shop trừ `sellerRevenue`, voucher platform chỉ giảm tiền khách.
7. **Hoàn tiền một phần?** Code hiện tại hoàn tiền theo toàn Order qua `refundOrder`, không có partial refund theo item; đây là giới hạn cần nói rõ.
8. **JWT lưu ở đâu, có ghi nhớ không?** `frontend-react/src/lib/session.ts` lưu `techstore.token` và `techstore.user` vào `localStorage` khi `remember` bật, còn mặc định vào `sessionStorage`; `getStores()` đọc cả hai. Không có HttpOnly cookie, nên XSS là hạn chế thật.
9. **Logout xóa gì?** `authService.logout` gọi `/auth/logout` best-effort rồi `clearSession()` xóa token/user ở cả localStorage và sessionStorage; server logout không revoke JWT vì JWT stateless.
10. **Token hết hạn bao lâu?** `server/src/config.js` đặt `jwtExpires = process.env.JWT_EXPIRES || '7d'`; `signToken` truyền giá trị này cho jsonwebtoken. Frontend xóa session khi API nhận 401/403.
11. **Thống kê dùng JS hay aggregate?** `statsService.summarize` chạy vòng lặp JavaScript trên mảng `Order.find(...).lean()`, không dùng aggregate. Order có index đơn trên `groupCode`, `customer`, `shop`, `status`; chưa có compound index riêng cho stats.
12. **Có bao nhiêu test?** Baseline smoke/local là 135; sau regression P0 là 137 đạt mỗi suite; `test-checkout-pricing.js` độc lập có 65 PASS.
13. **Staff khác owner thế nào?** `seller.js` dùng `requireRole('seller')`, `requireActiveShop`; route owner dùng thêm `requireOwner`. Staff bị chặn ở `PUT /seller/shop`, CRUD `/seller/staff`, `/seller/stats`, và các route voucher shop có `requireOwner`; route seller còn lại vẫn giới hạn theo `req.shop`.
14. **VNPay xác thực ra sao?** `vnpayService.verifyChecksum` bỏ hash, sort/encode tham số và HMAC-SHA512; IPN còn kiểm amount, currency, txn và idempotency.
15. **Reset password thế nào?** `auth.js` lưu SHA-256 token và hạn 15 phút; `devResetToken` chỉ trả ngoài production. `reset-password` hash mật khẩu mới rồi xóa token.
16. **Upload ảnh giới hạn gì?** `server/src/middleware/upload.js` dùng Multer disk storage tại `server/uploads`, giới hạn 3 MiB/file và chỉ nhận MIME `image/png`, `image/jpeg`, `image/webp`, `image/gif`. Ngoài MIME, code không kiểm tra magic bytes/nội dung ảnh.
17. **Cron tự hoàn tất?** `server.js` gọi `autoCompleteOrders` mỗi giờ; service chọn đơn `da_giao` quá `autoCompleteDays=3` ngày và bỏ qua đơn có AfterSales `cho_xu_ly`.
18. **Thu hồi điểm khi hoàn tiền?** `refundOrder` trừ tối đa số điểm hiện có, tạo `PointTx` type `revoke`, rồi chuyển `da_tra_hang`.

## Tám câu hỏi bổ sung

19. **Shop mới duyệt ở đâu?** `auth.js` đăng ký owner tạo Shop `pending`; `admin.js` route `PATCH /shops/:id/approve` đổi sang `active`.
20. **Ai được xác nhận đơn?** `seller.js` kiểm tra `NEXT` theo thứ tự `cho_xac_nhan → da_xac_nhan → dang_giao → da_giao`; seller khác shop bị lọc 404.
21. **COD thành paid khi nào?** `orderService.markDelivered` chỉ đổi COD `unpaid → paid` khi seller chuyển `da_giao`; checkout ban đầu luôn tạo `unpaid`.
22. **Điểm tính trên khoản nào?** `completeOrder` dùng `floor((subtotal - discount) / config.pointUnit)`, không tính shipping fee; sau đó tạo `PointTx` earn.
23. **Review bị giới hạn thế nào?** `customer.js` chỉ cho review khi Order `hoan_tat`, sản phẩm thuộc order và chưa review; `Support.js` unique index trên `order + product`.
24. **Khiếu nại chống trùng ra sao?** `customer.js` từ chối complaint mới nếu cùng order có trạng thái mở; CSKH nhận bằng update nguyên tử trong `staff.js`.
25. **Admin có thể hoàn tiền qua complaint không?** `admin.js` nhận `forceRefund=true`, chỉ cho order `da_giao` hoặc `hoan_tat`, rồi gọi `refundOrder` và đóng complaint.
26. **DB test được bảo vệ thế nào?** `db.js` bắt test dùng `ecom_test_<timestamp>`, seed dùng `ecommerce_electronics_lab`, Atlas cần `ALLOW_ATLAS=true`.
