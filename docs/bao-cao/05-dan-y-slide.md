# Dàn ý slide (10–12 slide)

1. **Bài toán:** marketplace nhiều shop; mục tiêu đặt hàng, thanh toán, hậu mãi. Hình: customer journey.
2. **Tác nhân/chức năng:** customer, seller owner/staff, CSKH, admin. Hình: sơ đồ vai trò.
3. **Kiến trúc:** React/Vite, Express/Mongoose, MongoDB, VNPay. Hình: architecture diagram.
4. **Checkout đa shop:** mỗi shop một Order, chung groupCode. Hình: giỏ → hai đơn.
5. **Tài chính:** voucher platform/shop, sellerRevenue, express theo từng kiện. Hình: công thức tổng tiền.
6. **Tồn kho và thanh toán:** update stock có điều kiện, VNPay HMAC/IPN. Hình: sequence checkout → IPN.
7. **ER mua hàng:** User, Shop, Product, Variant, Order, PaymentTransaction. Hình: `02-er.md`.
8. **State machine:** xác nhận → giao → hoàn tất/hậu mãi. Hình: `01-trang-thai-don.md`.
9. **Demo:** đăng nhập, giỏ 2 shop express, COD/VNPay, seller giao, khách xác nhận. Hình: screenshot luồng.
10. **Kiểm thử:** 137 smoke/local và 65 pricing PASS; nêu baseline 135. Hình: terminal output.
11. **Hạn chế:** chưa transaction checkout, partial refund, chat; VNPay cần IPN public. Hình: risk matrix.
12. **Kết luận:** nghiệp vụ chính đã kiểm chứng; hướng phát triển là transaction, aggregate/index, chat.
