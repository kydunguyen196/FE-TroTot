// src/pages/landlord/LandlordDashboard.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { getMyProperties } from "../../api/property";
import { getMyPosts } from "../../api/post";

export default function LandlordDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [propertyCount, setPropertyCount] = useState(0);
  const [postStats, setPostStats] = useState({
    total: 0,
    pending: 0,
    accepted: 0,
    rejected: 0,
  });

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError("");
      try {
        const [propsRes, postsRes] = await Promise.all([
          getMyProperties({ page: 1, pageSize: 100 }),
          getMyPosts(),
        ]);

        // ✅ normalize properties response: array | {data,totalItems}
        const propsArr = Array.isArray(propsRes)
          ? propsRes
          : Array.isArray(propsRes?.data)
            ? propsRes.data
            : [];
        const totalProps =
          propsRes?.totalItems ??
          propsRes?.TotalItems ??
          propsRes?.total ??
          propsArr.length;

        setPropertyCount(Number(totalProps) || propsArr.length);

        const postsArr = Array.isArray(postsRes)
          ? postsRes
          : Array.isArray(postsRes?.data)
            ? postsRes.data
            : [];

        const stats = {
          total: postsArr.length,
          pending: 0,
          accepted: 0,
          rejected: 0,
        };
        for (const p of postsArr) {
          if (p.status === 0) stats.pending += 1;
          else if (p.status === 1) stats.accepted += 1;
          else if (p.status === 2) stats.rejected += 1;
        }
        setPostStats(stats);
      } catch (e) {
        const msg = e?.message || "Failed to load landlord dashboard.";
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="p-3 sm:p-4 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl shadow-lg">
            <svg
              className="w-6 h-6 sm:w-8 sm:h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0h6"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              Bảng điều khiển chủ nhà
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Tổng quan nhanh về nhà trọ và bài đăng của bạn.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
          <Link
            to="/landlord/properties"
            className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm text-center"
          >
            Quản lý Nhà trọ
          </Link>
          <Link
            to="/landlord/posts"
            className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl text-xs sm:text-sm font-medium hover:from-indigo-700 hover:to-purple-700 shadow-lg text-center"
          >
            Quản lý Bài đăng
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14">
          <div className="animate-spin rounded-full h-11 w-11 border-b-2 border-emerald-500"></div>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
  <StatCard
    title="Số nhà trọ"
    value={propertyCount}
    subtitle="Tất cả nhà trọ bạn sở hữu"
    color="emerald"
  />
  <StatCard
    title="Tổng bài đăng"
    value={postStats.total}
    subtitle="Tất cả bài đăng đã tạo"
    color="indigo"
  />
  <StatCard
    title="Số bài chờ duyệt"
    value={postStats.pending}
    subtitle="Đang chờ duyệt"
    color="amber"
  />
  <StatCard
    title="Số bài đã duyệt"
    value={postStats.accepted}
    subtitle="Đã duyệt"
    color="blue"
  />
  <StatCard
    title="Số bài từ chối"
    value={postStats.rejected}
    subtitle="Bị từ chối"
    color="rose"
  />
</div>

          {/* Quick panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Panel: Properties */}
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h2 className="font-semibold text-slate-800 flex items-center gap-2 text-sm sm:text-base">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Danh mục nhà trọ
                </h2>
                <Link
                  to="/landlord/properties"
                  className="text-xs sm:text-sm text-indigo-600 hover:underline"
                >
                  Xem tất cả
                </Link>
              </div>
              <div className="px-4 sm:px-6 py-4 sm:py-5 text-sm text-slate-600 space-y-2">
                <p>
                  Bạn hiện có{" "}
                  <span className="font-semibold text-slate-900">
                    {propertyCount}
                  </span>{" "}
                  nhà trọ.
                </p>
                <p className="text-xs text-slate-500">
                  Gợi ý: Tạo nhà trọ và phòng trước, sau đó dùng chúng để gắn
                  vào bài đăng.
                </p>
              </div>
            </div>

            {/* Panel: Posts */}
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h2 className="font-semibold text-slate-800 flex items-center gap-2 text-sm sm:text-base">
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                  Bài đăng
                </h2>
                <Link
                  to="/landlord/posts"
                  className="text-xs sm:text-sm text-indigo-600 hover:underline"
                >
                  Quản lý bài đăng
                </Link>
              </div>
              <div className="px-4 sm:px-6 py-4 sm:py-5 text-sm text-slate-600 space-y-2">
                <p>
                  Bạn có{" "}
                  <span className="font-semibold text-slate-900">
                    {postStats.total}
                  </span>{" "}
                  bài đăng, trong đó{" "}
                  <span className="font-semibold text-amber-600">
                    {postStats.pending} chờ duyệt
                  </span>{" "}
                  •{" "}
                  <span className="font-semibold text-emerald-600">
                    {postStats.accepted} đã duyệt
                  </span>{" "}
                  •{" "}
                  <span className="font-semibold text-rose-600">
                    {postStats.rejected} từ chối
                  </span>
                  .
                </p>
                <p className="text-xs text-slate-500">
                  Bài đăng chờ duyệt sẽ cần Quản trị viên duyệt trước khi hiển thị công
                  khai cho Người thuê.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ title, value, subtitle, color = "indigo" }) {
  const colorMap = {
    emerald: "from-emerald-500 to-teal-500",
    indigo: "from-indigo-500 to-purple-500",
    amber: "from-amber-500 to-orange-500",
    blue: "from-sky-500 to-blue-500",
    rose: "from-rose-500 to-pink-500",
  };
  const gradient = colorMap[color] || colorMap.indigo;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-5 flex items-center justify-between">
      <div>
        <p className="text-xs sm:text-sm text-slate-500">{title}</p>
        <p className="mt-1 text-xl sm:text-2xl font-bold text-slate-900">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1 text-[10px] sm:text-xs text-slate-500 leading-snug">
            {subtitle}
          </p>
        )}
      </div>
      <div
        className={`p-3 rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-md`}
      >
        <svg
          className="w-5 h-5 sm:w-6 sm:h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 7H7v10h10v-6m-4-4l4 4m0-4v4h-4"
          />
        </svg>
      </div>
    </div>
  );
}
