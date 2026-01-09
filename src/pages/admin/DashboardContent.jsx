import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listAllAccounts } from "../../api/account";
import SearchBar from "../../components/dashboard/SearchBar";
import AccountTable from "../../components/dashboard/AccountTable";

export default function DashboardContent() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({
    totalUsers: 0,
    tenants: 0,
    landlords: 0,
    admins: 0,
    activeUsers: 0,
    unverifiedUsers: 0,
    blockedUsers: 0,
  });
  const [recentUsers, setRecentUsers] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        let accounts = [];
        try {
          accounts = await listAllAccounts();
        } catch (error) {
          console.error("Failed to load accounts:", error);
          accounts = [];
        }

        const totalUsers = accounts.length;
        const admins = accounts.filter((acc) => acc.roleId === 1).length;
        const tenants = accounts.filter((acc) => acc.roleId === 2).length;
        const landlords = accounts.filter((acc) => acc.roleId === 3).length;
        const activeUsers = accounts.filter((acc) => acc.status === 1).length;
        const unverifiedUsers = accounts.filter((acc) => acc.status === 0).length;
        const blockedUsers = accounts.filter((acc) => acc.status === 2).length;

        setStats({
          totalUsers,
          tenants,
          landlords,
          admins,
          activeUsers,
          unverifiedUsers,
          blockedUsers,
        });

        const sorted = [...accounts].sort((a, b) => {
          const dateA = new Date(a.createAt || 0);
          const dateB = new Date(b.createAt || 0);
          return dateB - dateA;
        });
        setRecentUsers(sorted.slice(0, 5));
      } catch (e) {
        console.error("Dashboard error:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleViewDetails = (user) => {
    nav(`/admin/accounts/${user.accountId}`);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  // ✅ filter search ngay trong recent list
  const filteredRecentUsers = recentUsers.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.phoneNumber || "").toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex-1 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50 min-h-screen">
      {/* Top Bar */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 shadow-sm sticky top-16 z-10">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl shadow-lg">
              <svg
                className="w-7 h-7 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Tổng quan bảng điều khiển
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm mt-0.5">
                Chào mừng trở lại, Admin! Sau đây là những sự kiện diễn ra hôm nay.
              </p>
            </div>
          </div>

          <button
            onClick={() => nav("/admin/accounts")}
            className="px-4 sm:px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-medium rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all flex items-center gap-2 shadow-md hover:shadow-lg"
          >
            Xem tất cả tài khoản
          </button>
        </div>
      </div>

      {/* Dashboard Content */}
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <StatCard icon={<UsersIcon />} title="Total Users" value={stats.totalUsers} color="blue" />
          <StatCard icon={<CheckCircleIcon />} title="Active Users" value={stats.activeUsers} color="green" />
          <StatCard icon={<ClockIcon />} title="Pending Verification" value={stats.unverifiedUsers} color="amber" />
          <StatCard icon={<XCircleIcon />} title="Blocked Users" value={stats.blockedUsers} color="red" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <StatCard icon={<TenantIcon />} title="Tenants" value={stats.tenants} color="cyan" subtitle="Users looking for accommodation" />
          <StatCard icon={<LandlordIcon />} title="Landlords" value={stats.landlords} color="orange" subtitle="Property owners" />
          <StatCard icon={<AdminIcon />} title="Administrators" value={stats.admins} color="purple" subtitle="System managers" />
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-800 text-lg">
                  Đăng ký gần đây
                </h3>
                <p className="text-sm text-slate-600">
                  Những người dùng mới nhất tham gia nền tảng
                </p>
              </div>
              <button
                onClick={() => nav("/admin/accounts")}
                className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
              >
               Xem tất cả →
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-6 border-b border-slate-200">
            <SearchBar
              placeholder="Search by name, email, or phone..."
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>

          <AccountTable users={filteredRecentUsers} onViewDetails={handleViewDetails} />
        </div>
      </div>
    </div>
  );
}

/* ... StatCard + Icons giữ nguyên như file bạn đang dùng ... */
function StatCard({ icon, title, value, color, subtitle }) {
  const colorClasses = {
    blue: "from-blue-500 to-cyan-500",
    green: "from-green-500 to-emerald-500",
    amber: "from-amber-500 to-orange-500",
    red: "from-red-500 to-rose-500",
    cyan: "from-cyan-500 to-blue-500",
    orange: "from-orange-500 to-amber-500",
    purple: "from-purple-500 to-indigo-500",
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 sm:p-6 hover:shadow-xl transition-all">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-3 bg-gradient-to-br ${colorClasses[color]} rounded-2xl shadow-lg`}>
          {icon}
        </div>
        <div className="text-right">
          <p className="text-2xl sm:text-3xl font-bold text-slate-800">{value}</p>
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-700 mb-0.5">{title}</p>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

function UsersIcon() { return (<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>); }
function CheckCircleIcon() { return (<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>); }
function ClockIcon() { return (<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>); }
function XCircleIcon() { return (<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>); }
function TenantIcon() { return (<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>); }
function LandlordIcon() { return (<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>); }
function AdminIcon() { return (<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>); }
