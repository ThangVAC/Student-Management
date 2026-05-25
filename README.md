# QLSV Monorepo

Hệ thống Quản lý Sinh viên với tính năng điểm danh bằng khuôn mặt, gồm 3 thành phần chính:
- Frontend: React + Vite + TypeScript
- Backend: Node.js + Express + TypeScript + MySQL
- AI Service: FastAPI + InsightFace + OpenCV

## 1) Thông tin nhanh

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000/api
- Backend health: http://localhost:4000/health
- AI Service: http://localhost:8080

Công nghệ chính:
- Frontend: React 19, Vite, TailwindCSS, Zustand
- Backend: Express 5, Sequelize, Socket.IO, JWT
- AI: FastAPI, InsightFace, OpenCV, onnxruntime
- Database: MySQL

## 2) Yêu cầu môi trường

- Node.js >= 20
- npm >= 10
- Python >= 3.10
- MySQL >= 8
- macOS / Linux / Windows

## 3) Chạy nhanh (khuyên dùng trên macOS)

### Bước 1: Tạo file môi trường cho backend

```bash
cp backend/.env.example backend/.env
```

Sau đó cập nhật các biến tối thiểu trong `backend/.env`:
- DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
- JWT_SECRET
- FRONTEND_URL
- (Nếu cần gửi email) SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS

### Bước 2: Khởi tạo database

Tạo database và import schema:

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS qlsv_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p qlsv_db < database/qlsv_db.sql
```

Nếu bạn dùng user khác `root`, hãy thay đổi lại tại lệnh `mysql` và trong config `backend/.env`.

### Bước 3: Chạy đồng thời 3 dịch vụ

```bash
chmod +x start.sh
./start.sh
```

Script sẽ:
- Cài đặt `node_modules` cho frontend/backend nếu chưa có
- Tạo virtual env Python trong `ai-service/venv` nếu chưa có
- Cài đặt các Python packages cần thiết cho AI service
- Mở 3 cửa sổ Terminal riêng biệt để chạy Backend, Frontend và AI

## 4) Chạy thủ công từng dịch vụ (đa nền tảng)

### 4.1 Backend

```bash
cd backend
npm install
npm run dev
```

### 4.2 Frontend

```bash
cd frontend
npm install
npm run dev
```

### 4.3 AI Service

```bash
cd ai-service
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

## 5) Biến môi trường quan trọng

### Backend (`backend/.env`)

- NODE_ENV=development
- PORT=4000
- FRONTEND_URL=http://localhost:5173
- DB_HOST=localhost
- DB_PORT=3306
- DB_NAME=qlsv_db
- DB_USER=root
- DB_PASSWORD=
- JWT_SECRET=...
- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS (nếu dùng tính năng email)

### Frontend (tùy chọn, file `frontend/.env`)

Nếu không khai báo, frontend sẽ dùng mặc định localhost:
- VITE_API_URL=http://localhost:4000/api
- VITE_SOCKET_URL=http://localhost:4000
- VITE_AI_SERVICE_URL=http://localhost:8080

### AI Service

AI service đọc biến môi trường từ `backend/.env` (xem logic trong `ai-service/main.py`).
Các biến có ý nghĩa:
- FACE_RECOGNITION_THRESHOLD (mặc định 0.5)
- ATTENDANCE_INTERVAL_MINUTES (mặc định 5)
- FTP_HOST, FTP_PORT, FTP_USER, FTP_PASS, FTP_UPLOAD_DIR
- FACE_ENCRYPTION_KEY

## 6) Cấu trúc thư mục chính

```text
qlsv/
├─ frontend/      # Giao diện người dùng
├─ backend/       # REST API + Socket.IO + MySQL
├─ ai-service/    # Nhận diện khuôn mặt (FastAPI)
├─ database/      # SQL schema/mẫu dữ liệu
├─ docs/          # Tài liệu bổ sung
└─ start.sh       # Script chạy nhanh 3 dịch vụ (macOS)
```

## 7) Các lệnh hữu ích

```bash
# Build frontend + backend
npm run build

# Chỉ chạy frontend
npm run dev:frontend

# Chỉ chạy backend
npm run dev:backend

# Chỉ chạy AI service
npm run dev:ai
```

Lưu ý: script `npm run dev` ở thư mục root hiện tại được cấu hình cho Windows CMD; trên macOS nên dùng `./start.sh` hoặc chạy thủ công từng service.

## 8) Lỗi thường gặp

1. Backend không kết nối được MySQL:
- Kiểm tra MySQL đã chạy chưa.
- Kiểm tra các biến `DB_*` trong `backend/.env`.
- Đảm bảo đã import `database/qlsv_db.sql`.

2. Frontend gọi API bị lỗi CORS:
- Kiểm tra `FRONTEND_URL` trong `backend/.env` có khớp với URL của frontend không.

3. AI service lỗi camera/face model:
- Đảm bảo đã cấp quyền truy cập camera trên HĐH (OS).
- Thử cài lại dependencies trong virtual env của AI.

4. Port đã bị chiếm dụng:
- Frontend: 5173
- Backend: 4000
- AI: 8080

---

Dự định phát triển hoặc bổ sung thêm:
- Quy trình deploy
- Seed dữ liệu (dữ liệu mẫu)
- Tài khoản mặc định để thử nghiệm (test)
- Luồng gọi API cho từng vai trò (Admin / Giảng viên / Sinh viên)
