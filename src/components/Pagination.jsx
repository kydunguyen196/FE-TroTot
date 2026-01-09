export default function Pagination({ page, total, pageSize, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;
  const go = (p) => onPageChange(Math.min(totalPages, Math.max(1, p)));

  // hiển thị tối đa 5 nút đầu (đơn giản như mockup)
  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1);

  return (
    <nav className="flex items-center gap-2">
      <button
        onClick={() => go(page - 1)}
        disabled={page <= 1}
        className="px-3 py-1.5 border rounded-md disabled:opacity-50 hover:bg-slate-50"
      >
        Prev
      </button>

      {pages.map((p) => (
        <button
          key={p}
          onClick={() => go(p)}
          className={`px-3 py-1.5 border rounded-md text-sm ${
            p === page ? "bg-blue-600 border-blue-600 text-white" : "bg-white hover:bg-slate-50"
          }`}
        >
          {p}
        </button>
      ))}

      <button
        onClick={() => go(page + 1)}
        disabled={page >= totalPages}
        className="px-3 py-1.5 border rounded-md disabled:opacity-50 hover:bg-slate-50"
      >
        Next
      </button>
    </nav>
  );
}
