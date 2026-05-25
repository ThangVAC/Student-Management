# Giải trình về đề tài: Xây dựng web-app quản lý lớp học hỗ trợ điểm danh dựa trên ảnh chụp và mạng CNN

Tài liệu này giải trình về các khía cạnh cốt lõi của đề tài "Xây dựng web-app quản lý lớp học hỗ trợ điểm danh dựa trên ảnh chụp và mạng CNN", tập trung vào việc áp dụng thuật toán CNN (Mạng nơ-ron tích chập) cho bài toán nhận diện khuôn mặt và các vấn đề liên quan khi triển khai hệ thống.

## 1. Giới thiệu tổng quan

Đề tài nhằm giải quyết vấn đề điểm danh thủ công truyền thống vốn tốn thời gian và dễ xảy ra sai sót. Việc ứng dụng AI, cụ thể là công nghệ nhận diện khuôn mặt dựa trên mạng CNN (Convolutional Neural Network) kết hợp với kiến trúc ứng dụng Web hiện đại (Monorepo gồm Frontend, Backend, và AI Service riêng biệt) mang lại giải pháp tự động, nhanh chóng và chính xác.

## 2. Giải trình về thuật toán CNN trong bài toán Nhận diện khuôn mặt

### 2.1. Convolutional Neural Network (CNN) là gì?

Mạng nơ-ron tích chập (CNN) là một lớp kiến trúc của Deep Learning chuyên biệt dùng để xử lý dữ liệu có cấu trúc dạng lưới, tiêu biểu nhất là hình ảnh. Điểm khác biệt mạnh mẽ nhất của CNN so với mạng nơ-ron truyền thống (Feed-forward Neural Network) là:
- **Tính bất biến dịch chuyển (Translation Invariance):** Có thể nhận diện các đặc trưng (mắt, mũi, miệng) dù chúng nằm ở vị trí nào trong ảnh.
- **Có sự chia sẻ trọng số:** Giúp làm giảm lượng tham số, tăng tốc độ tính toán.
- **Trích xuất đặc trưng tự động:** Các lớp tích chập (Convolutional Layers) đóng vai trò như các bộ lọc (filters). Lớp đầu học các đặc trưng đơn giản (cạnh, góc, màu sắc), và các lớp sau kết hợp chúng lại thành đặc trưng phức tạp (hình dạng khuôn mặt, cấu trúc mắt).

### 2.2. Vai trò của CNN trong luồng điểm danh tự động

Hệ thống AI xử lý nhận diện qua một đường ống (pipeline) với 3 giai đoạn dùng CNN:

#### a) Phát hiện khuôn mặt (Face Detection)
- **Mục tiêu:** Tìm ra vị trí khung giới hạn (bounding box) của một hay nhiều khuôn mặt trong ảnh hoặc camera frame, đồng thời đánh dấu các điểm mốc (landmarks) như mắt, mũi, miệng.
- **Thuật toán áp dụng:** Hệ thống sử dụng một mô hình CNN chuyên biệt (ví dụ: RetinaFace). Mạng CNN này sẽ quét qua toàn bộ cấu trúc ảnh và đưa ra danh sách các vị trí chứa khuôn mặt.
- **Chuẩn hoá (Alignment):** Sử dụng các mốc (landmarks), khuôn mặt sẽ được cắt (crop) và căn chỉnh (xoay lại cho thẳng) trước khi chuyển sang bước tiếp theo, nhằm cải thiện độ chính xác.

#### b) Trích xuất đặc trưng (Face Feature Extraction)
- **Mục tiêu:** Chuyển đổi một bức ảnh khuôn mặt (sau khi xoay và cắt) thành một vector số học (thường là 128 hoặc 512 chiều) gọi là *Face Embedding*. Đây là cốt lõi của bài toán.
- **Mô hình kiến trúc CNN (như ArcFace/InsightFace):** 
  - Mô hình dùng kiến trúc ResNet (mạng CNN có kết nối tắt - residual connections để đào tạo các mạng rất sâu).
  - Vấn đề cốt lõi không phải là chỉ phân loại "đây là ai" (Softmax) mà là "khoảng cách (sự khác biệt) giữa hai người".
  - Mô hình sử dụng các hàm loss như **ArcFace Loss**, tối ưu theo cách giúp *tạo vector* của những bức ảnh cùng một người nằm rất gần nhau, và của những người khác nhau sẽ bị đẩy ra xa nhau trong không gian đa chiều. 

#### c) So khớp / Nhận diện (Face Matching)
- **Mục tiêu:** So sánh vector embedding vừa trích xuất từ camera với các vector embedding đã đăng ký (lưu trong cơ sở dữ liệu/bộ nhớ).
- **Thuật toán:** Phép đo Cosine Similarity (Độ tương tự Cosin). Nếu độ tương tự giữa vector cần xét và một vector gốc vượt qua một ngưỡng ngưỡng (Threshold, ví dụ `0.6`), hệ thống sẽ công nhận đó là người đã đăng ký.

