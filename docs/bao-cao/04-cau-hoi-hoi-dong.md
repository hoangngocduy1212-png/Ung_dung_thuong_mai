# Câu hỏi hội đồng và câu trả lời

1. **Vì sao tách đơn theo shop?** `checkout` nhóm cart theo shop, tạo một Order/shop cùng `groupCode`; seller chỉ truy cập đơn thuộc shop mình.
2. **Hai người mua món cuối cùng?** `Variant.updateOne` dùng điều kiện `stock >= quantity`; một cập nhật thành công, cập nhật còn lại nhận 409.
3. **Server sập giữa checkout?** Checkout hoàn tác order đã tạo, voucher đã dùng và stock đã giữ trong `catch`; chưa dùng transaction đa document.
4. **Chống tự đánh dấu paid?** fake-pay chỉ chạy non-production khi `ALLOW_FAKE_PAY=true`; thanh toán thật đi qua VNPay create-url/IPN, kiểm chữ ký và số tiền.
5. **Express tính thế nào?** `shippingFee = config.shippingFee + config.expressShippingSurcharge` cho từng Order; create-url cộng `order.total` theo group.
6. **Voucher sàn và shop?** Voucher shop trừ `sellerRevenue`; voucher platform chỉ giảm tiền khách, shop nhận đủ subtotal.
7. **Hoàn tiền một phần?** Code hiện tại hoàn tiền theo toàn Order, không có partial refund theo item; đây là giới hạn.
8. **JWT lưu ở đâu, an toàn không?** Backend ký JWT bằng `JWT_SECRET`, client gửi Bearer token; nơi lưu cụ thể cần xem auth store frontend nếu hỏi sâu.
9. **Vì sao có 2 frontend?** React là bản chính; Vanilla là bản cũ giữ để tham khảo/tương thích.
10. **Vì sao chưa có chat?** `app.js` ghi Socket.IO chat sẽ bổ sung sau; hiện chưa có module chat.
11. **Thống kê chịu dữ liệu lớn không?** Stats hiện truy vấn/tính từ Order; chưa chuyển toàn bộ sang aggregate/index chuyên dụng.
12. **Có bao nhiêu test?** Baseline smoke/local 135; sau regression P0 là 137 đạt mỗi suite; checkout pricing độc lập 65 PASS.
13. **Staff khác owner thế nào?** User seller có `sellerRole=owner|staff`; middleware/route giới hạn quyền theo shop.
14. **VNPay xác thực ra sao?** `verifyChecksum` sort/encode tham số và HMAC-SHA512; IPN kiểm amount, currency, txn và idempotency.
15. **Reset password thế nào?** User lưu hash token và thời hạn; dev có thể trả `devResetToken`, production không nên lộ token.
16. **Upload ảnh xử lý ra sao?** Multer nhận file qua upload middleware, lưu trong uploads và frontend dùng URL; cần giới hạn MIME/kích thước khi triển khai thật.
17. **Cron tự hoàn tất?** `server.js` gọi `autoCompleteOrders` mỗi giờ; chọn đơn `da_giao` quá 3 ngày và bỏ qua hậu mãi chờ.
18. **Thu hồi điểm khi hoàn tiền?** `refundOrder` trừ tối đa số điểm hiện có, tạo PointTx `revoke`, rồi chuyển `da_tra_hang`.
