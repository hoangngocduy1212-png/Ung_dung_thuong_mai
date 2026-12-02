# 08 — Kiểm tra lỗi trước buổi báo cáo

Ngày kiểm tra: 03/12/2026. Phần này chỉ đọc/chạy; không sửa `server/src` hoặc `frontend-react/src`.

## A. Kết quả chạy thật

- `npm test`: **137 đạt, 0 lỗi**; `npm run test:local`: **137 đạt, 0 lỗi**.
- `node test/test-checkout-pricing.js`: **65 PASS, 0 FAIL**.
- `node docs/bao-cao/demo-check.mjs` trên DB vừa seed sạch: **tất cả bước đạt**; group `TT261203M8O22`, group total `7.700.000đ`, 2 đơn mỗi phí ship `60.000đ`, voucher `SAN100K` giảm `100.000đ`, điểm hoàn tất `758`.
- `npm run build`: đạt; cảnh báo chunk lớn hơn 500 kB.
- `npx tsc -b --pretty false`: đạt, không output. `npm run lint`: exit 0; còn nhiều warning React hooks/impure render, không có error.
- Baseline trước đợt sửa P0 được ghi nhận là **135 test**; hiện baseline chạy thực tế là **137**.

## B. Phát hiện theo mức độ

### Cao

Chưa xác minh được lỗi mức cao bằng các lệnh và luồng seed hiện có. Các route backend chính có `auth`/`requireRole`; route seller lọc dữ liệu theo `req.shop._id` (`server/src/routes/seller.js:19,88-112`), còn middleware nạp lại User từ DB mỗi request (`server/src/middleware/auth.js`).

### Trung bình

1. **Tràn ngang trên mobile.** Tái hiện: mở bằng Playwright viewport 375px, đăng nhập owner và vào `/seller`, `/seller/products`, `/seller/orders`, `/seller/vouchers`, `/seller/settings`, hoặc admin `/admin/shops`, `/admin/users`, `/admin/brands`, `/admin/products`, `/admin/orders`, `/admin/vouchers`; đo được `scrollWidth` 519–1143 trong khi viewport 375. Trang vẫn render, nhưng nội dung có thể bị khuất. Đề xuất: rà layout/sidebar/table và thêm breakpoint/overflow có chủ đích.

2. **Tài nguyên ngoài làm console báo lỗi khi môi trường không có mạng.** Playwright ghi nhận `ERR_NETWORK_ACCESS_DENIED` cho Google Fonts và ảnh Unsplash ở trang chủ/sản phẩm; không thấy lỗi API nội bộ hoặc `pageerror`. Đề xuất: bundle font/ảnh demo hoặc có fallback cục bộ khi trình diễn offline.

3. **Upload chỉ kiểm tra MIME.** `server/src/middleware/upload.js:16-19` giới hạn 3 MB và cho png/jpeg/webp/gif theo `file.mimetype`, chưa kiểm tra magic bytes/nội dung thật. Đề xuất: kiểm tra signature bằng thư viện ảnh và re-encode ảnh trước khi lưu.

4. **Voucher có race condition khi tạo cùng mã.** `server/src/routes/seller.js:294-297` làm `exists` rồi mới `create`; hai request đồng thời có thể cùng vượt qua. Đề xuất: unique index cho code theo nghiệp vụ và xử lý lỗi duplicate key.

### Thấp

5. **Cảnh báo chất lượng frontend.** Build/tsc/lint vẫn đạt nhưng lint cảnh báo set-state trong effect, dependency thiếu và `Date.now()`/`Date` trong render ở các trang admin/seller/order. Đề xuất: xử lý từng warning để tránh render không ổn định.

6. **Thống kê đọc toàn bộ đơn bằng JavaScript.** `server/src/services/statsService.js` dùng vòng lặp trên kết quả `Order.find().lean()`, không dùng aggregate; `server/src/models/Order.js:10-12,36` có index đơn trên groupCode/customer/shop/status nhưng chưa có compound index cho truy vấn thống kê. Đề xuất: aggregate và bổ sung index sau khi đo tải.

