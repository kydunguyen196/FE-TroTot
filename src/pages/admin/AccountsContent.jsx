// src/pages/admin/AccountsContent.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  listAllAccounts,
  searchAccounts,
  changeAccountStatus,
  changeAccountRole,
} from "../../api/account";
import Pagination from "../../components/Pagination";

const ROLE_OPTIONS = [
  { value: "", label: "Tất cả các vai trò" },
  { value: 1, label: "Admin" },
  { value: 2, label: "Người thuê nhà" },
  { value: 3, label: "Chủ nhà" },

];

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: 0, label: "Chưa được xác minh" },
  { value: 1, label: "Đã kích hoạt" },
  { value: 2, label: "Đã vô hiệu hóa" },
];

const SEARCH_TYPES = [
  { value: "all", label: "Tất cả các trường" },
  { value: "name", label: "Tên" },
  { value: "email", label: "Email" },
  { value: "phone", label: "số điện thoại" },
  { value: "idnumber", label: "số định danh" },
];

export default function AccountsContent() {
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [openStatusFor, setOpenStatusFor] = useState(null);
  const [savingStatusId, setSavingStatusId] = useState(null);
  const [openRoleFor, setOpenRoleFor] = useState(null);
  const [savingRoleId, setSavingRoleId] = useState(null);

  const [filters, setFilters] = useState({
    keyword: "",
    role: "",
    status: "",
    searchType: "all",
  });

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line
  }, []);

  const loadAll = async () => {
    setCurrentPage(1);
    setLoading(true);
    setError("");
    try {
      const data = await listAllAccounts();
      setList(data);
    } catch (e) {
      setError(e.message || "Load accounts failed");
    } finally {
      setLoading(false);
    }
  };

  const runSearch = async () => {
    const noFilter =
      !filters.keyword &&
      filters.role === "" &&
      filters.status === "" &&
      (!filters.searchType || filters.searchType === "all");

    if (noFilter) return loadAll();

    setCurrentPage(1);
    setLoading(true);
    setError("");
    try {
      const data = await searchAccounts({
        keyword: filters.keyword?.trim(),
        role: filters.role === "" ? null : Number(filters.role),
        status: filters.status === "" ? null : Number(filters.status),
        searchType: filters.searchType || "all",
      });
      setList(data);
    } catch (e) {
      setError(e.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const roleText = (row) => {
    if (row.roleName) return row.roleName;
    switch (row.roleId) {
      case 1:
        return "Admin";
      case 2:
        return "Tenant";
      case 3:
        return "Landlord";
      default:
        return String(row.roleId ?? "");
    }
  };

  const rows = useMemo(() => list ?? [], [list]);

  // Pagination
  const totalPages = Math.ceil(rows.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedRows = useMemo(
    () => rows.slice(startIndex, endIndex),
    [rows, startIndex, endIndex]
  );

  const stats = useMemo(() => {
    const total = rows.length;
    const admins = rows.filter((r) => r.roleId === 1).length;
    const tenants = rows.filter((r) => r.roleId === 2).length;
    const landlords = rows.filter((r) => r.roleId === 3).length;
    const managers = rows.filter((r) => r.roleId === 4).length;
    const activated = rows.filter((r) => r.status === 1).length;
    const unverified = rows.filter((r) => r.status === 0).length;
    const deactivated = rows.filter((r) => r.status === 2).length;

    return {
      total,
      admins,
      tenants,
      landlords,
      managers,
      activated,
      unverified,
      deactivated,
    };
  }, [rows]);

  const onChangeStatus = async (acc, newStatus) => {
    if (newStatus === acc.status) {
      setOpenStatusFor(null);
      return;
    }
    setSavingStatusId(acc.accountId);
    try {
      await changeAccountStatus(acc.accountId, newStatus);
      setList((prev) =>
        prev.map((x) =>
          x.accountId === acc.accountId ? { ...x, status: newStatus } : x
        )
      );
    } catch (e) {
      alert(e?.body?.message || e?.message || "Update status failed");
    } finally {
      setSavingStatusId(null);
      setOpenStatusFor(null);
    }
  };

  // ✅ change role inline
  const onChangeRole = async (acc, newRoleId) => {
    const currentRoleId = acc.roleId ?? null;
    const currentRoleName = roleText(acc);

    // ✅ chặn cứng Admin (tránh call ra BE => 500)
    if (currentRoleId === 1 || currentRoleName === "Admin") {
      alert("Không thể đổi role của tài khoản Admin.");
      setOpenRoleFor(null);
      return;
    }

    // FE chỉ cho 2/3 giống API bạn
    const next = Number(newRoleId);
    if (![2, 3].includes(next)) {
      alert("Role mới chỉ được chọn Tenant(2) hoặc Landlord(3).");
      setOpenRoleFor(null);
      return;
    }

    if (next === currentRoleId) {
      setOpenRoleFor(null);
      return;
    }

    setSavingRoleId(acc.accountId);
    try {
      await changeAccountRole(acc.accountId, next, currentRoleId);

      // update UI local
      setList((prev) =>
        prev.map((x) =>
          x.accountId === acc.accountId
            ? {
                ...x,
                roleId: next,
                roleName: next === 2 ? "Tenant" : "Landlord",
              }
            : x
        )
      );
    } catch (e) {
      // ✅ nếu BE trả 403 do rule sai, show rõ
      const msg =
        e?.body?.message ||
        e?.message ||
        "Update role failed. (BE đang chặn Tenant -> Landlord do rule sai)";
      alert(msg);
    } finally {
      setSavingRoleId(null);
      setOpenRoleFor(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="p-3 sm:p-4 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl shadow-lg">
          <UsersIcon className="w-7 h-7 sm:w-8 sm:h-8" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent truncate">
            Quản lý tài khoản
          </h1>
          <p className="text-slate-600 text-sm sm:text-base mt-0.5">
            Quản lý và giám sát tất cả các tài khoản người dùng.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<UsersIcon />}
          title="Tổng số người dùng"
          value={stats.total}
          color="blue"
        />
        <StatCard
          icon={<CheckCircleIcon />}
          title="Đã kích hoạt"
          value={stats.activated}
          color="green"
        />
        <StatCard
          icon={<ClockIcon />}
          title="Chưa được xác minh"
          value={stats.unverified}
          color="amber"
        />
        <StatCard
          icon={<XCircleIcon />}
          title="Đã vô hiệu hóa"
          value={stats.deactivated}
          color="red"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-4 sm:p-6">
        <div className="flex items-center gap-3 mb-4 sm:mb-5">
          <div className="p-2 bg-indigo-100 rounded-lg">
            <SearchIcon />
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-800">
            Tìm kiếm & Bộ lọc
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4">
          <div className="sm:col-span-5">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Từ khóa
            </label>
            <div className="relative">
              <input
                className="w-full border border-slate-300 rounded-xl px-4 py-2.5 pl-10 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="Tìm kiếm theo tên, email, số điện thoại..."
                value={filters.keyword}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, keyword: e.target.value }))
                }
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <SearchIcon />
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Loại tìm kiếm
            </label>
            <select
              className="w-full border border-slate-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              value={filters.searchType}
              onChange={(e) =>
                setFilters((f) => ({ ...f, searchType: e.target.value }))
              }
            >
              {SEARCH_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Vai trò
            </label>
            <select
              className="w-full border border-slate-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              value={filters.role}
              onChange={(e) =>
                setFilters((f) => ({ ...f, role: e.target.value }))
              }
            >
              {ROLE_OPTIONS.map((o) => (
                <option key={o.label} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Trạng thái
            </label>
            <select
              className="w-full border border-slate-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({ ...f, status: e.target.value }))
              }
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.label} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 mt-4 sm:mt-5">
          <button
            onClick={runSearch}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium hover:from-indigo-700 hover:to-purple-700 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
          >
            <SearchIcon className="w-5 h-5 text-white" />
            Tìm kiếm
          </button>

          <button
            onClick={() => {
              setFilters({
                keyword: "",
                role: "",
                status: "",
                searchType: "all",
              });
              loadAll();
            }}
            className="px-5 py-2.5 rounded-xl border-2 border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
          >
            <ResetIcon />
            Reset
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <div className="flex items-center gap-2">
            <ListIcon />
            <h3 className="font-semibold text-slate-800 text-sm sm:text-base">
              Danh sách tài khoản
            </h3>
            <span className="ml-auto text-xs sm:text-sm text-slate-600 font-normal">
              {rows.length} {rows.length === 1 ? "account" : "accounts"}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-100 mb-3">
              <XCircleIcon className="w-7 h-7 text-red-600" />
            </div>
            <p className="text-red-600 font-medium text-sm sm:text-base">
              Error: {error}
            </p>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-slate-600">
            Không tìm thấy tài khoản nào.
          </div>
        ) : (
          <>
            {/* Mobile */}
            <div className="sm:hidden divide-y">
              {paginatedRows.map((r) => (
                <div key={r.accountId} className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                      {r.firstName?.charAt(0)?.toUpperCase() || "U"}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">
                        {`${r.firstName ?? ""} ${r.lastName ?? ""}`.trim()}
                      </div>
                      <div className="text-xs text-slate-500 break-all">
                        {r.email}
                      </div>
                    </div>
                    <div className="ml-auto">
                      <StatusPill
                        status={r.status}
                        onClick={() =>
                          setOpenStatusFor((prev) =>
                            prev === r.accountId ? null : r.accountId
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                    <div>
                      <div className="text-slate-500">số điện thoại</div>
                      <div className="font-medium">{r.phoneNumber}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Ngày sinh</div>
                      <div className="font-medium">{r.birthDate}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Vai trò</div>
                      <RoleBadge roleId={r.roleId} roleName={roleText(r)} />
                    </div>
                    <div>
                      <div className="text-slate-500">ID tài khoản</div>
                      <div className="font-medium">#{r.accountId}</div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => nav(`/admin/accounts/${r.accountId}`)}
                      className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white"
                    >
                      Xem chi tiết
                    </button>
                    <button
                      onClick={() => setOpenRoleFor(r.accountId)}
                      className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300"
                    >
                      Thay đổi vai trò
                    </button>
                  </div>

                  {openStatusFor === r.accountId && (
                    <div className="mt-2">
                      <StatusDropdown
                        status={r.status}
                        saving={savingStatusId === r.accountId}
                        onChange={(ns) => onChangeStatus(r, ns)}
                      />
                    </div>
                  )}

                  {openRoleFor === r.accountId && (
                    <div className="mt-2">
                      <RoleDropdown
                        currentRoleId={r.roleId}
                        saving={savingRoleId === r.accountId}
                        onClose={() => setOpenRoleFor(null)}
                        onChange={(nr) => onChangeRole(r, nr)}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Name</Th>
                    <Th>Email</Th>
                    <Th>Phone</Th>
                    <Th>Birth Date</Th>
                    <Th>Role</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedRows.map((r) => (
                    <tr
                      key={r.accountId}
                      className="hover:bg-indigo-50/50 transition-colors"
                    >
                      <Td>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                            {r.firstName?.charAt(0).toUpperCase() || "U"}
                          </div>
                          <span className="font-medium text-slate-800">
                            {`${r.firstName ?? ""} ${r.lastName ?? ""}`.trim()}
                          </span>
                        </div>
                      </Td>

                      <Td className="text-slate-600">{r.email}</Td>
                      <Td className="text-slate-600">{r.phoneNumber}</Td>
                      <Td className="text-slate-600">{r.birthDate}</Td>

                      <Td>
                        <div className="relative inline-block">
                          <RoleBadge
                            roleId={r.roleId}
                            roleName={roleText(r)}
                            onClick={() =>
                              setOpenRoleFor((prev) =>
                                prev === r.accountId ? null : r.accountId
                              )
                            }
                          />
                          {openRoleFor === r.accountId && (
                            <div className="absolute z-20 mt-2">
                              <RoleDropdown
                                currentRoleId={r.roleId}
                                saving={savingRoleId === r.accountId}
                                onClose={() => setOpenRoleFor(null)}
                                onChange={(nr) => onChangeRole(r, nr)}
                              />
                            </div>
                          )}
                        </div>
                      </Td>

                      <Td>
                        <StatusCell
                          status={r.status}
                          isOpen={openStatusFor === r.accountId}
                          onToggle={() =>
                            setOpenStatusFor((prev) =>
                              prev === r.accountId ? null : r.accountId
                            )
                          }
                          onChange={(ns) => onChangeStatus(r, ns)}
                          saving={savingStatusId === r.accountId}
                        />
                      </Td>

                      <Td className="text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() =>
                              nav(`/admin/accounts/${r.accountId}`)
                            }
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                          >
                            View
                          </button>
                          <button
                            disabled={r.roleId === 1}
                            onClick={() => onChangeStatus(r, 2)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            Deactivate
                          </button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-white">
                <div className="text-xs sm:text-sm text-slate-600">
                  Showing {startIndex + 1} to{" "}
                  {Math.min(endIndex, rows.length)} of {rows.length} accounts
                </div>
                <Pagination
                  page={currentPage}
                  total={rows.length}
                  pageSize={itemsPerPage}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ============================ Small Components ============================ */

function StatusDropdown({ status, saving, onChange }) {
  const opts = [
    { value: 1, label: "Activated" },
    { value: 0, label: "Unverified" },
    { value: 2, label: "Deactivated" },
  ];
  return (
    <div className="w-44 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
      {opts.map((opt) => (
        <button
          key={opt.value}
          disabled={saving}
          onClick={() => onChange(opt.value)}
          className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-50 ${
            opt.value === status ? "bg-slate-50 font-semibold" : ""
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function RoleDropdown({ currentRoleId, saving, onClose, onChange }) {
  const opts = [
    { value: 2, label: "Tenant" },
    { value: 3, label: "Landlord" },
  ];
  return (
    <div className="w-40 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
      {currentRoleId === 1 && (
        <div className="px-3 py-2 text-xs text-slate-500">
          Admin role cannot be changed
        </div>
      )}
      {opts.map((opt) => (
        <button
          key={opt.value}
          disabled={saving || currentRoleId === 1}
          onClick={() => {
            onChange(opt.value);
            onClose?.();
          }}
          className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-50 ${
            opt.value === currentRoleId ? "bg-slate-50 font-semibold" : ""
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function StatCard({ icon, title, value, color }) {
  const colorClasses = {
    blue: "from-blue-500 to-cyan-500",
    green: "from-green-500 to-emerald-500",
    amber: "from-amber-500 to-orange-500",
    red: "from-red-500 to-rose-500",
  };
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-6 hover:shadow-xl transition-all">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs sm:text-sm text-slate-600 mb-1">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800">
            {value}
          </p>
        </div>
        <div
          className={`p-3 sm:p-4 bg-gradient-to-br ${colorClasses[color]} rounded-2xl shadow-lg`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function Th({ children, className = "" }) {
  return (
    <th
      className={`text-left font-semibold px-6 py-4 text-sm text-slate-700 whitespace-nowrap ${className}`}
    >
      {children}
    </th>
  );
}

function Td({ children, className = "" }) {
  return <td className={`px-6 py-4 text-sm ${className}`}>{children}</td>;
}

function StatusPill({ status, onClick }) {
  const map = {
    0: {
      text: "Unverified",
      cls: "bg-amber-100 text-amber-700 border-amber-200",
    },
    1: {
      text: "Activated",
      cls: "bg-emerald-100 text-emerald-700 border-emerald-200",
    },
    2: {
      text: "Deactivated",
      cls: "bg-rose-100 text-rose-700 border-rose-200",
    },
  };
  const m =
    map[status] || {
      text: String(status ?? ""),
      cls: "bg-slate-100 text-slate-700 border-slate-200",
    };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${m.cls} hover:opacity-90 transition`}
      title="Change status"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5"></span>
      {m.text}
      <svg
        className="w-3.5 h-3.5 ml-1 opacity-70"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M5.23 7.21a.75.75 0 011.06.02L10 10.939l3.71-3.71a.75.75 0 111.06 1.061l-4.24 4.24a.75.75 0 01-1.06 0l-4.24-4.24a.75.75 0 01.02-1.06z"
          clipRule="evenodd"
        />
      </svg>
    </button>
  );
}

function StatusCell({ status, isOpen, onToggle, onChange, saving }) {
  return (
    <div className="relative inline-block">
      <StatusPill status={status} onClick={onToggle} />
      {isOpen && (
        <div className="absolute z-20 mt-2">
          <StatusDropdown
            status={status}
            saving={saving}
            onChange={onChange}
          />
        </div>
      )}
    </div>
  );
}

function RoleBadge({ roleId, roleName, onClick }) {
  const map = {
    1: {
      cls: "bg-purple-100 text-purple-700 border-purple-200",
      icon: "👑",
    },
    2: {
      cls: "bg-blue-100 text-blue-700 border-blue-200",
      icon: "🏠",
    },
    3: {
      cls: "bg-orange-100 text-orange-700 border-orange-200",
      icon: "🏘️",
    },
    4: {
      cls: "bg-emerald-100 text-emerald-700 border-emerald-200",
      icon: "🛠️",
    },
  };
  const m =
    map[roleId] || {
      cls: "bg-slate-100 text-slate-700 border-slate-200",
      icon: "👤",
    };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${m.cls}`}
      title="Change role"
    >
      <span className="mr-1">{m.icon}</span>
      {roleName}
      {onClick && (
        <svg
          className="w-3.5 h-3.5 ml-1 opacity-70"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.939l3.71-3.71a.75.75 0 111.06 1.061l-4.24 4.24a.75.75 0 01-1.06 0l-4.24-4.24a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      )}
    </button>
  );
}

/* ============================ Icons ============================ */

function UsersIcon({ className = "w-6 h-6 text-white" }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
      />
    </svg>
  );
}

function CheckCircleIcon({ className = "w-6 h-6 text-white" }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function ClockIcon({ className = "w-6 h-6 text-white" }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function XCircleIcon({ className = "w-6 h-6 text-white" }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function SearchIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  );
}

function ResetIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
      />
    </svg>
  );
}

function ListIcon({ className = "w-5 h-5 text-indigo-600" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
    </svg>
  );
}
