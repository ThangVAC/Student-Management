import { Button, Chip } from "@heroui/react";
import { EyeIcon } from "@heroicons/react/24/outline";
import {
  Table,
  TableBody,
  TableColumn,
  TableHeader,
  TableRow,
  TableCell,
} from "../common/Table";
import { SessionPoint } from "./types";

interface RecentSessionsTableProps {
  sessions: SessionPoint[];
  isLoading?: boolean;
  onView: (session: SessionPoint) => void;
}

export default function RecentSessionsTable({
  sessions,
  isLoading,
  onView,
}: RecentSessionsTableProps) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-medium text-gray-500">Recent sessions</p>
          <p className="text-lg font-bold text-gray-900">Danh sách buổi</p>
        </div>
      </div>
      <Table aria-label="Danh sách buổi điểm danh">
        <TableHeader>
          <TableColumn>Thời gian</TableColumn>
          <TableColumn>Tỷ lệ</TableColumn>
          <TableColumn>Số sinh viên</TableColumn>
          <TableColumn>Trạng thái</TableColumn>
          <TableColumn>Thao tác</TableColumn>
        </TableHeader>
        <TableBody
          items={sessions}
          isLoading={isLoading}
          loadingContent={
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" />
            </div>
          }
          emptyContent="Chưa có buổi điểm danh"
        >
          {(session) => {
            const total = session.presentCount + session.absentCount;
            const rate = total > 0 ? ((session.presentCount / total) * 100).toFixed(1) : "0";
            const status = session.status || "completed";
            return (
              <TableRow>
                <TableCell>
                  {new Date(session.date).toLocaleString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </TableCell>
                <TableCell>
                  <span className="font-semibold text-teal-600">{rate}%</span>
                </TableCell>
                <TableCell>
                  <span className="font-medium">
                    {total}
                  </span>
                </TableCell>
                <TableCell>
                  <Chip variant="soft" color={status === "completed" ? "success" : "warning"} size="sm">
                    {status === "completed" ? "Hoàn thành" : "Đang xử lý"}
                  </Chip>
                </TableCell>
                <TableCell>
                  <Button size="sm" variant="ghost" onPress={() => onView(session)}>
                    <EyeIcon className="h-4 w-4" />
                    Chi tiết
                  </Button>
                </TableCell>
              </TableRow>
            );
          }}
        </TableBody>
      </Table>
    </div>
  );
}