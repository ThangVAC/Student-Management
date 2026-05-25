import { useState, useRef } from "react";
import {
  UserPlusIcon,
  ArrowUpTrayIcon,
  XMarkIcon,
  DocumentArrowDownIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { studentAPI } from "../services/api";

interface CreateStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type TabType = "manual" | "excel";

interface ImportResult {
  success: { row: number; username: string; email: string; fullName: string }[];
  errors: { row: number; message: string }[];
  message: string;
}

export default function CreateStudentModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateStudentModalProps) {
  const [tab, setTab] = useState<TabType>("manual");
  const [loading, setLoading] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    fullName: "",
    phone: "",
    studentCode: "",
    major: "",
    enrollmentYear: String(new Date().getFullYear()),
    gender: "",
  });

  const resetManual = () =>
    setForm({
      username: "",
      email: "",
      password: "",
      fullName: "",
      phone: "",
      studentCode: "",
      major: "",
      enrollmentYear: String(new Date().getFullYear()),
      gender: "",
    });

  const handleClose = () => {
    resetManual();
    setSelectedFile(null);
    setImportResult(null);
    onClose();
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username || !form.email || !form.password || !form.fullName) {
      toast.error("Vui lòng điền đầy đủ các trường bắt buộc");
      return;
    }
    try {
      setLoading(true);
      await studentAPI.create({
        ...form,
        enrollmentYear: form.enrollmentYear ? parseInt(form.enrollmentYear) : undefined,
        gender: form.gender || undefined,
        phone: form.phone || undefined,
        studentCode: form.studentCode || undefined,
        major: form.major || undefined,
      });
      toast.success("Thêm sinh viên thành công!");
      resetManual();
      onSuccess();
      handleClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi thêm sinh viên");
    } finally {
      setLoading(false);
    }
  };

  const ALLOWED_EXTS = ["xlsx", "xls", "csv"];

  const validateAndSetFile = (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_EXTS.includes(ext || "")) {
      toast.error("Chỉ chấp nhận file .xlsx, .xls hoặc .csv");
      return;
    }
    setSelectedFile(file);
    setImportResult(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    validateAndSetFile(file);
    // Reset input để có thể chọn lại cùng file
    e.target.value = "";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    validateAndSetFile(file);
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error("Vui lòng chọn file Excel");
      return;
    }
    try {
      setLoading(true);
      setImportResult(null);
      const response = await studentAPI.importExcel(selectedFile);
      const result: ImportResult = response.data;
      setImportResult(result);
      if (result.success.length > 0) {
        toast.success(`Import thành công ${result.success.length} sinh viên`);
        onSuccess();
      }
      if (result.errors.length > 0) {
        toast.error(`${result.errors.length} hàng bị lỗi`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi import file");
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    // Tạo template CSV đơn giản để download
    const headers = [
      "username", "email", "password", "fullName",
      "phone", "studentCode", "major", "enrollmentYear", "gender",
    ];
    const example = [
      "sv001", "sv001@example.com", "Password123", "Nguyễn Văn A",
      "0901234567", "SV2024001", "Công nghệ thông tin", "2024", "male",
    ];
    const csv = [headers.join(","), example.join(",")].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template_import_sinhvien.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Đã tải template. Lưu lại dưới dạng .xlsx khi dùng Excel.");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-indigo-900">Thêm Sinh Viên</h2>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <XMarkIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 px-6">
          <button
            type="button"
            onClick={() => setTab("manual")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === "manual"
                ? "border-purple-500 text-purple-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <UserPlusIcon className="w-4 h-4" />
            Thêm thủ công
          </button>
          <button
            type="button"
            onClick={() => { setTab("excel"); setImportResult(null); }}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === "excel"
                ? "border-purple-500 text-purple-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <ArrowUpTrayIcon className="w-4 h-4" />
            Import Excel
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Manual Tab */}
          {tab === "manual" && (
            <form id="manual-form" onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tên đăng nhập <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="glass-input w-full"
                    placeholder="vd: nguyenvana"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    className="glass-input w-full"
                    placeholder="vd: sv@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="glass-input w-full"
                    placeholder="Nhập họ và tên đầy đủ"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    className="glass-input w-full"
                    placeholder="Tối thiểu 6 ký tự"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    className="glass-input w-full"
                    placeholder="vd: 0901234567"
                    maxLength={10}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mã sinh viên
                  </label>
                  <input
                    className="glass-input w-full"
                    placeholder="Tự động tạo nếu để trống"
                    value={form.studentCode}
                    onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ngành học
                  </label>
                  <input
                    className="glass-input w-full"
                    placeholder="vd: Công nghệ thông tin"
                    value={form.major}
                    onChange={(e) => setForm({ ...form, major: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Năm nhập học
                  </label>
                  <input
                    type="number"
                    className="glass-input w-full"
                    min={2000}
                    max={2100}
                    value={form.enrollmentYear}
                    onChange={(e) => setForm({ ...form, enrollmentYear: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Giới tính
                </label>
                <select
                  className="glass-input w-full"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="">-- Không chọn --</option>
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
              </div>
            </form>
          )}

          {/* Excel Tab */}
          {tab === "excel" && (
            <div className="space-y-4">
              {/* Download guide */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
                <DocumentArrowDownIcon className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-blue-900">
                    Tải file template mẫu
                  </p>
                  <p className="text-xs text-blue-700 mt-0.5">
                    Tải template CSV và import trực tiếp, hoặc mở bằng Excel → lưu dạng .xlsx rồi import
                  </p>
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={downloadTemplate}
                      className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-1.5 rounded-lg font-medium transition-colors"
                    >
                      Tải template (.csv)
                    </button>
                    <a
                      href="/docs/student-excel-import-guide.md"
                      target="_blank"
                      className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg font-medium transition-colors"
                      onClick={(e) => {
                        e.preventDefault();
                        toast("Xem hướng dẫn trong file docs/student-excel-import-guide.md");
                      }}
                    >
                      Xem hướng dẫn
                    </a>
                  </div>
                </div>
              </div>

              {/* File input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Chọn file Excel
                </label>
                <div
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                    isDragging
                      ? "border-purple-500 bg-purple-50 scale-[1.01]"
                      : "border-purple-200 hover:border-purple-400 hover:bg-purple-50/30"
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDragEnter={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <ArrowUpTrayIcon className="w-10 h-10 text-purple-400 mx-auto mb-2" />
                  {selectedFile ? (
                    <div>
                      <p className="font-medium text-indigo-900">{selectedFile.name}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {(selectedFile.size / 1024).toFixed(1)} KB — Click để đổi file
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-gray-600 font-medium">
                        Click hoặc kéo thả file vào đây
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Hỗ trợ .xlsx, .xls, .csv (tối đa 5MB)
                      </p>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>
              </div>

              {/* Import Results */}
              {importResult && (
                <div className="space-y-3">
                  <div className="p-3 bg-gray-50 rounded-lg text-sm font-medium text-gray-700">
                    {importResult.message}
                  </div>
                  {importResult.success.length > 0 && (
                    <div className="border border-green-200 rounded-lg overflow-hidden">
                      <div className="bg-green-50 px-4 py-2 flex items-center gap-2">
                        <CheckCircleIcon className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-medium text-green-800">
                          {importResult.success.length} sinh viên import thành công
                        </span>
                      </div>
                      <div className="divide-y divide-gray-100 max-h-40 overflow-y-auto">
                        {importResult.success.map((s) => (
                          <div key={s.row} className="px-4 py-2 text-sm text-gray-700 flex gap-2">
                            <span className="text-gray-400">Hàng {s.row}:</span>
                            <span className="font-medium">{s.fullName}</span>
                            <span className="text-gray-500">({s.email})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {importResult.errors.length > 0 && (
                    <div className="border border-red-200 rounded-lg overflow-hidden">
                      <div className="bg-red-50 px-4 py-2 flex items-center gap-2">
                        <ExclamationCircleIcon className="w-4 h-4 text-red-600" />
                        <span className="text-sm font-medium text-red-800">
                          {importResult.errors.length} hàng bị lỗi
                        </span>
                      </div>
                      <div className="divide-y divide-gray-100 max-h-40 overflow-y-auto">
                        {importResult.errors.map((err, i) => (
                          <div key={i} className="px-4 py-2 text-sm text-red-700">
                            {err.message}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            {importResult ? "Đóng" : "Hủy"}
          </button>

          {tab === "manual" && (
            <button
              type="submit"
              form="manual-form"
              disabled={loading}
              className="glass-button-primary px-6 py-2 text-sm disabled:opacity-60"
            >
              {loading ? "Đang thêm..." : "Thêm sinh viên"}
            </button>
          )}

          {tab === "excel" && (
            <button
              type="button"
              onClick={handleImport}
              disabled={!selectedFile || loading}
              className="glass-button-primary px-6 py-2 text-sm disabled:opacity-60"
            >
              {loading ? "Đang import..." : "Import"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
