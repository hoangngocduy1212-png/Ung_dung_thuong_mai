# Báo cáo sửa P0 trước demo

## Kết quả

- Branch: `fix/p0-before-demo`.
- P0-1: route fake-pay trả 404 khi `ALLOW_FAKE_PAY` tắt hoặc production; smoke tăng từ 135 lên 136 test.
- P0-2: express cộng 30.000đ cho từng đơn/shop; group VNPay/IPN đối chiếu tổng các đơn. Smoke/local tăng lên 137 test.
- P0-3: API 5000, React 5173; Atlas có `ALLOW_ATLAS=true` mới mở; test/seed bị giới hạn database an toàn; README đã mô tả React là bản chính.

## Commit

- `626094a` — P0-1: khóa thanh toán giả trên production
- `7269ca5` — P0-2: tính phí giao nhanh theo từng đơn
- `cb7b09c` — P0-3: đồng bộ cấu hình chạy demo

## Kiểm thử

- Baseline trước sửa: `npm test` 135 đạt, `npm run test:local` 135 đạt.
- Sau P0-1: 136/136 ở cả hai lệnh.
- Sau P0-2 và P0-3: 137/137 ở cả hai lệnh.
- `node test/test-checkout-pricing.js`: 65 PASS, 0 FAIL.
- Server theo README: `http://localhost:5000`, `GET /api/health` trả `{"ok":true}`.

## Rủi ro còn lại

- VNPay thật vẫn phụ thuộc credential và callback/IPN public hợp lệ của sandbox.
- Checkout chưa dùng MongoDB transaction đa document; hệ thống vẫn dùng cơ chế hoàn tác hiện có.
- `TECHSTORE_project_clean.zip` là file chưa theo dõi có sẵn trong workspace, không thuộc thay đổi này.

## Ba câu hỏi hội đồng có thể hỏi

1. **Vì sao không xóa hẳn fake-pay?** — Vì test/demo cần mô phỏng có kiểm soát; route mặc định bị khóa và production luôn 404, chỉ bật bằng cờ rõ ràng ở môi trường non-production.
2. **Vì sao express tính theo từng đơn?** — Một giỏ nhiều shop được tách thành nhiều kiện giao độc lập, nên mỗi shop chịu một phụ phí express; tổng VNPay lấy từ tổng các đơn backend.
3. **Atlas có bị cấm tuyệt đối không?** — Không; Atlas chỉ mở khi người vận hành đặt `ALLOW_ATLAS=true`, còn test và seed vẫn bị giới hạn database test/demo để tránh xóa nhầm dữ liệu.
