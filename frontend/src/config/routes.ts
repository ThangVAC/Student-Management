// Định nghĩa routes theo role
export const roleBasedRoutes = {
  student: [
    { name: 'Dashboard', href: '/', icon: 'HomeIcon' },
    { name: 'Lớp Của Tôi', href: '/my-classes', icon: 'AcademicCapIcon' },
    { name: 'Đăng Ký Lớp', href: '/register-class', icon: 'PlusCircleIcon' },
    { name: 'Lịch Sử Điểm Danh', href: '/my-attendance', icon: 'ClipboardDocumentCheckIcon' },
  ],
  teacher: [
    { name: 'Dashboard', href: '/', icon: 'HomeIcon' },
    { name: 'Lớp Học', href: '/classes', icon: 'AcademicCapIcon' },
    { name: 'Điểm Danh', href: '/attendance', icon: 'ClipboardDocumentCheckIcon' },
    { name: 'Báo Cáo', href: '/reports', icon: 'ChartBarIcon' },
  ],
  admin: [
    { name: 'Dashboard', href: '/', icon: 'HomeIcon' },
    { name: 'Giảng Viên', href: '/users', icon: 'UsersIcon' },
    { name: 'Lớp Học', href: '/classes', icon: 'AcademicCapIcon' },
    { name: 'Sinh Viên', href: '/students', icon: 'UserGroupIcon' },
    { name: 'Điểm Danh', href: '/attendance', icon: 'ClipboardDocumentCheckIcon' },
    { name: 'Báo Cáo', href: '/reports', icon: 'ChartBarIcon' },
  ],
};

export type UserRole = keyof typeof roleBasedRoutes;

export const getRoutesForRole = (role: string): typeof roleBasedRoutes.student => {
  const normalizedRole = role.toLowerCase() as UserRole;
  return roleBasedRoutes[normalizedRole] || roleBasedRoutes.student;
};
