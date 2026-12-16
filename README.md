# FLO HUB

Nền tảng hỗ trợ cộng đồng trao đổi nhiệm vụ và điểm uy tín — *"Kết nối cộng đồng – cùng nhau phát triển"*.

## Cách triển khai trên GitHub Pages (không cần Python, không cần Node.js)
1. Tải project về máy và giải nén.
2. Tạo tài khoản tại `https://github.com` và tạo repository mới (ví dụ `flo-hub`), chọn **Public** nếu dùng GitHub Pages miễn phí.
3. Mở repository trên GitHub -> bấm **Add file** -> **Upload files**, kéo thả toàn bộ file và thư mục (`css/`, `js/`, `assets/`, các file `.html`) -> bấm **Commit changes**.
4. Tạo project miễn phí trên Supabase (`https://supabase.com`), chạy câu lệnh SQL tạo bảng ở phần cấu hình database, lấy **Project URL** và **anon public key**.
5. Mở `js/database.js`, thay `YOUR_SUPABASE_PROJECT_URL` và `YOUR_SUPABASE_ANON_KEY` bằng giá trị thực tế (không đưa `service_role` secret key vào frontend).
6. Vào **Settings** -> **Pages** trên repo GitHub -> chọn **Deploy from a branch** -> nhánh `main` -> thư mục `/ (root)` -> **Save**. Chờ 1–3 phút để nhận link `https://<ten-user>.github.io/<ten-repo>/`.
7. Muốn dùng tên miền riêng: vào **Settings** -> **Pages** -> **Custom domain**, nhập tên miền và trỏ bản ghi DNS theo hướng dẫn.
8. Cập nhật website: sửa file trên máy rồi upload lại, hoặc sửa trực tiếp trên GitHub rồi bấm **Commit changes**; GitHub Pages sẽ tự động xây dựng lại sau khoảng 1–2 phút.