## C. Rà soát bảo mật/nghiệp vụ

- Staff seller chỉ đi qua `auth` + `requireRole('seller')`; các route sau `server/src/routes/seller.js:66` cần shop active. Owner-only được gắn rõ ở quản trị shop/staff/stats. Staff bị khóa/rejected sẽ bị chặn ở middleware sau khi token gửi lại vì middleware đọc trạng thái User từ DB; token không bị “thu hồi” riêng nhưng không còn dùng được.
- `server/src/routes/staff.js` là CSKH toàn hệ thống, nên đọc complaint/order theo vai trò là có chủ đích; route detail customer chọn rõ `fullName,email,phone,status,points,createdAt,addresses`. Chưa thấy passwordHash/token trong response; User có `select:false` và `toJSON` xóa reset fields (`server/src/models/User.js:32-42`).
- Validate Zod hiện diện ở auth, seller voucher/product và các route nghiệp vụ đã rà; chưa chứng minh exhaustive cho mọi field route nên phần còn lại ghi “chưa xác minh” nếu cần mở rộng.
- Stock checkout dùng điều kiện atomic `stock: {$gte: qty}` trong `server/src/services/orderService.js`; điểm hoàn tiền dùng `Math.min(current points, pointsEarned)` rồi `$inc` âm có điều kiện, nên không tạo điểm âm ở luồng đã test (`orderService.js:212-220`).

## D. Quên mật khẩu từ đầu đến cuối

`LoginPage.tsx:72-100` kiểm tra email rồi gọi `authService.forgotPassword`; backend `server/src/routes/auth.js:134-145` lưu SHA-256 token và hạn 15 phút (`resetTokenHash`, `resetTokenExpires`), nhưng chưa gửi email: chỉ trả `devResetToken` khi `!config.isProd`. Reset kiểm tra hash/hạn, đổi mật khẩu và xóa token (`auth.js:148-156`). Đây là flow dev hoàn chỉnh qua token trả response; production không lộ token nhưng hiện chưa có provider email để người dùng nhận token, cần bổ sung trước khi coi là production-ready.

## E. Phần B — khảo sát OTP, chưa viết code

a. Có thể dùng lại `resetTokenHash` và `resetTokenExpires` trong `server/src/models/User.js:32-33`; OTP 6 số nên hash vào cùng field, hạn ngắn hơn. Không cần thêm field, nhưng phải chống dùng lại và phân biệt loại token bằng quy ước/flow.

b. `User.phone` là `required: true` nhưng chưa `unique`/`index` (`User.js:21`); đăng nhập email hoặc SĐT cần query OR và chuẩn hóa số. Hiện có rủi ro hai user trùng SĐT vì DB chưa có unique constraint.

c. Có thể dùng rate limiter hiện có để giới hạn request/submit theo IP và route, nhưng không lưu số lần sai theo từng user/OTP; NAT/đổi IP và nhiều OTP song song là hạn chế. Cần invalidate OTP sau khi dùng.

d. Cần SMTP provider/thư viện gửi mail và biến môi trường host/port/user/password/from. Dev có thể log OTP ở server console khi SMTP chưa cấu hình; production tuyệt đối chỉ trả thông báo chung, không trả OTP/token.

e. Dự kiến sửa `server/src/routes/auth.js`, `server/src/models/User.js` nếu chọn unique phone, `server/src/config.js`, middleware/rate-limit, service mail mới, `frontend-react/src/services/authService.ts` và màn hình reset/OTP. Ước lượng 0,5–1 ngày cho OTP dev + test; 1–2 ngày thêm SMTP, chống lạm dụng và kiểm thử tích hợp.

## F. Kết luận để demo

Các kiểm thử tự động, pricing, seed/demo, build và typecheck đều đạt. Việc cần xử lý trước demo là dùng viewport desktop cho seller/admin hoặc sửa responsive; nếu demo offline, chấp nhận ảnh/font ngoài không tải hoặc chuẩn bị fallback cục bộ. Chưa có phát hiện đã tái hiện được về lộ password/token, cross-shop seller, stock âm hoặc điểm âm.
