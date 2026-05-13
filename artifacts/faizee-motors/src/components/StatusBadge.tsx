type Status = "pending" | "approved" | "rejected" | "active" | "completed";

const config: Record<Status, { label: string; classes: string }> = {
  pending: { label: "Pending", classes: "bg-amber-100 text-amber-800 border-amber-200" },
  approved: { label: "Approved", classes: "bg-green-100 text-green-800 border-green-200" },
  rejected: { label: "Rejected", classes: "bg-red-100 text-red-800 border-red-200" },
  active: { label: "Active", classes: "bg-blue-100 text-blue-800 border-blue-200" },
  completed: { label: "Completed", classes: "bg-gray-100 text-gray-700 border-gray-200" },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = config[status as Status] ?? { label: status, classes: "bg-gray-100 text-gray-700 border-gray-200" };
  return (
    <span
      data-testid={`status-badge-${status}`}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}
