// src/components/dashboard/AccountTable.jsx
import UserAvatar from "./UserAvatar";
import UserTypeBadge from "./UserTypeBadge";
import StatusBadge from "./StatusBadge";

export default function AccountTable({ users = [], onViewDetails }) {
  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleView = (user) => {
    if (onViewDetails) onViewDetails(user);
  };

  if (!users.length) {
    return (
      <div className="px-4 sm:px-6 py-14 text-center">
        <div className="flex flex-col items-center">
          <svg
            className="w-16 h-16 sm:w-20 sm:h-20 text-gray-300 mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
            />
          </svg>
          <p className="text-gray-500 text-base sm:text-lg font-medium">
            No users yet
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* ================= MOBILE: CARD LIST ================= */}
      <div className="grid gap-3 sm:gap-4 md:hidden">
        {users.map((user, idx) => {
          const fullName =
            [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
            "Unnamed user";

          return (
            <div
              key={user?.accountId || user?.email || idx}
              className="bg-white border border-gray-200 rounded-2xl p-3.5 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-start gap-3">
                <div className="shrink-0">
                  <UserAvatar user={user} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {fullName}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {user?.email || "No email"}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <UserTypeBadge roleId={user?.roleId} />
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-gray-50 border border-gray-100 rounded-xl p-2">
                      <p className="text-gray-500">Created</p>
                      <p className="font-semibold text-gray-800 mt-0.5">
                        {formatDate(user?.createAt)}
                      </p>
                    </div>

                    <div className="bg-gray-50 border border-gray-100 rounded-xl p-2">
                      <p className="text-gray-500">Status</p>
                      <div className="mt-0.5">
                        <StatusBadge status={user?.status} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                      onClick={() => handleView(user)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 transition"
                    >
                      View Details
                      <span aria-hidden>→</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ================= DESKTOP: TABLE ================= */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 border-b border-gray-200">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                Profile
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                User Type
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                Account Name
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                Created Date
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                Status
              </th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200">
            {users.map((user, idx) => {
              const fullName =
                [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
                "Unnamed user";

              return (
                <tr
                  key={user?.accountId || user?.email || idx}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-5 py-3">
                    <UserAvatar user={user} />
                  </td>

                  <td className="px-5 py-3">
                    <UserTypeBadge roleId={user?.roleId} />
                  </td>

                  <td className="px-5 py-3">
                    <div className="font-semibold text-gray-900">
                      {fullName}
                    </div>
                    <div className="text-gray-500 text-xs">
                      {user?.email || "No email"}
                    </div>
                  </td>

                  <td className="px-5 py-3 text-gray-600">
                    {formatDate(user?.createAt)}
                  </td>

                  <td className="px-5 py-3">
                    <StatusBadge status={user?.status} />
                  </td>

                  <td className="px-5 py-3">
                    <button
                      onClick={() => handleView(user)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-semibold transition-colors"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
