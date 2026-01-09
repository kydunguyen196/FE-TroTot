// src/components/dashboard/StatsCard.jsx
export default function StatsCard({ value, label, color = "gray" }) {
  const colorClasses = {
    gray: "text-gray-900",
    green: "text-green-600",
    yellow: "text-yellow-600",
    red: "text-red-600",
    blue: "text-blue-600",
    purple: "text-purple-600",
  };

  return (
    <div className="text-center">
      <div className={`text-4xl font-bold ${colorClasses[color]} mb-1`}>
        {value}
      </div>
      <div className="text-sm font-medium text-gray-500">{label}</div>
    </div>
  );
}

