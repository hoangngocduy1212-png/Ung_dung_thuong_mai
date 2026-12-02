# Checklist trước giờ báo cáo

- [x] `npm test`: 137 đạt, 0 lỗi.
- [x] `npm run test:local`: 137 đạt, 0 lỗi.
- [x] `node test/test-checkout-pricing.js`: 65 PASS, 0 FAIL.
- [x] `node docs/bao-cao/demo-check.mjs`: checkout 2 shop express, group total 7.800.000đ, 2 đơn `hoan_tat`, cộng 768 điểm.
- [x] `frontend-react`: `npm run build` thành công; còn cảnh báo chunk JS lớn hơn 500 kB.
- [x] `.env.example`: `ALLOW_FAKE_PAY=false`, API 5000, React 5173.
- [x] Runtime chính không còn port 5001/5174 hoặc nhãn “Phase 0”.
- [x] Không xóa UI/raw/Collection.docx; chỉ ghi nhận tài sản nặng/thừa.

## Phát hiện

- **Trung:** `docs/CSKH.md` và `docs/PROJECT_MASTER_AUDIT_AND_HANDOVER.md` còn nhắc port 5001; đây là tài liệu lịch sử/CSKH, chưa đồng bộ hoàn toàn.
- **Trung:** script demo cần chạy trên DB seed sạch; nếu sản phẩm hết stock thì seed lại.
- **Thấp:** VNPay IPN localhost không nhận callback nếu thiếu tunnel; dùng COD dự phòng.
