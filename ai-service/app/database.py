import pymysql
from .config import DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
from datetime import datetime


def get_connection():
    """Tạo kết nối MySQL"""
    return pymysql.connect(
        host=DB_HOST,
        port=DB_PORT,
        user=DB_USER,
        password=DB_PASSWORD,
        database=DB_NAME,
        charset='utf8mb4',
        cursorclass=pymysql.cursors.DictCursor
    )


def setup_database():
    """Kiểm tra kết nối MySQL database (bảng đã có sẵn từ backend)"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        # Kiểm tra bảng face_images tồn tại
        cursor.execute("SHOW TABLES LIKE 'face_images'")
        if not cursor.fetchone():
            print("⚠️ Bảng face_images chưa tồn tại trong MySQL. Hãy chạy migration từ backend trước.")
        else:
            print("✅ Kết nối MySQL thành công, bảng face_images đã sẵn sàng.")
        
        # Kiểm tra bảng students tồn tại
        cursor.execute("SHOW TABLES LIKE 'students'")
        if not cursor.fetchone():
            print("⚠️ Bảng students chưa tồn tại trong MySQL.")
        else:
            print("✅ Bảng students đã sẵn sàng.")
    finally:
        conn.close()


def check_user_exists(user_id):
    """Kiểm tra user_id (student_id hoặc username) đã tồn tại chưa trong bảng students"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        # Kiểm tra bằng student_code (username)
        cursor.execute(
            "SELECT s.id FROM students s WHERE s.student_code = %s",
            (user_id,)
        )
        result = cursor.fetchone()
        return result is not None
    finally:
        conn.close()


def get_student_by_code(student_code):
    """Lấy thông tin sinh viên theo student_code hoặc username"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        # Tìm theo student_code trước
        cursor.execute("""
            SELECT s.id, s.student_code, u.full_name, u.username
            FROM students s
            JOIN users u ON s.user_id = u.id
            WHERE s.student_code = %s
        """, (student_code,))
        result = cursor.fetchone()
        if result:
            return result
        # Fallback: tìm theo username (trường hợp frontend gửi username thay vì student_code)
        cursor.execute("""
            SELECT s.id, s.student_code, u.full_name, u.username
            FROM students s
            JOIN users u ON s.user_id = u.id
            WHERE u.username = %s
        """, (student_code,))
        return cursor.fetchone()
    finally:
        conn.close()


def get_student_id_by_code(student_code):
    """Lấy student ID từ student_code"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id FROM students WHERE student_code = %s",
            (student_code,)
        )
        result = cursor.fetchone()
        return result['id'] if result else None
    finally:
        conn.close()


def add_face_image(student_id, image_path):
    """Lưu đường dẫn ảnh khuôn mặt vào MySQL"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO face_images (student_id, image_path, is_verified, uploaded_at) VALUES (%s, %s, %s, %s)",
            (student_id, image_path, 1, datetime.now())
        )
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()


def get_all_users():
    """Lấy danh sách tất cả sinh viên có ảnh khuôn mặt"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT DISTINCT s.id, s.student_code, u.full_name, u.username
            FROM students s
            JOIN users u ON s.user_id = u.id
            JOIN face_images fi ON fi.student_id = s.id
        """)
        users = cursor.fetchall()
        return [{"id": str(u['id']), "student_code": u['student_code'], "name": u['full_name'], "username": u['username']} for u in users]
    finally:
        conn.close()


def get_user_face_images(student_code):
    """Lấy danh sách ảnh khuôn mặt của sinh viên theo student_code"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT fi.image_path
            FROM face_images fi
            JOIN students s ON fi.student_id = s.id
            WHERE s.student_code = %s
        """, (student_code,))
        return [row['image_path'] for row in cursor.fetchall()]
    finally:
        conn.close()


def get_user_face_data():
    """Lấy thông tin sinh viên và đường dẫn ảnh khuôn mặt (FTP paths)"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT u.username AS user_id, u.full_name AS name, fi.image_path
            FROM students s
            JOIN users u ON s.user_id = u.id
            JOIN face_images fi ON fi.student_id = s.id
        """)
        results = cursor.fetchall()
        return [(r['user_id'], r['name'], r['image_path']) for r in results]
    finally:
        conn.close()


def get_face_image_count(student_id):
    """Đếm số ảnh khuôn mặt của sinh viên"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT COUNT(*) as cnt FROM face_images WHERE student_id = %s",
            (student_id,)
        )
        result = cursor.fetchone()
        return result['cnt'] if result else 0
    finally:
        conn.close()


def delete_face_image_by_path(image_path):
    """Xóa record face_image theo đường dẫn FTP (dọn dẹp record trỏ đến file không còn tồn tại)"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM face_images WHERE image_path = %s",
            (image_path,)
        )
        conn.commit()
        return cursor.rowcount
    finally:
        conn.close()


def delete_face_images_by_student(student_id):
    """Xóa tất cả ảnh khuôn mặt của sinh viên"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM face_images WHERE student_id = %s",
            (student_id,)
        )
        conn.commit()
    finally:
        conn.close()


def has_face_by_username(username: str) -> bool:
    """Kiểm tra user (theo username) có ảnh khuôn mặt nào trong DB không"""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT COUNT(*) as cnt
            FROM face_images fi
            JOIN students s ON fi.student_id = s.id
            JOIN users u ON s.user_id = u.id
            WHERE u.username = %s
        """, (username,))
        result = cursor.fetchone()
        return (result['cnt'] if result else 0) > 0
    finally:
        conn.close()