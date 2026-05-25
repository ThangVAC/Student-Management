import { useState, useEffect } from "react";
import {
  Card,
  Button,
  Form,
  Label,
  TextField,
  Select,
  ListBox,
  InputGroup,
} from "@heroui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { userAPI } from "../services/api";

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const roles = [
  { value: "student", label: "Sinh viên" },
  { value: "teacher", label: "Giảng viên" },
];

export default function CreateUserModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateUserModalProps) {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState("student");
  const [studentCode, setStudentCode] = useState("");

  // Auto-generate student code when role changes to student
  useEffect(() => {
    if (selectedRole === "student") {
      const year = new Date().getFullYear();
      const randomDigits = Math.floor(100000 + Math.random() * 900000);
      setStudentCode(`${year}${randomDigits}`);
    }
  }, [selectedRole]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data: Record<string, string> = {};

    formData.forEach((value, key) => {
      data[key] = value.toString();
    });

    try {
      await userAPI.create(data);
      toast.success("Tạo người dùng thành công");
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi tạo người dùng");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto glass-card rounded-lg shadow-xl">
        <Card>
          <Card.Header>
            <div className="flex justify-between items-center w-full">
              <div>
                <Card.Title>Tạo Người Dùng Mới</Card.Title>
                <Card.Description>
                  Thêm giảng viên hoặc sinh viên vào hệ thống
                </Card.Description>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-purple-50/40 rounded-full"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
          </Card.Header>

          <Form onSubmit={handleSubmit}>
            <Card.Content>
              <div className="flex flex-col gap-4">
                {/* Vai trò */}
                <div className="flex flex-col gap-2">
                  <Select
                    defaultSelectedKey="student"
                    name="role"
                    isRequired
                    onSelectionChange={(key) => setSelectedRole(key as string)}
                  >
                    <Label>Vai trò *</Label>
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {roles.map((role) => (
                          <ListBox.Item
                            key={role.value}
                            id={role.value}
                            textValue={role.label}
                          >
                            {role.label}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>
                </div>

                {/* Thông tin tài khoản */}
                <div className="grid grid-cols-2 gap-4">
                  <TextField name="username" isRequired>
                    <Label>Tên đăng nhập *</Label>
                    <InputGroup>
                      <InputGroup.Prefix>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                          className="w-4 h-4"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                          />
                        </svg>
                      </InputGroup.Prefix>
                      <InputGroup.Input type="text" placeholder="username" />
                    </InputGroup>
                  </TextField>

                  <TextField name="email" isRequired>
                    <Label>Email *</Label>
                    <InputGroup>
                      <InputGroup.Prefix>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                          className="w-4 h-4"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                          />
                        </svg>
                      </InputGroup.Prefix>
                      <InputGroup.Input
                        type="email"
                        placeholder="user@example.com"
                      />
                    </InputGroup>
                  </TextField>
                </div>

                {/* Mật khẩu */}
                <TextField name="password" isRequired>
                  <Label>Mật khẩu *</Label>
                  <InputGroup>
                    <InputGroup.Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Tối thiểu 6 ký tự"
                    />
                    <InputGroup.Suffix className="pr-0">
                      <Button
                        isIconOnly
                        aria-label={
                          showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                        }
                        size="sm"
                        variant="ghost"
                        onPress={() => setShowPassword(!showPassword)}
                        type="button"
                      >
                        {showPassword ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className="w-4 h-4"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                            />
                          </svg>
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className="w-4 h-4"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                        )}
                      </Button>
                    </InputGroup.Suffix>
                  </InputGroup>
                </TextField>

                {/* Thông tin cá nhân */}
                <TextField name="fullName" isRequired>
                  <Label>Họ và tên *</Label>
                  <InputGroup>
                    <InputGroup.Input type="text" placeholder="Nguyễn Văn A" />
                  </InputGroup>
                </TextField>

                <div className="grid grid-cols-2 gap-4">
                  <TextField name="phone">
                    <Label>Số điện thoại</Label>
                    <InputGroup>
                      <InputGroup.Prefix>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                          className="w-4 h-4"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                          />
                        </svg>
                      </InputGroup.Prefix>
                      <InputGroup.Input type="tel" placeholder="0123456789" />
                    </InputGroup>
                  </TextField>

                  <TextField name="dateOfBirth">
                    <Label>Ngày sinh</Label>
                    <InputGroup>
                      <InputGroup.Input type="date" />
                    </InputGroup>
                  </TextField>
                </div>

                {/* Thông tin sinh viên */}
                {selectedRole === "student" && (
                  <>
                    <div className="border-t pt-4">
                      <h3 className="text-sm font-semibold mb-4">
                        Thông tin sinh viên
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <TextField name="studentCode" isRequired>
                          <Label>Mã sinh viên *</Label>
                          <InputGroup>
                            <InputGroup.Prefix className="text-xs text-gray-500">
                              SV
                            </InputGroup.Prefix>
                            <InputGroup.Input
                              type="text"
                              value={studentCode}
                              onChange={(e) => setStudentCode(e.target.value)}
                              placeholder="Auto-generated"
                            />
                          </InputGroup>
                          <p className="text-xs text-gray-500 mt-1">
                            Tự động: Năm + 6 số ngẫu nhiên
                          </p>
                        </TextField>

                        <TextField name="major">
                          <Label>Ngành học</Label>
                          <InputGroup>
                            <InputGroup.Input
                              type="text"
                              placeholder="Công nghệ thông tin"
                            />
                          </InputGroup>
                        </TextField>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mt-4">
                        <TextField name="academicYear">
                          <Label>Khóa học</Label>
                          <InputGroup>
                            <InputGroup.Input
                              type="text"
                              placeholder="2020-2024"
                            />
                          </InputGroup>
                        </TextField>

                        <TextField name="class">
                          <Label>Lớp</Label>
                          <InputGroup>
                            <InputGroup.Input type="text" placeholder="CNTT1" />
                          </InputGroup>
                        </TextField>
                      </div>
                    </div>
                  </>
                )}

                {/* Thông tin giảng viên */}
                {selectedRole === "teacher" && (
                  <>
                    <div className="border-t pt-4">
                      <h3 className="text-sm font-semibold mb-4">
                        Thông tin giảng viên
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <TextField name="teacherCode" isRequired>
                          <Label>Mã giảng viên *</Label>
                          <InputGroup>
                            <InputGroup.Prefix className="text-xs text-gray-500">
                              GV
                            </InputGroup.Prefix>
                            <InputGroup.Input type="text" placeholder="001" />
                          </InputGroup>
                        </TextField>

                        <TextField name="department">
                          <Label>Khoa</Label>
                          <InputGroup>
                            <InputGroup.Input
                              type="text"
                              placeholder="Khoa CNTT"
                            />
                          </InputGroup>
                        </TextField>
                      </div>

                      <TextField name="degree" className="mt-4">
                        <Label>Học vị</Label>
                        <InputGroup>
                          <InputGroup.Input
                            type="text"
                            placeholder="Thạc sĩ, Tiến sĩ"
                          />
                        </InputGroup>
                      </TextField>
                    </div>
                  </>
                )}

                <TextField name="address">
                  <Label>Địa chỉ</Label>
                  <InputGroup>
                    <InputGroup.Input
                      type="text"
                      placeholder="Địa chỉ đầy đủ"
                    />
                  </InputGroup>
                </TextField>
              </div>
            </Card.Content>

            <Card.Footer>
              <div className="flex gap-3 justify-end w-full">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onClose}
                  isDisabled={loading}
                >
                  Hủy
                </Button>
                <Button type="submit" variant="primary" isPending={loading}>
                  {loading ? "Đang tạo..." : "Tạo người dùng"}
                </Button>
              </div>
            </Card.Footer>
          </Form>
        </Card>
      </div>
    </div>
  );
}
