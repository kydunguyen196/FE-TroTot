// src/pages/admin/ServiceAccountsContent.jsx
import { useEffect, useMemo, useState } from "react";
import { listAccountsCurrentServices } from "../../api/service";

export default function ServiceAccountsContent() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, []);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listAccountsCurrentServices();
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || "Không tải được dữ liệu");
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const normalizedRows = useMemo(() => {
    return (rows || []).map((row, idx) => {
      const accountName =
        row?.accountName ||
        row?.AccountName ||
        row?.email ||
        row?.Email ||
        (row?.accountId || row?.AccountId ? `#${row?.accountId || row?.AccountId}` : `#${idx + 1}`);

      const packageName =
        row?.serviceName ||
        row?.ServiceName ||
        row?.packageName ||
        row?.PackageName ||
        "-";

      const expire =
        row?.expireDate ||
        row?.ExpireDate ||
        row?.expiredAt ||
        row?.ExpiredAt ||
        row?.endDate ||
        row?.EndDate ||
        null;

      const remain =
        row?.remainingPosts ??
        row?.RemainingPosts ??
        row?.remainPosts ??
        row?.RemainPosts ??
        row?.remain ??
        "-";

      const status =
        row?.status ??
        row?.Status ??
        row?.packageStatus ??
        row?.PackageStatus ??
        null;

      return {
        raw: row,
        key: row?.serviceAccountId || row?.ServiceAccountId || `${accountName}-${idx}`,
        accountName,
        packageName,
        expire,
        remain,
        status,
      };
    });
  }, [rows]);

  const statusBadge = (st) => {
    if (st == null || st === "") {
      return (
        <span className="text-slate-500 text-xs">—</span>
      );
    }
    // nếu status là boolean hoặc number thì vẫn stringify
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        {String(st)}
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow">
            <ShieldIcon />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              Tài khoản dịch vụ
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Danh sách gói dịch vụ hiện tại của các tài khoản
            </p>
          </div>
        </div>

        <button
          onClick={load}
          className="px-3 sm:px-4 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <RefreshIcon />
          Làm mới
        </button>
      </div>

      {/* Content box */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock message={error} onRetry={load} />
        ) : normalizedRows.length === 0 ? (
          <EmptyBlock />
        ) : (
          <>
            {/* ===== Mobile cards ===== */}
            <div className="sm:hidden divide-y divide-slate-100">
              {normalizedRows.map((r) => (
                <div key={r.key} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 break-words">
                        {r.accountName}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 break-words">
                        Gói: <span className="font-medium text-slate-700">{r.packageName}</span>
                      </p>
                    </div>
                    {statusBadge(r.status)}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                    <div className="bg-slate-50 rounded-lg p-2">
                      <p className="text-slate-400">Hết hạn</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {r.expire ? new Date(r.expire).toLocaleDateString("vi-VN") : "—"}
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2">
                      <p className="text-slate-400">Bài còn lại</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {r.remain ?? "—"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* ===== Desktop table ===== */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Account</Th>
                    <Th>Gói</Th>
                    <Th>Hết hạn</Th>
                    <Th>Bài còn lại</Th>
                    <Th>Trạng thái</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {normalizedRows.map((r) => (
                    <tr key={r.key} className="hover:bg-slate-50/60">
                      <Td className="font-medium text-slate-800">
                        {r.accountName}
                      </Td>
                      <Td className="text-slate-700">{r.packageName}</Td>
                      <Td className="text-slate-700 whitespace-nowrap">
                        {r.expire ? new Date(r.expire).toLocaleDateString("vi-VN") : "—"}
                      </Td>
                      <Td className="text-slate-700">{r.remain ?? "—"}</Td>
                      <Td>{statusBadge(r.status)}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* -------- small UI -------- */
function Th({ children }) {
  return (
    <th className="text-left font-semibold px-6 py-3 text-xs uppercase tracking-wide text-slate-500 whitespace-nowrap">
      {children}
    </th>
  );
}
function Td({ children, className = "" }) {
  return <td className={`px-6 py-3 ${className}`}>{children}</td>;
}

function LoadingBlock() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
    </div>
  );
}
function ErrorBlock({ message, onRetry }) {
  return (
    <div className="p-6 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-rose-100 mb-3">
        <XIcon />
      </div>
      <p className="text-rose-600 font-medium text-sm sm:text-base">
        {message}
      </p>
      <button
        onClick={onRetry}
        className="mt-3 px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
      >
        Thử lại
      </button>
    </div>
  );
}
function EmptyBlock() {
  return (
    <div className="p-8 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 mb-3">
        <BoxIcon />
      </div>
      <p className="text-slate-600 text-sm sm:text-base">
        Chưa có dữ liệu hiển thị.
      </p>
    </div>
  );
}

/* -------- icons -------- */
function ShieldIcon() {
  return (
    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}
function RefreshIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M4 4v5h.582M20 20v-5h-.581M5.5 9A7.5 7.5 0 0119 9M5 15a7.5 7.5 0 0013.5 0" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg className="w-7 h-7 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function BoxIcon() {
  return (
    <svg className="w-7 h-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293H9.828a1 1 0 01-.707-.293L6.707 13.293A1 1 0 006 13H4" />
    </svg>
  );
}
