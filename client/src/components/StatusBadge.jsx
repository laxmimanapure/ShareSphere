const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
  CANCELLED: 'bg-stone-100 text-stone-600 border-stone-200',
  RETURN_PENDING: 'bg-sky-50 text-sky-800 border-sky-200',
  RETURNED: 'bg-teal-50 text-teal-800 border-teal-200',
};

const STATUS_LABELS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  RETURN_PENDING: 'Return pending',
  RETURNED: 'Returned',
};

export function StatusBadge({ status, isOverdue = false }) {
  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
          STATUS_STYLES[status] || 'bg-stone-100 text-stone-700 border-stone-200'
        }`}
      >
        {STATUS_LABELS[status] || status}
      </span>
      {isOverdue && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white">
          Overdue
        </span>
      )}
    </span>
  );
}
