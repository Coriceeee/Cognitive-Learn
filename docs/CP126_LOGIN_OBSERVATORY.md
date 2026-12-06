# CP126 — Cognitive Observatory Login Experience

**Phạm vi:** thiết kế lại màn hình đăng nhập/đăng ký tại \`/\` theo hướng premium dark observatory; không thay đổi kiến trúc ứng dụng, route hoặc nghiệp vụ xác thực.

## Thiết kế

- Hero trái: thông điệp "Hiểu bản thân. Chọn đúng tương lai.", ba giá trị cốt lõi và sơ đồ trực quan các luồng dữ liệu.
- Bốn bước hướng dẫn: tạo hồ sơ, hiểu năng lực, khám phá ngành/trường, lập kế hoạch.
- Card đăng nhập phải: glass surface, trạng thái rõ ràng, input có biểu tượng, password reveal, khôi phục mật khẩu, Google Login, đăng ký và thử lại xác minh quyền.
- Dải cuối trang giới thiệu sáu phân hệ ORIGO, NOESIS, ATLAS, PRONOIA, EVIDENTIA, PRAXIS.
- Responsive desktop/tablet/mobile, focus-visible, reduced-motion, nhãn form và trạng thái aria-live.

## Bất biến bảo mật

- Không thêm bộ chọn vai trò có thể làm người dùng hiểu rằng họ tự chọn được quyền quản trị.
- Đăng nhập tiếp tục xác minh hồ sơ bằng \`getDocFromServer\` và \`checkAccountDocument\`.
- Quyền \`admin\` chỉ được cấp từ hồ sơ Firestore hợp lệ; đăng ký mới vẫn chỉ tạo vai trò \`student\`.
- Giữ nguyên Email/Password, Google popup, đăng ký, reset mật khẩu, retry xác minh quyền và chẩn đoán lỗi mạng Firebase.
- Không thay đổi Firebase config, Firestore Rules, dữ liệu, API hay route.
- Không deploy Firebase Hosting hoặc Vercel.

## Kiểm tra

- \`npm run test:cp126:login-observatory\`
- \`npm run test:cp77:login-copy\`
- \`npm run test:cp109:student-experience\`
- \`npm run build\`

Browser/real-account acceptance vẫn cần được thực hiện sau khi đồng bộ mã nguồn về máy phát triển.