### 2.3. Lợi ích khi dùng InsightFace (ArcFace/ResNet CNN)
Đề tài sử dụng thư viện **InsightFace** (dựa trên ONNX Runtime). Lợi ích:
- Trích xuất ra vector đặc trưng vô cùng mạnh mẽ, hoạt động tốt với các góc nghiêng, ánh sáng yếu hoặc người đang đeo kính v.v.
- Không cần quá trình "train lại" (retrain). Việc "đăng ký" sinh viên mới thực chất chỉ là hệ thống cho qua mô hình CNN 1 lần để thu về Vector Embedding và lưu lại.

---

## 3. Các vấn đề cốt lõi khi triển khai theo đề tài

### 3.1. Bài toán về độ chính xác và điều kiện ngoại cảnh
Trong thực tế, môi trường ánh sáng lớp học và chất lượng camera có thể làm giảm hiệu quả nhận diện.
- **Giải pháp:** Yêu cầu sinh viên đăng ký nhiều góc mặt lúc khởi tạo (System yêu cầu n-số lượng ảnh). CNN (InsightFace) có khả năng chống chịu ánh sáng khá tốt vì nó đã được train trên tập hàng triệu mặt người đa dạng.
- **Tham số Threshold:** Hệ thống cài đặt tham số `FACE_RECOGNITION_THRESHOLD` trong env. Nếu chỉnh cao quá, có thể dẫn đến False Rejection (Sinh viên đi học thật mà không nhận ra). Nếu chỉnh thấp quá, có thể dẫn đến False Acceptance (Nhận nhầm người này thành người kia). Trong điều kiện ánh sáng lớp học, ngưỡng `0.5` - `0.65` là hợp lý.

### 3.2. Hiệu suất (Performance) & Tốc độ thời gian thực (Real-time)
Thuật toán mạn CNN truyền thống rất nặng, yêu cầu GPU. Tuy nhiên, web-app phải hoạt động ổn thoả được trên CPU phổ thông hoặc thiết bị nhà trường.
- **Giải pháp:** Sử dụng mô hình CNN phiên bản rút gọn tĩnh (ví dụ `buffalo_sc` hoặc inference qua `ONNX Runtime` CPU). Nhờ đó thời gian detect & extract embedding giảm xuống chỉ còn khoảng ~50-100 mili-giây, đáp ứng tiêu chí realtime điểm danh liên tục.

### 3.3. Vấn đề đồng trạng và cấu trúc Micro-service
Vì chạy model CNN bằng Python cực kỳ phổ biến và hỗ trợ tốt nhưng Backend web thì mạnh về Node.js (TypeScript), đề tài đã chia ra kiến trúc:
- **FastAPI (AI Service - Python):** Chuyên làm nhiệm vụ load model CNN lên bộ nhớ RAM. Khi có API call truyền ảnh camera vào thì đẩy ảnh qua model -> trích vector -> Query cơ sở dữ liệu hoặc so sánh trên RAM -> Trả về JSON `{ studentId: SVxyz }`.
- **Node.js (Backend Service):** Nhận JSON từ AI service, kiểm tra logic nghiệp vụ (sinh viên này có đang học môn này lúc này không? Buổi học này điểm danh chưa?). Nếu hợp lệ, lưu vào MySQL và phát tín hiệu `Socket.IO` sang Frontend.
- **React Frontend:** Nhận tín hiệu Socket.IO hiển thị lập tức ảnh đại diện và pop-up trạng thái "Điểm danh thành công" ra màn hình giảng viên.

### 3.4. Vấn đề "Anti-Spoofing" (Chống giả mạo)
Có một nguy cơ sinh viên lấy điện thoại giơ ảnh chụp bạn báo cho camera để điểm danh giùm.
- Trong phạm vi đề tài cơ bản: Mô hình có thể bị qua mặt bởi màn hình điện thoại chụp kề sát. 
- **Hướng giải quyết mở rộng:** Cần tích hợp thêm module CNN chuyên dùng phân loại ảnh chụp lại hay là người thật (Liveness Detection - chống giả mạo 2D/3D), tuy nhiên module này có thể đòi hỏi tài nguyên tính toán cao và chưa bắt buộc với một lớp học truyền thống.

### 3.5. Quản lý lưu trữ ảnh gốc và tính riêng tư
Ảnh sinh viên đăng ký phải được quản lý chặt để tránh quá tải CSDL.
- **Giải pháp thiết kế:** Đề tài sử dụng FTP Server lưu trữ ảnh vật lý tĩnh. Database MySQL chỉ trỏ đến đường dẫn. 
- Để bảo mật: Ứng dụng cung cấp flag `FACE_ENCRYPTION_KEY` để sẵn sàng mã hoá các data/ảnh bảo vệ quyền riêng tư cá nhân khi cần thiết nếu hệ thống triển khai Production (fernet AES-128).

## 4. Tổng kết

Việc sử dụng mạng mạn CNN (ArcFace/ResNet thông qua InsightFace) trên dịch vụ Python FastAPI biệt lập không chỉ giúp tăng tỷ lệ nhận diện lên đến 98-99% trên tập tiêu chuẩn, mà còn không ảnh hưởng tới tiến trình đơn luồng I/O tốc độ cao của Backend Node.js. Đây là mô hình chuẩn cho bài toán tích hợp Computer Vision vào Web Server cho hiệu suất xử lý tương tác thân thiện với người sử dụng trong quản lý giáo dục.
