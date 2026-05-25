import os

# Thiết lập tham số
FACE_RECOGNITION_THRESHOLD = float(os.environ.get("FACE_RECOGNITION_THRESHOLD", "0.5"))
ATTENDANCE_INTERVAL_MINUTES = int(os.environ.get("ATTENDANCE_INTERVAL_MINUTES", "5"))

# Cấu hình MySQL Database (dùng chung với backend)
DB_HOST = os.environ.get("DB_HOST", "localhost")
DB_PORT = int(os.environ.get("DB_PORT", "3306"))
DB_NAME = os.environ.get("DB_NAME", "qlsv_db")
DB_USER = os.environ.get("DB_USER", "root")
DB_PASSWORD = os.environ.get("DB_PASSWORD", "")

# Cấu hình FTP Server (TLS/SSL Explicit)
FTP_HOST = os.environ.get("FTP_HOST", "")
FTP_PORT = int(os.environ.get("FTP_PORT", "21"))
FTP_USER = os.environ.get("FTP_USER", "")
FTP_PASS = os.environ.get("FTP_PASS", "")
FTP_UPLOAD_DIR = os.environ.get("FTP_UPLOAD_DIR", "face-images")

# Mã hóa ảnh khuôn mặt (Fernet/AES-128). Để trống = không mã hóa
FACE_ENCRYPTION_KEY = os.environ.get("FACE_ENCRYPTION_KEY", "")

# AI Service
AI_SERVICE_PORT = int(os.environ.get("AI_SERVICE_PORT", "8000"))