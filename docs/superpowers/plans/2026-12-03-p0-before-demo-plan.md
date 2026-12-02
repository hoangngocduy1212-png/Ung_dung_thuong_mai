# P0 Before Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Sửa ba lỗi P0 trước demo với diff nhỏ, test hồi quy và commit riêng.

**Architecture:** Bảo vệ route fake-pay ở tầng route bằng cờ môi trường; tính phí express tại order service từ config; chuẩn hóa runtime config và DB guard mà không thay đổi mô hình nghiệp vụ khác.

**Tech Stack:** Node.js ES modules, Express, Mongoose, MongoDB, vanilla test runners, React/Vite.

**Spec:** `docs/superpowers/specs/2026-12-03-p0-before-demo-design.md`

## Global Constraints

- API port `5000`, client origin `http://localhost:5173`.
- `ALLOW_FAKE_PAY` mặc định tắt; production luôn trả 404 cho fake-pay.
- Express surcharge tính cho mọi đơn trong group và lấy từ config.
- Atlas chỉ được phép với cờ tường minh; seed/test phải cách ly DB.
- Không refactor ngoài phạm vi P0.

## Review Focus

- Fake-pay khi cờ tắt hoặc production: route 404, không đổi payment state.
- Fake-pay khi bật trong test: chỉ môi trường non-production mới hoạt động.
- Group 2 shop express: mỗi đơn có surcharge và tổng group khớp VNPay/IPN.
- Cấu hình không có env: dùng port/origin mặc định chuẩn.
- MongoDB Atlas không có cờ: bị chặn; DB test/demo hợp lệ vẫn chạy.

### Task 1: P0-1 khóa fake-pay

**Files:** `server/src/config.js`, `server/src/routes/customer.js`, `.env.example`, `server/test/smoke.js`, test hồi quy thanh toán.

- [ ] Viết test route khi `ALLOW_FAKE_PAY` tắt trả 404 và payment vẫn unpaid.
- [ ] Chạy test để xác nhận RED.
- [ ] Thêm config boolean mặc định false và guard non-production + flag.
- [ ] Bật flag trong test fake-pay nếu có test cũ phụ thuộc route.
- [ ] Chạy `npm test` và `npm run test:local`.
- [ ] Commit `P0-1: khóa thanh toán giả trên production`.

### Task 2: P0-2 sửa express/VNPay tổng nhóm

**Files:** `server/src/config.js`, `server/src/services/orderService.js`, `server/src/services/vnpayService.js`, `server/test/test-checkout-pricing.js`, `server/test/smoke.js`, `docs/NGHIEP-VU.md`.

- [ ] Viết/sửa test 2 shop + express: cả hai đơn surcharge, tổng group đúng.
- [ ] Chạy test RED.
- [ ] Đọc surcharge từ config và dùng cho từng group order.
- [ ] Đối chiếu create-url/IPN bằng tổng các order cùng group.
- [ ] Chạy test liên quan rồi full `npm test` và `npm run test:local`.
- [ ] Commit `P0-2: tính phí giao nhanh theo từng đơn`.

### Task 3: P0-3 chuẩn hóa cấu hình/DB guard

**Files:** `server/src/config.js`, `server/src/db.js`, `.env.example`, `README.md`, frontend configs, tests/scripts/docs có port.

- [ ] Viết test/config checks cho port/origin và DB guard.
- [ ] Chạy RED nếu hành vi hiện tại chưa đúng.
- [ ] Chuẩn hóa port/origin/VNPay URL; mở Atlas chỉ với cờ tường minh và giữ allowlist DB.
- [ ] Khởi động server theo README và gọi `/api/health`.
- [ ] Chạy full test suites và commit `P0-3: đồng bộ cấu hình chạy demo`.

### Task 4: tài liệu/báo cáo

**Files:** `README.md`, `docs/P0-BEFORE-DEMO-REPORT.md`.

- [ ] Cập nhật React là bản chính, vanilla là bản cũ, bỏ “Phase 0”, sửa số test thành số thực.
- [ ] Ghi file đã đổi, baseline/sau sửa, rủi ro còn lại và 3 câu hỏi hội đồng kèm trả lời.
- [ ] Chạy kiểm tra cuối và rà `git diff --check`.
