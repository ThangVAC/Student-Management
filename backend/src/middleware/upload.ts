import multer from "multer";
import path from "path";
import crypto from "crypto";
import fs from "fs";

// Tạo thư mục upload nếu chưa tồn tại
const ensureUploadDirectories = () => {
  const dirs = ["uploads/faces", "uploads/attendance", "uploads/misc"];
  dirs.forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

ensureUploadDirectories();

// Storage configuration với bảo mật cao
const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    if (file.fieldname === "faces") {
      cb(null, "uploads/faces");
    } else if (file.fieldname === "photo") {
      cb(null, "uploads/attendance");
    } else {
      cb(null, "uploads/misc");
    }
  },
  filename: (_req, file, cb) => {
    // Tạo tên file ngẫu nhiên an toàn với crypto
    const randomName = crypto.randomBytes(16).toString("hex");
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${randomName}${ext}`;
    cb(null, uniqueName);
  },
});

// File filter với kiểm tra MIME type và extension nghiêm ngặt
const fileFilter = (
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  // Chỉ chấp nhận MIME type hợp lệ
  const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png"];

  // Chỉ chấp nhận extension hợp lệ
  const allowedExtensions = [".jpg", ".jpeg", ".png"];
  const ext = path.extname(file.originalname).toLowerCase();

  if (
    allowedMimeTypes.includes(file.mimetype) &&
    allowedExtensions.includes(ext)
  ) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Chỉ chấp nhận file ảnh định dạng JPEG hoặc PNG. File không an toàn đã bị từ chối.",
      ),
    );
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 10, // Tối đa 10 files
    fieldSize: 10 * 1024 * 1024, // 10MB per field
  },
});
