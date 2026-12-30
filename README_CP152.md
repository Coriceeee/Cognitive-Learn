# CP152 — Tra cứu hai danh mục trong NEXUS

Dữ liệu: CP151 (405 dòng bản sao cổng tuyển sinh do người dùng cung cấp) và 382 dòng Excel danh mục công lập. Giữ nguyên mã theo từng hệ, 117 ứng viên khớp tên chính xác và 12 ứng viên mới sau bỏ dấu/chuẩn hóa dấu câu. 253 dòng chưa khớp. Chưa xác nhận liên kết pháp nhân, tình trạng hoạt động, tuyển sinh, hay độ bao phủ quốc gia. Không dùng mã hành chính thay mã tuyển sinh. Không ghi Firestore.

Giải nén ngoài repo, sao chép đúng `src`, `tools`, `tests` vào repo đang có CP150/151. Không ghi đè README gốc. Chạy:

```
node --experimental-strip-types --test tests/cla-national-directory-cp152.test.mjs
node tools/cla_install_national_directory_cp152.mjs
npx tsc --noEmit
```

Installer chỉ sửa `src/page/nexus/KnowledgeBaseAuditPanel.tsx`, sao lưu ngoài repo, từ chối nếu anchor không khớp. Chạy `npm run dev`, vào NEXUS / ATLAS / Kiểm toán Knowledge Base, tìm `CĐ.II.224.0`, `C16`, `cao dang vinh phuc`. Kiểm tra hai nguồn hiển thị riêng, 787 dòng và 0 liên kết xác minh. Chưa tích hợp các bản ghi công lập vào danh sách đề xuất trường của học sinh; chỉ module tra cứu dùng chung và bảng Admin. Không deploy. 8/8 test chạy với dữ liệu CP151 trong môi trường độc lập; chưa test build thực tế của dự án.
