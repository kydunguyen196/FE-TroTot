// src/components/dashboard/UserAvatar.jsx
export default function UserAvatar({ user }) {
  const getAvatarColor = (roleId) => {
    if (roleId === 3) return 'bg-gradient-to-br from-purple-500 to-purple-600';
    if (roleId === 2) return 'bg-gradient-to-br from-orange-500 to-orange-600';
    return 'bg-gradient-to-br from-blue-500 to-blue-600';
  };

  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`;

  return (
    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shadow-md text-white ${getAvatarColor(user.roleId)}`}>
      {initials}
    </div>
  );
}

