# Thiết kế sửa 3 lỗi P0 trước demo

## Mục tiêu

Khóa đường thanh toán giả trên production, tính phí express đúng cho từng shop, và đồng bộ cấu hình runtime/API/client/DB để demo an toàn mà không refactor lan man.

## Phạm vi

- P0-1: route fake-pay chỉ hoạt động khi `NODE_ENV !== production` và `ALLOW_FAKE_PAY=true`; mặc định trả 404.
- P0-2: thêm `expressShippingSurcharge` vào config/env, áp dụng cho mọi đơn trong group; VNPay và IPN dùng tổng các đơn trong group.
- P0-3: chuẩn hóa API `5000`, client `5173`; giữ DB safety guard, chỉ cho Atlas khi có cờ tường minh và giữ seed/test cách ly khỏi DB không thuộc allowlist.
- Cập nhật test, tài liệu, README; không làm transaction checkout, aggregate thống kê, index hay dọn UI.

## Cách tiếp cận

Giữ tương thích tối đa với code hiện tại: route fake-pay được bảo vệ bằng điều kiện cấu hình thay vì xóa hẳn để test có thể bật rõ ràng; phí express dùng config hiện có; cấu hình DB được mở có kiểm soát bằng allowlist/cờ môi trường. Đây là lựa chọn ít diff và ít rủi ro nhất trước demo.

## Kiểm chứng

Mỗi P0 có test hồi quy riêng, chạy `npm test` và `npm run test:local` sau mỗi lỗi, commit riêng theo thứ tự P0-1 → P0-2 → P0-3. Nếu test fail ngoài thay đổi nghiệp vụ, dừng và báo cáo.
