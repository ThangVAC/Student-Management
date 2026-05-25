import ftplib
import os
import io
import logging
from cryptography.fernet import Fernet
from .config import FTP_HOST, FTP_PORT, FTP_USER, FTP_PASS, FTP_UPLOAD_DIR, FACE_ENCRYPTION_KEY

logger = logging.getLogger(__name__)

# --- Mã hóa / Giải mã ảnh khuôn mặt (Fernet = AES-128-CBC + HMAC-SHA256) ---

_fernet: Fernet | None = None


def _get_fernet() -> Fernet | None:
    """Singleton Fernet instance. Trả về None nếu không có key."""
    global _fernet
    if _fernet is None and FACE_ENCRYPTION_KEY:
        _fernet = Fernet(FACE_ENCRYPTION_KEY.encode())
    return _fernet


def encrypt_image(data: bytes) -> bytes:
    """Mã hóa bytes ảnh trước khi upload lên FTP."""
    f = _get_fernet()
    if f is None:
        logger.warning("FACE_ENCRYPTION_KEY chưa cấu hình — ảnh lưu KHÔNG mã hóa!")
        return data
    return f.encrypt(data)


def decrypt_image(data: bytes) -> bytes:
    """Giải mã bytes ảnh sau khi download từ FTP."""
    f = _get_fernet()
    if f is None:
        return data
    try:
        return f.decrypt(data)
    except Exception:
        # Tương thích ngược: file cũ chưa mã hóa → trả nguyên bản
        logger.warning("Giải mã thất bại — file có thể chưa được mã hóa (dữ liệu cũ).")
        return data


def get_ftp_connection():
    """Tạo kết nối FTP với TLS/SSL Explicit encryption"""
    ftp = ftplib.FTP_TLS()
    ftp.connect(FTP_HOST, FTP_PORT)
    ftp.login(FTP_USER, FTP_PASS)
    # Chuyển sang kết nối dữ liệu bảo mật (explicit TLS)
    ftp.prot_p()
    return ftp


def ensure_ftp_directory(ftp, directory):
    """Tạo thư mục trên FTP nếu chưa tồn tại (đệ quy)"""
    parts = directory.strip("/").split("/")
    current = ""
    for part in parts:
        current = f"{current}/{part}" if current else part
        try:
            ftp.cwd(f"/{current}")
        except ftplib.error_perm:
            try:
                ftp.mkd(f"/{current}")
            except ftplib.error_perm:
                pass  # Thư mục có thể đã tồn tại


def upload_file_to_ftp(file_bytes: bytes, remote_path: str):
    """Upload file lên FTP server
    
    Args:
        file_bytes: Nội dung file dạng bytes
        remote_path: Đường dẫn tương đối trong FTP_UPLOAD_DIR (ví dụ: SV20220448/SV20220448_1.png)
    
    Returns:
        Đường dẫn đầy đủ trên FTP
    """
    ftp = None
    try:
        ftp = get_ftp_connection()
        
        # Đường dẫn đầy đủ
        full_path = f"{FTP_UPLOAD_DIR}/{remote_path}"
        
        # Tạo thư mục cha nếu chưa tồn tại
        directory = "/".join(full_path.split("/")[:-1])
        ensure_ftp_directory(ftp, directory)
        
        # Mã hóa rồi upload
        encrypted = encrypt_image(file_bytes)
        bio = io.BytesIO(encrypted)
        ftp.storbinary(f"STOR /{full_path}", bio)
        
        return full_path
    finally:
        if ftp:
            try:
                ftp.quit()
            except Exception:
                ftp.close()


def download_file_from_ftp(remote_path: str) -> bytes:
    """Download file từ FTP server
    
    Args:
        remote_path: Đường dẫn đầy đủ trên FTP (ví dụ: face-images/SV20220448/SV20220448_1.png)
    
    Returns:
        Nội dung file dạng bytes
    """
    ftp = None
    try:
        ftp = get_ftp_connection()
        
        bio = io.BytesIO()
        ftp.retrbinary(f"RETR /{remote_path}", bio.write)
        # Giải mã sau khi download
        return decrypt_image(bio.getvalue())
    finally:
        if ftp:
            try:
                ftp.quit()
            except Exception:
                ftp.close()


def delete_file_from_ftp(remote_path: str):
    """Xóa file trên FTP server"""
    ftp = None
    try:
        ftp = get_ftp_connection()
        ftp.delete(f"/{remote_path}")
    finally:
        if ftp:
            try:
                ftp.quit()
            except Exception:
                ftp.close()


def list_files_in_ftp(remote_dir: str) -> list:
    """Liệt kê files trong thư mục FTP
    
    Args:
        remote_dir: Đường dẫn thư mục trên FTP
    
    Returns:
        Danh sách tên files
    """
    ftp = None
    try:
        ftp = get_ftp_connection()
        ftp.cwd(f"/{remote_dir}")
        files = ftp.nlst()
        return [f for f in files if f not in (".", "..")]
    except ftplib.error_perm:
        return []
    finally:
        if ftp:
            try:
                ftp.quit()
            except Exception:
                ftp.close()


def list_directories_in_ftp(remote_dir: str) -> list:
    """Liệt kê thư mục con trong thư mục FTP
    
    Args:
        remote_dir: Đường dẫn thư mục trên FTP
    
    Returns:
        Danh sách tên thư mục con
    """
    ftp = None
    try:
        ftp = get_ftp_connection()
        ftp.cwd(f"/{remote_dir}")
        
        dirs = []
        lines = []
        ftp.retrlines("LIST", lines.append)
        
        for line in lines:
            # Dòng bắt đầu bằng 'd' là thư mục
            if line.startswith("d"):
                name = line.split()[-1]
                if name not in (".", ".."):
                    dirs.append(name)
        
        return dirs
    except ftplib.error_perm:
        return []
    finally:
        if ftp:
            try:
                ftp.quit()
            except Exception:
                ftp.close()
