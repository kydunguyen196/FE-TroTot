// src/components/dashboard/StatusBadge.jsx
export default function StatusBadge({ status }) {
  const getStatusConfig = (s) => {
    if (s === 1) return { label: 'Active', color: 'bg-green-100 text-green-700' };
    if (s === 0) return { label: 'Pending', color: 'bg-yellow-100 text-yellow-700' };
    if (s === 2) return { label: 'Blocked', color: 'bg-red-100 text-red-700' };
    return { label: 'Unknown', color: 'bg-gray-100 text-gray-700' };
  };

  const config = getStatusConfig(status);

  return (
    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${config.color}`}>
      {config.label}
    </span>
  );
}

