# Các Thư Viện Được Sử Dụng

Dự án được xây dựng dựa trên mô hình Micro-services (Frontend, Backend, AI Service). Dưới đây là danh sách chi tiết các thư viện cốt lõi và vai trò của chúng trong từng phân hệ:

## 1. AI Service (Python)
Dịch vụ đảm nhận nhiệm vụ nhận diện khuôn mặt, tối ưu xử lý hình ảnh và cung cấp RESTful API.

- **FastAPI**: Web framework tốc độ cao, dùng để xây dựng các API endpoint nhận ảnh từ camera/giảng viên truyền lên. Hoạt động trên chuẩn ASGI.
- **Uvicorn**: Web server (ASGI) lý tưởng dùng để chạy ứng dụng FastAPI trong môi trường production/development.
- **OpenCV-Python (cv2)**: Thư viện xử lý thị giác máy tính mã nguồn mở lớn nhất. Dùng để decode (giải mã) ảnh nhận được, resize, cắt chỉnh (crop) và chuyển đổi hệ màu trước khi đưa vào mô hình AI.
- **NumPy**: Thư viện toán học nền tảng, dùng để chuyển đổi byte ảnh thành ma trận điểm ảnh (tensor) và tham gia các tính toán khoảng cách đại số tuyến tính.
- **InsightFace**: Gói thuật toán Deep Learning hàng đầu về nhận diện khuôn mặt (Face Recognition). Chứa các mô hình đã được pre-train mạnh mẽ (ArcFace / RetinaFace) để phát hiện và trích xuất vector đặc trưng (Face Embeddings).
- **ONNX Runtime (`onnxruntime`)**: Engine tối ưu hóa cực mạnh giúp chạy các mô hình AI (.onnx của InsightFace) mượt mà và tiết kiệm tài nguyên trên CPU (Cross-platform) mà không bắt buộc dùng GPU.
- **Scikit-learn**: Thư viện Máy học (Machine Learning), dùng với chức năng `cosine_similarity` nhằm đo đạc và so khớp khoảng cách/độ tương đồng giữa 2 vector khuôn mặt, từ đó quyết định xem người đó là ai.
- **PyMySQL**: Thư viện dùng để giao tiếp, query dữ liệu từ MySQL (kiểm tra tài khoản, lấy danh sách đường dẫn FTP ảnh).
- **Python-dotenv**: Dùng để nạp các biến môi trường (Environment Variables) cấu hình từ file `.env` chung của Backend.
- **Python-multipart**: Xử lý `multipart/form-data`, giúp FastAPI dễ dàng nhận các file ảnh upload.
- **Cryptography**: Module cung cấp giao thức mã hóa Fernet (AES-128) để mã hoá/giải mã ảnh khuôn mặt khi đẩy lên lưu trữ tại FTP Server, đảm bảo bảo mật sinh trắc học cá nhân.

## 2. Backend Service (Node.js/TypeScript)
Dịch vụ điều phối logic nghiệp vụ, quản lý trạng thái điểm danh và tương tác Cơ sở dữ liệu.

- **Express.js (`express`)**: Web framework phổ biến nhất của Node.js, xử lý toàn bộ REST API kết nối giữa Frontend và Database.
- **TypeScript**: Giúp làm tĩnh hóa mã JS (Typings), kiểm soát chặt chẽ kiểu dữ liệu cho toàn bộ Backend/Frontend.
- **Sequelize**: Thư viện ORM (Object-Relational Mapping), tự động ánh xạ (mapping) từ code TypeScript sang các lệnh SQL, giúp quản lý cấu trúc bảng, query MySQL an toàn chống SQL Injection.
- **MySQL2**: Driver gốc tối ưu cho Node.js giao tiếp với CSDL MySQL.
- **Socket.IO (`socket.io`)**: Quản lý giao thức WebSockets hai chiều. Khi AI Server phát hiện mặt thành công, Backend dùng Socket.IO bắn tín hiệu realtime báo cho ứng dụng giao diện (Frontend) biết.
- **Bcrypt / Bcryptjs**: Dùng để mã hóa một chiều (băm - hash) mật khẩu người dùng lưu vào Database.
- **JSONWebToken (`jsonwebtoken`)**: Quản lý đăng nhập theo cơ chế cấp Token (JWT) không trạng thái (stateless auth).
- **Joi**: Thư viện mạnh mẽ dùng Validate (kiểm tra tính hợp lệ) mọi đầu vào Request Body từ Frontend (ví dụ: email có đúng chuẩn không, password có dài hơn 6 kí tự không...).
- **Multer**: Xử lý Upload file từ phía client khi cần tải tài liệu (Excel/Avatar/Docs).
- **Nodemailer** & **Email-templates**: Hệ thống gửi email tự động (Gửi OTP, Reset mật khẩu, Xác minh email) cho sinh viên/giảng viên.
- **XLSX (`xlsx`)**: Thư viện giúp đọc phân tích cấu trúc file Excel để tính năng "Import hàng loạt danh sách sinh viên" hoạt động trơn tru.
- **Winston / Morgan**: Ghi log hệ thống ra file `.log` hỗ trợ Trace (tìm lỗi) khi maintain/production.
- **Helmet / Cors / Express-rate-limit**: Các middleware tăng tường an ninh mạng (Bảo vệ XSS định tuyến, giới hạn Request DDoS, cấu hình CORS).

## 3. Frontend (React)
Giao diện người dùng (User Interface) và Quản lý trạng thái (State).

- **React 19**: Thư viện cốt lõi mạnh mẽ nhất hiện nay của JS để xây dựng UI dựa trên các Components, hỗ trợ Hooks.
- **Vite & Vitejs/plugin-react**: Công cụ build-tool thế hệ mới (thay thế Webpack/CRA) mang lại khả năng khởi động server và Hot-Reload (HMR) tức thì.
- **React Router DOM**: Quản lý bộ định tuyến điều hướng giữa các trang (Pages) của hệ thống với kiến trúc SPA (Single Page Application).
- **Zustand**: Công cụ quản lý Global State cực kỳ gọn nhẹ (thay thế Redux). Dùng để chia sẻ dữ liệu Auth (User Đăng nhập) và State dữ liệu điểm danh chéo giữa các Components.
- **Tailwind CSS 4**: Utility-First Framework CSS nổi tiếng số 1 hiện nay cho phép code giao diện siêu nhanh thông qua các className trực tiếp, dễ dàng reponsive ra Mobile.
- **HeroUI (hiện tại v3 beta) & HeadlessUI / Heroicons**: Hệ sinh thái UI Components tiên tiến dựa trên React Aria, tối ưu hoàn toàn các hiệu ứng, modal, tab và Icons sẵn sàng cho phát triển dự án chuẩn Enterprise.
- **Axios**: Thư viện HTTP Client tạo các request API về Backend thay vì dùng hàm `fetch()` mặc định, hỗ trợ cấu hình Header kèm Bearer Token JWT tự động.
- **Socket.IO-Client**: Lắng nghe sự kiện điểm danh từ Backend gởi về theo thời gian thực (realtime event listener) mà không cần Load lại trang (F5).
- **React-Chartjs-2 / Chart.js**: Vẽ các biểu đồ cột/tròn cho trang báo cáo điểm danh Analytics (Dashboard) trực quan.
- **Framer Motion**: Thư viện hỗ trợ tạo các hiệu ứng Animations làm đẹp và mềm mại hoá tương tác người dùng UI/UX.
- **React-hot-toast / React-hook-form**: Quản lý thông báo lỗi (Toast Notification góc màn hình) và Quản lý trích xuất Form Data dễ dáng nhất cho luồng thao tác.