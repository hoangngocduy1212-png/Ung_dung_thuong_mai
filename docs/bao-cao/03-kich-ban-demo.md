# Kịch bản demo trước hội đồng

## Chuẩn bị

1. `cd server && npm install`.
2. Dùng MongoDB local, chạy `npm run seed:demo`.
3. Chạy `npm start`, kiểm tra `GET http://localhost:5000/api/health`.
4. Chạy React bằng `cd frontend-react && npm run dev`, mở `http://localhost:5173`.

## Luồng trình diễn

1. Admin đăng nhập `admin@shop.local / Admin@123`, cho xem quản lý user/shop.
2. Seller `owner@shop.local / Owner@123` mở Seller Studio, thêm/sửa sản phẩm. Các shop demo khác có owner tương ứng trong `server/src/data/demoCatalog.js`, cùng mật khẩu `Owner@123`.
3. Khách `khach@shop.local / Khach@123` thêm sản phẩm của TechZone và GearVN, chọn giao nhanh. Backend tách thành hai Order cùng `groupCode`; mỗi order có phí chuẩn 30.000đ + phụ phí express 30.000đ.
4. Chọn voucher phù hợp từng shop nếu muốn minh họa; voucher sàn giảm tiền khách nhưng không giảm `sellerRevenue`, voucher shop do shop chịu.
5. Chọn online để chuyển sang VNPay sandbox; nếu IPN không public được, dùng COD. Với COD, payment chỉ thành `paid` khi seller chuyển `da_giao`.
6. Seller từng shop chuyển `da_xac_nhan → dang_giao → da_giao`; khách xác nhận nhận hàng để thành `hoan_tat`, cộng điểm và cho đánh giá.
7. Tạo khiếu nại; CSKH nhận và phản hồi hoặc chuyển admin; admin xử lý cuối cùng, có thể ép hoàn tiền nếu đơn đã giao/hoàn tất.

## Kiểm chứng tự động

Chạy `node docs/bao-cao/demo-check.mjs` sau khi seed và server chạy. Script dùng COD, giỏ hai shop, express, seller giao hàng và khách xác nhận; in groupCode, phí từng đơn, tổng group và điểm.

## Rủi ro demo

- VNPay sandbox cần credential và IPN public/tunnel; localhost không tự nhận callback server-to-server.
- Nếu VNPay lỗi, trình diễn COD theo cùng state machine.
- Seed lại bằng `npm run seed:demo`; không chạy seed trên database test/Atlas không được cho phép.
