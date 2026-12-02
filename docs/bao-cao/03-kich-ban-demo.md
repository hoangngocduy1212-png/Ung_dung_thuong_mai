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

## Bảng thao tác chi tiết và trang React

| Bước | Tài khoản/thao tác | Kết quả mong đợi | Lời thuyết minh | Trang React |
|---|---|---|---|---|
| Đăng ký shop | Khách mới ở `/register`, chọn seller owner, nhập tên shop | User seller và Shop được tạo; Shop `pending`, chờ duyệt | “Tách user và shop pending giúp admin kiểm soát marketplace.” | `RegisterPage.tsx` |
| Admin duyệt | `admin@shop.local / Admin@123`, mở quản lý shop, approve shop pending | Shop thành `active`, seller mới dùng được nghiệp vụ | “Chỉ shop active mới qua `requireActiveShop`.” | `AdminShopsPage.tsx` |
| Seller thêm sản phẩm | Owner seller đăng nhập, vào sản phẩm, tạo product + variant + stock | Product thuộc đúng shop, có giá và tồn kho | “Variant là nơi giữ giá và tồn kho thật.” | `SellerProductsPage.tsx`, `SellerProductFormPage.tsx` |
| Khách nhận voucher | `khach@shop.local / Khach@123`, mở voucher và claim | UserVoucher `unused`; checkout gửi ID voucher theo shop | “Voucher được claim trước, server mới kiểm tra minOrder/scope.” | Chưa có trang voucher khách riêng được xác minh; route nằm trong `customer.js` |
| Mua 2 shop express | Khách thêm 2 sản phẩm, chọn express, checkout | Hai Order cùng groupCode; mỗi order phí 60.000đ | “Mỗi kiện của mỗi shop chịu riêng phụ phí express.” | `CartPage.tsx`, `CheckoutPage.tsx` |
| Nhận hàng và đánh giá | Seller chuyển 3 trạng thái; khách confirm received; mở review | Order `hoan_tat`, điểm tăng, review tạo được | “Chỉ order hoàn tất mới đủ điều kiện đánh giá.” | Có Order pages; trang review khách riêng chưa được xác minh |
| Khiếu nại | Khách mở complaint từ order hoàn tất | Complaint `moi`, gắn customer/order/shop | “Complaint là luồng hậu mãi tách khỏi trạng thái vận chuyển.” | Chưa có trang complaint khách riêng được xác minh; route nằm trong `customer.js` |
| CSKH chuyển admin | `cskh@shop.local / Cskh@123`, mở complaint pool, chọn escalate | Complaint `chuyen_admin`, có note và thời điểm chuyển | “CSKH xử lý tuyến đầu; ca chưa giải quyết được chuyển admin.” | Frontend React CSKH riêng chưa được xác minh; tài liệu UI hiện có là `frontend/staff.html` |
| Admin xử lý | Admin mở complaint đã chuyển, nhập kết quả | Complaint `da_xu_ly`; tùy chọn `forceRefund` chỉ áp dụng đơn đã giao/hoàn tất | “Admin là điểm quyết định cuối và có thể gọi refundOrder.” | `AdminComplaintsPage.tsx` |

## Kiểm chứng tự động

Chạy `node docs/bao-cao/demo-check.mjs` sau khi seed và server chạy. Script dùng COD, giỏ hai shop, express, seller giao hàng và khách xác nhận; in groupCode, phí từng đơn, tổng group và điểm.

## Rủi ro demo

- VNPay sandbox cần credential và IPN public/tunnel; localhost không tự nhận callback server-to-server.
- Nếu VNPay lỗi, trình diễn COD theo cùng state machine.
- Seed lại bằng `npm run seed:demo`; không chạy seed trên database test/Atlas không được cho phép.
