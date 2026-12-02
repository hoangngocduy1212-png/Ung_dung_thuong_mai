# Trạng thái đơn hàng

Nguồn: `server/src/models/Order.js`, `server/src/services/orderService.js`, `routes/customer.js`, `routes/seller.js`.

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

Có chuyển `hoan_tat -> da_tra_hang` qua luồng hậu mãi. Điều kiện được kiểm tra tại `customer.js` route `POST /orders/:id/after-sales` (`['da_giao','hoan_tat']` + cửa sổ `withinReturnWindow`), tại `seller.js` khi chấp nhận `hoan_tien`, và tại `admin.js` khi `forceRefund=true`. Sau đó cả ba luồng gọi `refundOrder` trong `orderService.js`, hàm này đổi payment `paid -> refunded`, thu hồi điểm và đặt trạng thái `da_tra_hang`. Hàng trả không tự cộng lại kho; hủy đơn trước giao mới hoàn kho và voucher còn hạn.

| Chuyển | Ai kích hoạt | Payment | Kho/voucher/điểm |
|---|---|---|---|
| checkout → chờ xác nhận | khách | unpaid | trừ kho; voucher thành used |
| chờ xác nhận → đã hủy | khách/seller | paid → refunded nếu đã paid | hoàn kho; hoàn voucher còn hạn |
| đang giao → đã giao | seller | COD unpaid → paid | không đổi |
| đã giao → hoàn tất | khách/cron | giữ nguyên | cộng điểm = floor((subtotal-discount)/pointUnit) |
| đã giao/hoàn tất → đã trả hàng | customer tạo yêu cầu, seller/admin chấp nhận | paid → refunded | thu hồi điểm; không tự cộng kho |

Điều kiện: khách chỉ tự hủy ở `cho_xac_nhan`; yêu cầu hủy chỉ ở `da_xac_nhan`; đổi trả/hoàn tiền chỉ sau `da_giao` hoặc `hoan_tat`, trong 7 ngày; mọi bước seller bị chặn nếu có hậu mãi `cho_xu_ly`.
