// src/components/dashboard/UserTypeBadge.jsx
export default function UserTypeBadge({ roleId }) {
  const getRoleName = (id) => {
    if (id === 3) return 'Admin';
    if (id === 2) return 'Landlord';
    return 'Tenant';
  };

  const getRoleColor = (id) => {
    if (id === 3) return 'bg-purple-100 text-purple-700';
    if (id === 2) return 'bg-orange-100 text-orange-700';
    return 'bg-blue-100 text-blue-700';
  };

  return (
    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getRoleColor(roleId)}`}>
      {getRoleName(roleId)}
    </span>
  );
}

