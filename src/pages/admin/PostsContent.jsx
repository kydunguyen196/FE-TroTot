// src/pages/admin/PostsContent.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { adminGetAllPosts } from "../../api/post";

export default function PostsContent() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  const [searchTitle, setSearchTitle] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | 0 | 1 | 2

  useEffect(() => {
    loadAllPosts();
    // eslint-disable-next-line
  }, []);

  async function loadAllPosts() {
    setLoading(true);
    setError("");
    try {
      const allPosts = await adminGetAllPosts();

      const filtered = (allPosts || [])
        .filter((p) => !p.isHidden)
        .sort((a, b) => {
          const da = a.createAt ? new Date(a.createAt) : 0;
          const db = b.createAt ? new Date(b.createAt) : 0;
          return db - da;
        });

      setList(filtered);
    } catch (e) {
      if (e.status !== 404 && e.status !== 0) {
        const msg =
          e?.body?.message ||
          e?.message ||
          "Không tải được danh sách bài đăng.";
        setError(msg);
        toast.error(msg);
      } else {
        setList([]);
      }
    } finally {
      setLoading(false);
    }
  }

  const statusView = (s) => {
    switch (s) {
      case 0:
        return {
          text: "Pending",
          cls: "bg-amber-100 text-amber-700 border-amber-200",
        };
      case 1:
        return {
          text: "Accepted",
          cls: "bg-emerald-100 text-emerald-700 border-emerald-200",
        };
      case 2:
        return {
          text: "Rejected",
          cls: "bg-rose-100 text-rose-700 border-rose-200",
        };
      default:
        return {
          text: String(s ?? ""),
          cls: "bg-slate-100 text-slate-700 border-slate-200",
        };
    }
  };

  // Stats
  const stats = useMemo(() => {
    const s = { total: list.length, pending: 0, accepted: 0, rejected: 0 };
    for (const p of list) {
      if (p.status === 0) s.pending++;
      else if (p.status === 1) s.accepted++;
      else if (p.status === 2) s.rejected++;
    }
    return s;
  }, [list]);

  // Filtered list
  const filteredList = useMemo(() => {
    const kw = searchTitle.trim().toLowerCase();
    const st = statusFilter !== "all" ? Number(statusFilter) : null;

    return list.filter((p) => {
      let ok = true;
      if (kw) ok = ok && (p.title || "").toLowerCase().includes(kw);
      if (st != null) ok = ok && p.status === st;
      return ok;
    });
  }, [list, searchTitle, statusFilter]);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="p-3 sm:p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
            <DocIcon />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Quản lý Bài đăng (Admin)
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Xem và duyệt tất cả bài đăng từ Landlord.
            </p>
          </div>
        </div>

        <button
          onClick={loadAllPosts}
          className="px-3 sm:px-4 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <RefreshIcon />
          Làm mới
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard title="Tổng bài" value={stats.total} tone="indigo" />
        <StatCard title="Pending" value={stats.pending} tone="amber" />
        <StatCard title="Accepted" value={stats.accepted} tone="emerald" />
        <StatCard title="Rejected" value={stats.rejected} tone="rose" />
      </div>

      {/* Filter box */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 rounded-lg">
            <SearchIcon />
          </div>
          <h2 className="text-sm sm:text-base font-semibold text-slate-800">
            Tìm kiếm & lọc
          </h2>
          <span className="ml-auto text-xs text-slate-500">
            {filteredList.length}/{list.length} bài
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <input
            type="text"
            value={searchTitle}
            onChange={(e) => setSearchTitle(e.target.value)}
            className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            placeholder="Tìm theo tiêu đề..."
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent w-full sm:w-56"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="0">Pending</option>
            <option value="1">Accepted</option>
            <option value="2">Rejected</option>
          </select>
        </div>
      </div>

      {/* ===== Content ===== */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <LoadingBlock />
        ) : error && list.length === 0 ? (
          <ErrorBlock message={error} />
        ) : filteredList.length === 0 ? (
          <EmptyBlock />
        ) : (
          <>
            {/* ===== Mobile cards (no horizontal scroll) ===== */}
            <div className="sm:hidden divide-y divide-slate-100">
              {filteredList.map((p) => {
                const st = statusView(p.status);
                const roomsCount = Array.isArray(p.rooms) ? p.rooms.length : 0;
                return (
                  <button
                    key={p.postId}
                    type="button"
                    onClick={() => navigate(`/admin/posts/${p.postId}`)}
                    className="w-full text-left p-4 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-100 to-purple-100 grid place-items-center text-indigo-700 font-semibold shrink-0">
                        #{p.postId}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-slate-800 text-sm line-clamp-2 break-words">
                            {p.title || "(No title)"}
                          </p>
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-semibold border ${st.cls}`}
                          >
                            {st.text}
                          </span>
                        </div>

                        {p.description && (
                          <p className="text-[11px] text-slate-500 line-clamp-2 break-words">
                            {p.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 pt-1">
                          <span>
                            Landlord:{" "}
                            <b className="text-slate-800">
                              {p.accountName || "—"}
                            </b>
                          </span>
                          {p.price != null && (
                            <span className="font-semibold text-emerald-700">
                              {Number(p.price).toLocaleString("vi-VN")} đ
                            </span>
                          )}
                          <span>{roomsCount} phòng</span>
                        </div>

                        <div className="text-[10px] text-slate-400 pt-1">
                          {p.createAt
                            ? new Date(p.createAt).toLocaleString("vi-VN")
                            : "—"}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* ===== Desktop table ===== */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>ID</Th>
                    <Th>Tiêu đề</Th>
                    <Th className="hidden md:table-cell">Landlord</Th>
                    <Th className="hidden lg:table-cell">Giá (min)</Th>
                    <Th className="hidden lg:table-cell">Rooms</Th>
                    <Th>Trạng thái</Th>
                    <Th className="hidden xl:table-cell">Created At</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredList.map((p) => {
                    const st = statusView(p.status);
                    const roomsCount = Array.isArray(p.rooms) ? p.rooms.length : 0;

                    return (
                      <tr
                        key={p.postId}
                        className="hover:bg-indigo-50/40 transition-colors cursor-pointer"
                        onClick={() => navigate(`/admin/posts/${p.postId}`)}
                      >
                        <Td>
                          <span className="font-mono text-indigo-600 font-semibold">
                            #{p.postId}
                          </span>
                        </Td>

                        <Td>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-800 truncate max-w-[360px]">
                              {p.title || "(No title)"}
                            </p>
                            {p.description && (
                              <p className="text-xs text-slate-500 mt-1 line-clamp-1 max-w-[420px]">
                                {p.description}
                              </p>
                            )}
                          </div>
                        </Td>

                        <Td className="hidden md:table-cell">
                          <span className="text-slate-700">
                            {p.accountName || "—"}
                          </span>
                        </Td>

                        <Td className="hidden lg:table-cell">
                          {p.price != null ? (
                            <span className="font-semibold text-slate-800">
                              {Number(p.price).toLocaleString("vi-VN")} đ
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </Td>

                        <Td className="hidden lg:table-cell">
                          <span className="text-slate-700">{roomsCount}</span>
                        </Td>

                        <Td>
                          <span
                            className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border ${st.cls}`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
                            {st.text}
                          </span>
                        </Td>

                        <Td className="hidden xl:table-cell">
                          <span className="text-xs text-slate-500 whitespace-nowrap">
                            {p.createAt
                              ? new Date(p.createAt).toLocaleDateString("vi-VN")
                              : "—"}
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
    </div>
  );
}

/* ========================= small UI ========================= */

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
    <td className={`px-6 py-4 text-sm align-top ${className}`}>{children}</td>
  );
}

function StatCard({ title, value, tone = "indigo" }) {
  const toneMap = {
    indigo: "from-indigo-500 to-purple-500",
    amber: "from-amber-500 to-orange-500",
    emerald: "from-emerald-500 to-teal-500",
    rose: "from-rose-500 to-pink-500",
  };
  const grad = toneMap[tone] || toneMap.indigo;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex items-center justify-between min-h-[88px]">
      <div>
        <p className="text-xs sm:text-sm text-slate-500">{title}</p>
        <p className="mt-1 text-xl sm:text-2xl font-bold text-slate-900">
          {value}
        </p>
      </div>
      <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${grad} shadow`} />
    </div>
  );
}

function LoadingBlock() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
    </div>
  );
}

function ErrorBlock({ message }) {
  return (
    <div className="p-8 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-rose-100 mb-3">
        <XIcon />
      </div>
      <p className="text-rose-600 font-medium text-sm sm:text-base">
        Error: {message}
      </p>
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
        Không có bài đăng nào phù hợp bộ lọc.
      </p>
    </div>
  );
}

/* ========================= icons ========================= */

function DocIcon() {
  return (
    <svg className="w-6 h-6 sm:w-8 sm:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M7 8h10M7 12h6m-2 8h-4a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v7" />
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

function SearchIcon() {
  return (
    <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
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
