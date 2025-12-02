import { attendanceStatus } from "@/utils/Enums";

export default function MarkAttendance({ status }) {
  const statusInfo = attendanceStatus.find((s) => s.value === status);
  if (!statusInfo) return null;

  return (
    <span
      className={`px-2 py-1 text-xs font-semibold rounded ${statusInfo.bgColor} ${statusInfo.textColor}`}
      title={statusInfo.name}
    >
      {statusInfo.mark}
    </span>
  );
}
