export interface SessionPoint {
  id: number;
  date: string;
  time?: string;
  presentCount: number;
  absentCount: number;
  status?: string;
}