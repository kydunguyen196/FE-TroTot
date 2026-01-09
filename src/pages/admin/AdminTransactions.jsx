// src/pages/admin/AdminTransactions.jsx
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { adminGetAllTransactions } from "../../api/transaction";

const fmtVnd = (n) =>
  (Number(n) || 0).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " đ";

export default function AdminTransactions() {
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await adminGetAllTransactions();
        setList(Array.isArray(data) ? data : []);
      } catch (e) {
        const msg = e?.message || "Không tải được danh sách giao dịch.";
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filteredList = useMemo(() => {
    return (list || []).filter((t) => {
      let ok = true;

      if (statusFilter !== "all") {
        const st = Number(statusFilter);
        ok = ok && t.status === st;
      }

      if (accountFilter.trim()) {
        const id = Number(accountFilter.trim());
        if (Number.isFinite(id)) ok = ok && t.accountId === id;
        else ok = false;
      }

      return ok;
    });
  }, [list, statusFilter, accountFilter]);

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
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="p-3 sm:p-4 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl shadow-lg">
          <TransactionIcon />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            Quản lý giao dịch
          </h1>
          <p className="text-slate-600 mt-1 text-sm sm:text-base">
            Xem và theo dõi tất cả giao dịch trong hệ thống.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <FilterIcon />
            </div>
            <h3 className="font-semibold text-slate-800">Bộ lọc</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Lọc theo AccountId
              </label>
              <input
                type="text"
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                placeholder="Nhập AccountId..."
                inputMode="numeric"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Trạng thái
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
              >
                <option value="all">Tất cả</option>
                <option value="0">Pending</option>
                <option value="1">Success</option>
                <option value="2">Failed</option>
              </select>
            </div>

            <div className="sm:col-span-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAccountFilter("");
                  setStatusFilter("all");
                }}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Reset lọc
              </button>
            </div>
          </div>
        </div>

        {/* Filter summary */}
        <div className="px-4 sm:px-6 py-3 bg-white text-xs text-slate-500 flex flex-wrap gap-2">
          <span>
            Tổng:{" "}
            <b className="text-slate-800">{filteredList.length}</b> / {list.length}
          </span>
          {accountFilter.trim() && (
            <span className="px-2 py-0.5 rounded-full bg-slate-100">
              AccountId: {accountFilter.trim()}
            </span>
          )}
          {statusFilter !== "all" && (
            <span className="px-2 py-0.5 rounded-full bg-slate-100">
              Status: {statusView(Number(statusFilter)).label}
            </span>
          )}
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <TransactionIcon small />
            Danh sách giao dịch
          </h3>
          <span className="text-xs sm:text-sm text-slate-600">
            {filteredList.length} giao dịch
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-rose-100 mb-3">
              <XIcon />
            </div>
            <p className="text-rose-600 font-medium">Error: {error}</p>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 mb-3">
              <EmptyIcon />
            </div>
            <p className="text-slate-600">Không có giao dịch nào phù hợp bộ lọc.</p>
          </div>
        ) : (
          <>
            {/* Mobile cards (no horizontal scroll) */}
            <div className="sm:hidden divide-y">
              {filteredList.map((t) => {
                const st = statusView(t.status);
                return (
                  <div key={t.transactionId} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-mono text-emerald-700 font-semibold">
                        #{t.transactionId}
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${st.cls}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
                        {st.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <InfoBox label="AccountId" value={t.accountId ?? "—"} />
                      <InfoBox
                        label="Số tiền"
                        value={fmtVnd(t.amount)}
                        tone="emerald"
                      />
                    </div>

                    <div className="text-sm">
                      <div className="text-xs text-slate-500 mb-1">Mô tả</div>
                      <div className="text-slate-800 break-words">
                        {t.description || "(Không có mô tả)"}
                      </div>
                    </div>

                    <div className="text-xs text-slate-500">
                      {t.transactionTime
                        ? new Date(t.transactionTime).toLocaleString("vi-VN")
                        : "—"}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>ID</Th>
                    <Th>AccountId</Th>
                    <Th className="w-[40%]">Mô tả</Th>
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
                        className="hover:bg-emerald-50/40 transition-colors"
                      >
                        <Td>
                          <span className="font-mono text-emerald-700 font-semibold">
                            #{t.transactionId}
                          </span>
                        </Td>

                        <Td className="whitespace-nowrap">
                          {t.accountId}
                        </Td>

                        <Td>
                          <p className="text-sm text-slate-800 break-words line-clamp-3">
                            {t.description || "(Không có mô tả)"}
                          </p>
                        </Td>

                        <Td className="whitespace-nowrap font-semibold text-slate-800">
                          {fmtVnd(t.amount)}
                        </Td>

                        <Td className="whitespace-nowrap text-xs text-slate-500">
                          {t.transactionTime
                            ? new Date(t.transactionTime).toLocaleString("vi-VN")
                            : "—"}
                        </Td>

                        <Td className="whitespace-nowrap">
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

        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-500">
          Dữ liệu lấy từ API <code>/api/TransactionHistories/GetAll</code> (Admin).
        </div>
      </div>
    </div>
  );
}

/* ========================= tiny ui ========================= */

function Th({ children, className = "" }) {
  return (
    <th
      className={`text-left font-semibold px-6 py-3 text-xs uppercase tracking-wide text-slate-500 whitespace-nowrap ${className}`}
    >
      {children}
    </th>
  );
}

function Td({ children, className = "" }) {
  return (
    <td className={`px-6 py-4 text-sm align-top ${className}`}>
      {children}
    </td>
  );
}

function InfoBox({ label, value, tone }) {
  const cls =
    tone === "emerald"
      ? "bg-emerald-50 border-emerald-100 text-emerald-700"
      : "bg-slate-50 border-slate-200 text-slate-800";
  return (
    <div className={`rounded-xl border p-3 ${cls}`}>
      <div className="text-[11px] opacity-70">{label}</div>
      <div className="font-semibold mt-0.5">{value}</div>
    </div>
  );
}

/* ========================= icons ========================= */

function TransactionIcon({ small }) {
  return (
    <svg
      className={`${small ? "w-5 h-5" : "w-8 h-8"} text-white`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h10M10 6h4" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
      />
    </svg>
  );
}

function XIcon() {
  return (
    <svg className="w-7 h-7 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function EmptyIcon() {
  return (
    <svg className="w-7 h-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h10M10 6h4" />
    </svg>
  );
}
