import { ReactNode } from "react";
import { Spinner } from "@heroui/react";

interface TableProps {
  "aria-label": string;
  children: ReactNode;
}

interface TableHeaderProps {
  children: ReactNode;
}

interface TableColumnProps {
  children: ReactNode;
}

interface TableBodyProps<T> {
  items?: T[];
  isLoading?: boolean;
  loadingContent?: ReactNode;
  emptyContent?: ReactNode;
  children: ((item: T) => ReactNode) | ReactNode;
}

interface TableRowProps {
  children: ReactNode;
}

interface TableCellProps {
  children: ReactNode;
  className?: string;
}

export function Table({ "aria-label": ariaLabel, children }: TableProps) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse" aria-label={ariaLabel}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ children }: TableHeaderProps) {
  return (
    <thead className="bg-purple-50/50">
      <tr>{children}</tr>
    </thead>
  );
}

export function TableColumn({ children }: TableColumnProps) {
  return (
    <th className="px-4 py-3 text-left text-xs font-semibold text-purple-900 uppercase tracking-wider">
      {children}
    </th>
  );
}

export function TableBody<T>({
  items = [],
  isLoading = false,
  loadingContent,
  emptyContent,
  children,
}: TableBodyProps<T>) {
  if (isLoading) {
    return (
      <tbody>
        <tr>
          <td colSpan={100} className="px-4 py-8 text-center">
            {loadingContent || <Spinner />}
          </td>
        </tr>
      </tbody>
    );
  }

  if (items.length === 0) {
    return (
      <tbody>
        <tr>
          <td colSpan={100} className="px-4 py-8 text-center text-gray-400">
            {emptyContent || "Không có dữ liệu"}
          </td>
        </tr>
      </tbody>
    );
  }

  return (
    <tbody className="divide-y divide-purple-100/40">
      {typeof children === "function"
        ? items.map((item, index) => (
            <tr key={index} className="hover:bg-purple-50/30 transition-colors">
              {children(item)}
            </tr>
          ))
        : children}
    </tbody>
  );
}

export function TableRow({ children }: TableRowProps) {
  return <>{children}</>;
}

export function TableCell({ children, className = "" }: TableCellProps) {
  return (
    <td className={`px-4 py-3 text-sm text-gray-700 ${className}`}>
      {children}
    </td>
  );
}
