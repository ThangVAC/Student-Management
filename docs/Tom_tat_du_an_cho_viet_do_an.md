# Tom tat du an QLSV (tai lieu dau vao cho viet do an)

## 1. Du an nay dang lam gi?

He thong QLSV la web-app quan ly sinh vien/lop hoc, trong do co tinh nang diem danh tu dong bang nhan dien khuon mat.

Muc tieu chinh:
- Quan ly nguoi dung theo vai tro (quan tri, giang vien, sinh vien).
- Quan ly lop hoc, danh sach sinh vien, buoi hoc va ban ghi diem danh.
- Dang ky anh khuon mat cho sinh vien.
- Xac thuc/nhan dien khuon mat tu anh hoac camera stream de ghi nhan diem danh.
- Hien thi ket qua theo thoi gian thuc tren giao dien.

## 2. Kien truc tong the

Du an theo mo hinh monorepo gom 3 service:
- Frontend: React + Vite + TypeScript (UI cho nguoi dung).
- Backend: Node.js + Express + TypeScript + MySQL (nghiep vu, API, auth, realtime).
- AI Service: FastAPI + InsightFace + OpenCV (xu ly anh, nhan dien khuon mat).

So do trach nhiem:
1. Frontend gui request quan ly du lieu/diem danh.
2. Backend xu ly nghiep vu va luu CSDL MySQL.
3. AI Service xu ly khuon mat (dang ky, verify, video feed).
4. Backend/Frontend dong bo ket qua qua Socket.IO.

## 3. Cong nghe va thu vien dang su dung

### 3.1 Frontend
- React 19
- Vite
- TypeScript
- Tailwind CSS v4
- Zustand
- React Router
- Axios
- Socket.IO Client
- HeroUI v3 beta, Headless UI, Heroicons
- Chart.js + react-chartjs-2

### 3.2 Backend
- Node.js + Express 5
- TypeScript
- Sequelize + mysql2
- JWT + bcrypt/bcryptjs
- Joi (validation)
- Multer (upload)
- Nodemailer + email-templates + Pug
- Socket.IO
- Winston + Morgan (logging)
- Helmet + CORS + express-rate-limit (bao mat)

### 3.3 AI Service
- FastAPI + Uvicorn
- OpenCV, NumPy
- InsightFace + ONNX Runtime
- scikit-learn (cosine similarity)
- PyMySQL
- python-dotenv
- cryptography

Ghi chu ky thuat quan trong:
- AI service khoi tao FaceAnalysis voi model buffalo_l (InsightFace).
- Provider uu tien khi chay ONNX Runtime: CUDA -> DML -> CPU.
- Nhan dien dua tren embedding + cosine similarity va nguong FACE_RECOGNITION_THRESHOLD.

## 4. Luong nghiep vu diem danh bang khuon mat

1. Dang ky khuon mat:
- Nguoi dung upload nhieu anh.
- AI Service detect khuon mat trong tung anh.
- Anh hop le duoc upload len FTP, metadata luu MySQL.
- He thong cap nhat lai face database (embedding trung binh moi nguoi).

2. Xac thuc/nhan dien:
- Anh/frame camera duoc dua vao AI Service.
- Face detector tim bbox va trich xuat embedding.
- So khop embedding voi CSDL bang cosine similarity.
- Neu vuot nguong, tra ve user va do tin cay.

3. Ghi nhan diem danh:
- Sau khi nhan dien thanh cong, he thong ghi attendance record theo quy tac khoang cach thoi gian.
- Ket qua duoc day ve giao dien theo realtime.

## 5. Du lieu va thanh phan luu tru

- MySQL: users, classes, enrollments, attendance sessions/records, metadata anh mat.
- FTP storage: luu file anh khuon mat.
- AI in-memory database: cache embedding da tinh de so khop nhanh.

## 6. Danh sach tai lieu can thiet de AI phan tich viet do an

Tai lieu nen cung cap cho AI theo thu tu sau:
1. Tong quan va cach chay:
- README.md

2. Nen tang ly thuyet AI/CNN:
- docs/CNN.md

3. Danh muc cong nghe/thu vien:
- docs/thu-vien-su-dung.md
- frontend/package.json
- backend/package.json
- ai-service/requirements.txt

4. Dinh huong mo rong de viet chuong de xuat:
- docs/Huong_Phat_Trien.md

5. Ma nguon cot loi de AI trich luong thuc te:
- ai-service/app/face_recognition.py
- ai-service/main.py
- backend/src/server.ts
- backend/src/routes/
- backend/src/controllers/
- backend/src/models/
- frontend/src/pages/
- frontend/src/services/

6. CSDL va mo hinh du lieu:
- database/qlsv_db.sql
- backend/src/models/*.ts
- backend/src/models/associations.ts

## 7. Goi y de bai va bo cuc viet do an (co the dua cho AI sinh ban nhap)

1. Chuong 1 - Mo dau
- Bai toan diem danh thu cong, han che, muc tieu de tai.

2. Chuong 2 - Co so ly thuyet
- CNN, Face Detection, Face Embedding, Cosine Similarity, nguong nhan dien.

3. Chuong 3 - Phan tich va thiet ke he thong
- Kien truc 3 service, mo hinh CSDL, API, luong du lieu.

4. Chuong 4 - Cai dat he thong
- Frontend, Backend, AI Service; dang ky khuon mat, verify, video feed, realtime.

5. Chuong 5 - Danh gia va thu nghiem
- Test tinh dung, toc do, ti le nhan dien, cac tinh huong sai/ngoai le.

6. Chuong 6 - Ket luan va huong phat trien
- Tong ket ket qua dat duoc, han che va huong nang cap.

## 8. Mau yeu cau ngan de dua cho AI viet do an

"Hay viet de cuong do an cho he thong QLSV diem danh bang khuon mat dua tren cac file: README.md, docs/CNN.md, docs/thu-vien-su-dung.md, docs/Huong_Phat_Trien.md, ai-service/main.py, ai-service/app/face_recognition.py, database/qlsv_db.sql. Trinh bay theo cau truc 6 chuong: Mo dau, Co so ly thuyet, Phan tich thiet ke, Cai dat, Danh gia, Ket luan-huong phat trien. Moi chuong can nêu muc tieu, noi dung chinh, va ket qua dau ra."