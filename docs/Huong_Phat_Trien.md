# Hướng Phát Triển Đề Tài

Dự án "Xây dựng web-app quản lý lớp học hỗ trợ điểm danh dựa trên ảnh chụp và mạng CNN" đã hoàn thành các mục tiêu cơ bản về việc tự động hóa quá trình điểm danh, tuy nhiên vẫn còn nhiều không gian để cải tiến và phát triển mở rộng trong tương lai nhằm đưa hệ thống vào áp dụng thực tế ở quy mô lớn tại các trường Đại học/Cao đẳng.

Dưới đây là một số hướng phát triển đề tài có thể tiếp tục triển khai:

## 1. Nâng cấp cốt lõi AI (Mô hình nhận diện)

### a) Anti-Spoofing (Chống giả mạo hay Liveness Detection)
- **Vấn đề hiện tại:** Hệ thống hiện tại có thể bị sinh viên qua mặt bằng cách dùng thiết bị di động giơ hình ảnh tĩnh hoặc video của người khác lên trước camera.
- **Hướng giải quyết:** Tích hợp module "Liveness Detection" (phát hiện thực thể sống). Sử dụng các mạng nơ-ron phân loại sâu (như MobileNetV3 hoặc EfficientNet) để phân biệt giữa khuôn mặt thật (3D) và ảnh chụp lại từ mặt phẳng (2D). Công nghệ này có thể dựa vào phân tích kết cấu (texture) vi mô trên da báo hiệu màn hình thiết bị hoặc độ chớp mắt.

### b) Xử lý môi trường đa người (Multi-face tracking)
- **Vấn đề hiện tại:** Việc nhận diện khi toàn bộ lớp cùng vào khung hình camera có thể dẫn đến quá tải bộ nhớ và phần cứng khi nhận diện hàng chục khuôn mặt ở cùng một thời điểm.
- **Hướng giải quyết:** Tích hợp mô hình "Object Tracking" (ví dụ SORT đa đối tượng, DeepSORT hoặc ByteTrack). Hệ thống sẽ gắn ID theo dõi cho một khuôn mặt trong video stream thay vì phải liên tục gọi vào mô hình ArcFace mỗi frame, giảm tải đáng kể cho Server và tăng FPS điểm danh theo luồng (CCTV).

## 2. Phát triển hạ tầng Backend và Microservices

### a) Hàng đợi thông điệp (Message Queue)
- **Vấn đề hiện tại:** Giao tiếp qua HTTP Request trực tiếp giữa Backend API (Express) và AI Service (FastAPI) có thể bị thắt cổ chai (bottleneck) nếu có hàng chục lớp học điểm danh cùng lúc (1000 - 2000 request ảnh/giây).
- **Hướng giải quyết:** Sử dụng Message Queue như **RabbitMQ** hoặc **Apache Kafka**, hoặc Redis. Các request lưu ảnh được đây về hàng đợi, worker pool của FastAPI từ từ bốc ra xử lý và đẩy lại kết quả. Đảm bảo hệ thống không bị nghẽn mạch (Timeout) ở thời gian cao điểm.

### b) Tối ưu hóa Database và Caching
- **Hướng giải quyết:** Chuyển các vector đặc trưng (Face Embeddings) hiện lưu trữ qua MySQL / RAM cục bộ sang **Vector Database** chuyên dụng như **Milvus** hoặc **Qdrant**. Khi số lượng sinh viên đạt hàng chục ngàn với hàng trăm ngàn ảnh, việc dùng tính toán cosin thủ công (cosine similarity) trên NumPy array không còn khả thi. Bổ sung **Redis** để lưu trữ (cache) danh sách điểm danh theo real-time.

## 3. Mở rộng tính năng cho Web-App (Frontend)

### a) Ứng dụng PWA (Progressive Web App) / App Mobile
- **Hướng phát triển:** Chuyển đổi React Frontend sang dạng PWA hoặc xây dựng ứng dụng di động độc lập bằng React Native. Giảng viên có thể cài đặt dễ dàng lên iPad/Phone để điểm danh cầm tay ở bất kỳ lớp học nào mà không lệ thuộc vào máy tính bàn.

### b) Báo cáo phân tích chuyên sâu (Analytics Dashboard)
- Tích hợp biểu đồ thống kê học tập nâng cao, dự đoán xu hướng nghỉ học (dự đoán sinh viên có nguy cơ rớt môn dựa trên tần suất vắng, đi trễ thông qua Regression Models).
- Tự động xuất email báo cáo cảnh báo tuần tới phụ huynh hoặc email nhắc nhở tự động cho sinh viên nghỉ liên tiếp 2-3 buổi.

## 4. Tích hợp với hệ sinh thái quản lý nhà trường (EdTech)
- **Chuẩn hoá API:** Thiết kế các module có khả năng được sử dụng qua REST API hoặc GraphQL làm dịch vụ thứ 3. Hệ thống điểm danh hiện tại sẽ cắm trực tiếp được vào các nền tảng giáo dục lớn của trường như **Moodle**, Canvas hoặc Edmodo thay vì hoạt động hoàn toàn đơn lập.
- **SSO (Single Sign-On):** Hỗ trợ đăng nhập với tài khoản Microsoft Office 365, Google Workspace của sinh viên thông qua tài khoản email do trường cấp (ví dụ: `@student.hcmute.edu.vn`).

## 5. Quy trình DevOps và Triển khai
- Chuyển hóa toàn bộ môi trường sang nền tảng **Docker**, bao đóng Backend, Frontend, MySQL và AI-Service lại thành các file `docker-compose.yml` để việc scale (mở rộng) trên Cloud (AWS/Google Cloud Platform/Azure) thông suốt.
- Triển khai luồng CI/CD (Continuous Integration / Continuous Deployment) sử dụng GitHub Actions, giúp tự động test và tự động đưa các bản cập nhật tính năng (ví dụ nâng cấp mô hình AI) lên Server một cách an toàn mà không bị "down-time".
