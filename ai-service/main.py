# pyrefly: ignore [missing-import]
import cv2
# pyrefly: ignore [missing-import]
from fastapi import FastAPI, UploadFile, File, Form
# pyrefly: ignore [missing-import]
from fastapi.responses import StreamingResponse, JSONResponse
# pyrefly: ignore [missing-import]
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from contextlib import asynccontextmanager
from datetime import datetime
# pyrefly: ignore [missing-import]
import os
# pyrefly: ignore [missing-import]
import numpy as np
# pyrefly: ignore [missing-import]
from dotenv import load_dotenv
# Load biến môi trường từ backend/.env (dùng chung config)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ENV_PATH = os.path.join(BASE_DIR, '..', 'backend', '.env')
load_dotenv(ENV_PATH)

from app.config import FTP_UPLOAD_DIR
from app.database import (
    setup_database, check_user_exists, add_face_image,
    get_all_users, get_user_face_images, get_user_face_data,
    get_student_by_code, get_student_id_by_code, get_face_image_count,
    has_face_by_username
)
from app.face_recognition import face_analyzer, face_database, load_face_database, process_frame
from app.camera import CameraManager
from app.ftp_client import upload_file_to_ftp

# Tạo context manager để tải face database khi khởi động ứng dụng
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Tải face database khi khởi động ứng dụng và giải phóng tài nguyên khi đóng"""
    global face_database
    setup_database()
    user_face_data = get_user_face_data()
    face_database = load_face_database(user_face_data)
    print(f"Đã tải {len(face_database)} người dùng vào CSDL")
    
    yield  # Ứng dụng hoạt động

    # Giải phóng tài nguyên camera khi ứng dụng đóng
    camera_manager = CameraManager.get_instance()
    camera_manager.release_camera()
    print("Ứng dụng đang tắt: Đã giải phóng tài nguyên camera")

# Thêm CORS middleware: giúp kiểm soát quyền truy cập tài nguyên giữa các trang web có nguồn gốc khác nhau
app = FastAPI(title="Face Recognition Attendance System", lifespan=lifespan, description="API cho hệ thống điểm danh sử dụng nhận diện khuôn mặt. Cung cấp các chức năng đăng ký khuôn mặt, xem danh sách người dùng, và tra cứu dữ liệu điểm danh.")

# Thêm CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Cho phép tất cả các nguồn (domain) truy cập API
        # allow_origins=["https://my-frontend.com", "https://admin.my-frontend.com"] # Chỉ cho phép các domain này truy cập API
    allow_credentials=True, # Cho phép gửi cookies, headers xác thực (hữu ích nếu API yêu cầu đăng nhập).
    allow_methods=["*"], # Cho phép tất cả phương thức HTTP (GET, POST, PUT, DELETE...)
    allow_headers=["*"], # Cho phép tất cả các headers được gửi trong request
)
# API endpoints
@app.post("/register_face", 
    summary="Đăng ký khuôn mặt người dùng mới",
    description="API này nhận ID, tên người dùng và các ảnh khuôn mặt để đăng ký người dùng mới vào hệ thống. Các ảnh sẽ được xử lý để trích xuất đặc trưng khuôn mặt.",
    response_description="Thông tin người dùng đã được đăng ký và số lượng ảnh hợp lệ"
)

async def register_face(
    user_id: str = Form(..., description="Mã sinh viên (username), ví dụ: SV20220448"),  
    name: str = Form(..., description="Họ tên của sinh viên"),
    face_images: List[UploadFile] = File(..., description="Danh sách các ảnh khuôn mặt của sinh viên")
):
    """Đăng ký khuôn mặt cho sinh viên - ảnh lưu trên FTP, metadata lưu MySQL"""
    if not face_images:
        return JSONResponse(status_code=400, content={"error": "Không có ảnh nào được chọn"})
    
    try:
        # Kiểm tra sinh viên tồn tại trong MySQL
        student = get_student_by_code(user_id)
        if not student:
            return JSONResponse(
                status_code=404, 
                content={"error": f"Không tìm thấy sinh viên với mã '{user_id}' trong hệ thống."}
            )
        
        student_id = student['id']
        username = student['username']  # Dùng username từ DB cho tên folder và file ảnh FTP
        
        # Đếm số ảnh hiện có để tiếp tục đánh số
        existing_count = get_face_image_count(student_id)
        
        saved_images = []
        sequence_number = existing_count + 1
        
        # Xử lý từng ảnh
        for idx, face_image in enumerate(face_images):
            print(f"Đang xử lý ảnh {idx + 1}/{len(face_images)}: {face_image.filename}")
            contents = await face_image.read()
            nparr = np.frombuffer(contents, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if img is None:
                print(f"  ❌ Không thể decode ảnh {face_image.filename}")
                continue
            
            print(f"  ✓ Đã decode ảnh, kích thước: {img.shape}")
            
            # Phát hiện khuôn mặt
            faces = face_analyzer.get(img)
            
            if not faces:
                print(f"  ❌ Không phát hiện được khuôn mặt trong ảnh")
                continue
            
            if len(faces) > 1:
                print(f"  ❌ Phát hiện {len(faces)} khuôn mặt, bỏ qua (chỉ chấp nhận 1 khuôn mặt)")
                continue
            
            print(f"  ✓ Phát hiện 1 khuôn mặt")
            
            # Tạo tên file theo cấu trúc: USERNAME_N.png
            # Ví dụ: SV20220448_1.png, SV20220448_2.png, ...
            image_filename = f"{username}_{sequence_number}.png"
            
            # Đường dẫn FTP: face-images/SV20220448/SV20220448_1.png
            ftp_relative_path = f"{username}/{image_filename}"
            
            # Encode ảnh sang PNG
            success, encoded_img = cv2.imencode('.png', img)
            if not success:
                print(f"  ❌ Không thể encode ảnh")
                continue
            
            try:
                # Upload lên FTP server
                ftp_full_path = upload_file_to_ftp(encoded_img.tobytes(), ftp_relative_path)
                print(f"  ✓ Đã upload ảnh lên FTP: {ftp_full_path}")
            except Exception as e:
                print(f"  ❌ Không thể upload ảnh lên FTP: {str(e)}")
                continue
            
            # Lưu đường dẫn FTP vào MySQL
            add_face_image(student_id, ftp_full_path)
            saved_images.append(ftp_full_path)
            sequence_number += 1
            print(f"  ✓ Đã thêm vào MySQL database")
        
        # Nếu không có ảnh nào hợp lệ, trả về lỗi
        if not saved_images:
            print(f"❌ Không có ảnh hợp lệ nào được lưu. Đã xử lý {len(face_images)} ảnh.")
            return JSONResponse(status_code=400, content={"error": "Không có ảnh hợp lệ"})
        
        print(f"✅ Đăng ký thành công! Đã lưu {len(saved_images)} ảnh hợp lệ lên FTP.")
        
        # Cập nhật face database
        global face_database
        user_face_data = get_user_face_data()
        face_database = load_face_database(user_face_data)
        
        return {
            "message": "Đăng ký thành công", 
            "user_id": user_id,
            "name": name,
            "image_count": len(saved_images),
            "images": saved_images
        }
        
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Đăng ký thất bại: {str(e)}"})

@app.get("/users",
    summary="Lấy danh sách người dùng đã đăng ký khuôn mặt",
    description="Trả về danh sách tất cả sinh viên đã đăng ký khuôn mặt trong hệ thống.",
    response_description="Danh sách các sinh viên với mã sinh viên và tên"
)
async def get_users():
    """Lấy danh sách tất cả sinh viên đã đăng ký khuôn mặt"""
    users = get_all_users()
    return {"users": users}

@app.get("/user/{user_id}/faces",
    summary="Lấy ảnh khuôn mặt của sinh viên",
    description="Trả về danh sách đường dẫn FTP đến các ảnh khuôn mặt của sinh viên theo mã sinh viên.",
    response_description="Danh sách đường dẫn đến các ảnh khuôn mặt trên FTP"
)
async def get_user_faces(user_id: str):
    """Lấy danh sách ảnh khuôn mặt của sinh viên theo mã sinh viên"""
    face_images = get_user_face_images(user_id)
    return {"user_id": user_id, "face_images": face_images}


@app.get("/has_face/{user_id}",
    summary="Kiểm tra user đã đăng ký khuôn mặt chưa",
    description="Trả về true nếu user (theo username) đã có ít nhất 1 ảnh khuôn mặt trong DB.",
    response_description="{ has_face: boolean }"
)
async def check_has_face(user_id: str):
    """Kiểm tra user đã đăng ký khuôn mặt chưa"""
    result = has_face_by_username(user_id)
    return {"user_id": user_id, "has_face": result}

@app.post("/verify_face",
    summary="Xác thực khuôn mặt người dùng",
    description="API này nhận ảnh khuôn mặt và xác thực xem có khớp với người dùng nào trong hệ thống không. Trả về thông tin người dùng nếu nhận diện thành công.",
    response_description="Thông tin người dùng được nhận diện hoặc lỗi nếu không tìm thấy"
)
async def verify_face(
    face_image: UploadFile = File(..., description="Ảnh khuôn mặt cần xác thực"),
    user_id: str = Form(None, description="ID người dùng cần xác thực (tùy chọn)")
):
    """Xác thực khuôn mặt người dùng"""
    try:
        # Đọc ảnh
        contents = await face_image.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            return JSONResponse(status_code=400, content={"error": "Không thể đọc ảnh"})
        
        # Phát hiện khuôn mặt trong ảnh
        faces = face_analyzer.get(img)
        
        if not faces:
            return JSONResponse(status_code=400, content={
                "verified": False,
                "error": "Không phát hiện được khuôn mặt trong ảnh"
            })
        
        if len(faces) > 1:
            return JSONResponse(status_code=400, content={
                "verified": False,
                "error": "Phát hiện nhiều hơn một khuôn mặt trong ảnh"
            })
        
        # Lấy embedding của khuôn mặt
        face_embedding = faces[0].normed_embedding
        
        # So sánh với database
        from app.face_recognition import recognize_face
        match_info, similarity = recognize_face(face_embedding, face_database)
        
        if match_info:
            # Nếu có user_id được cung cấp, kiểm tra xem có khớp không
            if user_id and match_info["user_id"] != user_id:
                return JSONResponse(status_code=401, content={
                    "verified": False,
                    "error": "Khuôn mặt không khớp với người dùng",
                    "detected_user": match_info["name"],
                    "confidence": float(similarity)
                })
            
            return {
                "verified": True,
                "user_id": match_info["user_id"],
                "name": match_info["name"],
                "confidence": float(similarity)
            }
        else:
            return JSONResponse(status_code=401, content={
                "verified": False,
                "error": "Không nhận diện được khuôn mặt",
                "confidence": float(similarity)
            })
        
    except Exception as e:
        return JSONResponse(status_code=500, content={
            "verified": False,
            "error": f"Lỗi xác thực: {str(e)}"
        })

# Generator để stream video
def generate_frames():
    """Generator để stream video"""
    camera_manager = CameraManager.get_instance()
    cap = camera_manager.get_camera()
    
    try:
        while True:
            success, frame = cap.read()
            if not success:
                break
            
            # Xử lý frame cho nhận diện
            processed_frame, _ = process_frame(frame, face_database)
            
            # Chuyển đổi frame thành JPEG
            _, buffer = cv2.imencode('.jpg', processed_frame)
            frame_bytes = buffer.tobytes()
            
            # Yield frame cho streaming
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
    
    except Exception as e:
        print(f"Lỗi stream: {e}")

# Stream video với nhận diện khuôn mặt
@app.get("/video_feed",
    summary="Stream video có tích hợp nhận diện khuôn mặt",
    description="Cung cấp luồng video từ camera có tích hợp nhận diện khuôn mặt và điểm danh tự động. Stream có thể được hiển thị trên giao diện web.",
    response_description="Luồng video JPEG được phân đoạn",
    responses={
        200: {
            "content": {"multipart/x-mixed-replace": {}},
            "description": "Luồng video từ camera"
        }
    }
)
async def video_feed():
    """Stream video với nhận diện khuôn mặt"""
    return StreamingResponse(
        generate_frames(),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@app.get("/",
    summary="API gốc",
    description="Endpoint kiểm tra để xác nhận API đang hoạt động.",
    response_description="Thông báo xác nhận hệ thống đang hoạt động"
)
async def root():
    return {"message": "Face Recognition Attendance System"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)

