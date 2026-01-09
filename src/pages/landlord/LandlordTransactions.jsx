// src/pages/landlord/LandlordTransactions.jsx
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { getMyTransactions } from "../../api/transaction";

export default function LandlordTransactions() {
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getMyTransactions();
        setList(data);
      } catch (e) {
        const msg = e?.message || "Không tải được lịch sử giao dịch của bạn.";
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const filteredList = useMemo(() => {
    return list.filter((t) => {
      if (statusFilter === "all") return true;
      const st = Number(statusFilter);
      return t.status === st;
    });
  }, [list, statusFilter]);

  const stats = useMemo(() => {
    const s = { total: list.length, pending: 0, success: 0, failed: 0 };
    for (const t of list) {
      if (t.status === 0) s.pending += 1;
      else if (t.status === 1) s.success += 1;
      else if (t.status === 2) s.failed += 1;
    }
    return s;
  }, [list]);

  const statusView = (s) => {
    switch (s) {
      case 0:
        return {
          label: "Pending",
          cls: "bg-amber-100 text-amber-700 border-amber-200",
        };
      case 1:
        return {
          label: "Success",
          cls: "bg-emerald-100 text-emerald-700 border-emerald-200",
        };
      case 2:
        return {
          label: "Failed",
          cls: "bg-rose-100 text-rose-700 border-rose-200",
        };
      default:
        return {
          label: String(s ?? ""),
          cls: "bg-slate-100 text-slate-700 border-slate-200",
        };
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6 overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 min-w-0">
          <div className="p-3 sm:p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg shrink-0">
            <svg
              className="w-7 h-7 sm:w-8 sm:h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .843-3 1.88v4.24C9 15.157 10.343 16 12 16s3-.843 3-1.88v-4.24C15 8.843 13.657 8 12 8z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 12h.01M18 12h.01M4 6h16M4 18h16"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent break-words">
              Lịch sử giao dịch
            </h1>
            <p className="text-slate-600 mt-1 text-sm sm:text-base">
              Xem các giao dịch nạp / thanh toán liên quan đến tài khoản của bạn.
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Tổng giao dịch" value={stats.total} color="indigo" />
        <StatCard title="Pending" value={stats.pending} color="amber" />
        <StatCard title="Thành công" value={stats.success} color="emerald" />
        <StatCard title="Thất bại" value={stats.failed} color="rose" />
      </div>

      {/* List/Table */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Filter */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <svg
              className="w-5 h-5 text-indigo-600 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 10h18M7 15h10M10 6h4"
              />
            </svg>
            <h3 className="font-semibold text-slate-800">
              Danh sách giao dịch
            </h3>
          </div>

          <div className="sm:ml-auto flex items-center gap-3 flex-wrap">
            <span className="text-sm text-slate-600">
              {filteredList.length}/{list.length} giao dịch
            </span>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="0">Pending</option>
              <option value="1">Success</option>
              <option value="2">Failed</option>
            </select>
          </div>
        </div>

        {/* Content (NO horizontal scroll) */}
        <div className="overflow-x-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-rose-100 mb-4">
                <svg
                  className="w-8 h-8 text-rose-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <p className="text-rose-600 font-medium">Error: {error}</p>
            </div>
          ) : filteredList.length === 0 ? (
            <div className="p-8 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mb-4">
                <svg
                  className="w-8 h-8 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .843-3 1.88v4.24C9 15.157 10.343 16 12 16s3-.843 3-1.88v-4.24C15 8.843 13.657 8 12 8z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 12h.01M18 12h.01M4 6h16M4 18h16"
                  />
                </svg>
              </div>
              <p className="text-slate-600">Bạn chưa có giao dịch nào.</p>
            </div>
          ) : (
            <>
              {/* ✅ MOBILE CARDS */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredList.map((t) => (
                  <TransactionCardMobile
                    key={t.transactionId}
                    t={t}
                    statusView={statusView}
                  />
                ))}
              </div>

              {/* ✅ DESKTOP TABLE */}
              <div className="hidden md:block">
                <table className="w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <Th>ID</Th>
                      <Th>Mô tả</Th>
                      <Th>Số tiền</Th>
                      <Th>Thời gian</Th>
                      <Th>Trạng thái</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredList.map((t) => {
                      const st = statusView(t.status);
                      return (
                        <tr
                          key={t.transactionId}
                          className="hover:bg-indigo-50/40 transition-colors"
                        >
                          <Td className="w-[110px] whitespace-nowrap">
                            <span className="font-mono text-indigo-600 font-semibold">
                              #{t.transactionId}
                            </span>
                          </Td>

                          <Td className="min-w-0">
                            <p className="text-slate-800 break-words line-clamp-2">
                              {t.description || "(Không có mô tả)"}
                            </p>
                          </Td>

                          <Td className="w-[160px] whitespace-nowrap">
                            <span className="font-semibold text-slate-800">
                              {(t.amount ?? 0).toLocaleString("vi-VN")} đ
                            </span>
                          </Td>

                          <Td className="w-[200px] whitespace-nowrap">
                            <span className="text-xs text-slate-500">
                              {t.transactionTime
                                ? new Date(t.transactionTime).toLocaleString(
                                    "vi-VN"
                                  )
                                : "—"}
                            </span>
                          </Td>

                          <Td className="w-[140px] whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${st.cls}`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
                              {st.label}
                            </span>
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-500">
          Dữ liệu lấy từ API{" "}
          <code>/api/TransactionHistories/GetByAccount</code> (account hiện tại,
          bằng token).
        </div>
      </div>
    </div>
  );
}

/* ==== Mobile Card ==== */
function TransactionCardMobile({ t, statusView }) {
  const st = statusView(t.status);

  return (
    <div className="p-4 bg-white space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-slate-800">
            #{t.transactionId}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {t.transactionTime
              ? new Date(t.transactionTime).toLocaleString("vi-VN")
              : "—"}
          </p>
        </div>

        <span
          className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${st.cls}`}
        >
          {st.label}
        </span>
      </div>

      <p className="text-sm text-slate-700 break-words line-clamp-2">
        {t.description || "(Không có mô tả)"}
      </p>

      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-500">Số tiền</span>
        <span className="font-bold text-slate-900">
          {(t.amount ?? 0).toLocaleString("vi-VN")} đ
        </span>
      </div>
    </div>
  );
}

/* ==== Small components ==== */
function Th({ children }) {
  return (
    <th className="text-left font-semibold px-6 py-3 text-xs uppercase tracking-wide text-slate-500 whitespace-nowrap">
      {children}
    </th>
  );
}

function Td({ children, className = "" }) {
  return (
    <td className={`px-6 py-4 text-sm align-top ${className}`}>{children}</td>
  );
}

function StatCard({ title, value, color }) {
  const colorMap = {
    indigo: "from-indigo-500 to-purple-500",
    amber: "from-amber-500 to-orange-500",
    emerald: "from-emerald-500 to-teal-500",
    rose: "from-rose-500 to-pink-500",
  };
  const gradient = colorMap[color] || colorMap.indigo;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-6 hover:shadow-xl transition-all">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-sm text-slate-600 mb-1 break-words">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800 break-words">
            {value}
          </p>
        </div>
        <div
          className={`p-3 sm:p-4 bg-gradient-to-br ${gradient} rounded-2xl shadow-lg shrink-0`}
        >
          <svg
            className="w-6 h-6 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8c-1.657 0-3 .843-3 1.88v4.24C9 15.157 10.343 16 12 16s3-.843 3-1.88v-4.24C15 8.843 13.657 8 12 8z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 12h.01M18 12h.01M4 6h16M4 18h16"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
