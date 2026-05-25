import os
from datetime import datetime, timedelta
from .config import ATTENDANCE_INTERVAL_MINUTES

# Từ điển lưu thời gian điểm danh gần nhất của mỗi người (in-memory)
last_attendance_time = {}


def log_attendance(name, user_id, event_type):
    """Ghi nhận điểm danh (log ra console, dữ liệu thực tế lưu trong MySQL qua backend)"""
    current_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[ATTENDANCE] {current_time} | {name} ({user_id}) | Event: {event_type}")


def can_record_attendance(user_id):
    """Kiểm tra thời gian giữa 2 lần điểm danh"""
    current_time = datetime.now()
    
    if user_id in last_attendance_time:
        last_time = last_attendance_time[user_id]
        time_diff = current_time - last_time
        
        # Nếu chưa đủ thời gian, không ghi nhận
        if time_diff < timedelta(minutes=ATTENDANCE_INTERVAL_MINUTES):
            return False
    
    # Cập nhật thời gian điểm danh gần nhất
    last_attendance_time[user_id] = current_time
    return True