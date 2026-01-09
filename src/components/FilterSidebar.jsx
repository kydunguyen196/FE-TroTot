// src/components/FilterSidebar.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRecentPublicPosts } from "../api/post";

export default function FilterSidebar({
  keyword,
  minPrice,
  maxPrice,
  priceRange,
  areaRange,
  onChange,
}) {
  const [recent, setRecent] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function loadRecent() {
      setLoadingRecent(true);
      try {
        const list = await getRecentPublicPosts(5);
        if (!ignore) setRecent(list);
      } catch {
        if (!ignore) setRecent([]);
      } finally {
        if (!ignore) setLoadingRecent(false);
      }
    }
    loadRecent();
    return () => {
      ignore = true;
    };
  }, []);

  const priceRanges = [
    { value: "0-1000000", label: "Dưới 1 triệu" },
    { value: "1000000-2000000", label: "Từ 1 - 2 triệu" },
    { value: "2000000-3000000", label: "Từ 2 - 3 triệu" },
    { value: "3000000-5000000", label: "Từ 3 - 5 triệu" },
    { value: "5000000-7000000", label: "Từ 5 - 7 triệu" },
    { value: "7000000-10000000", label: "Từ 7 - 10 triệu" },
    { value: "10000000-15000000", label: "Từ 10 - 15 triệu" },
    { value: "15000000-999999999", label: "Trên 15 triệu" },
  ];

  const areaRanges = [
    { value: "0-20", label: "Dưới 20 m²" },
    { value: "20-30", label: "Từ 20 - 30m²" },
    { value: "30-40", label: "Từ 30 - 40m²" },
    { value: "40-50", label: "Từ 40 - 50m²" },
    { value: "50-60", label: "Từ 50 - 60m²" },
    { value: "60-70", label: "Từ 60 - 70m²" },
    { value: "70-90", label: "Từ 70 - 90m²" },
    { value: "90-999999", label: "Trên 90m²" },
  ];

  const hasActiveFilters = keyword || minPrice || maxPrice || priceRange || areaRange;

  return (
    <aside className="w-full space-y-4">
      {/* Price Range Filter */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-4 py-3">
          <h3 className="text-base font-bold text-white">Xem theo khoảng giá</h3>
        </div>
        <div className="p-4 space-y-2">
          {priceRanges.map((range) => (
            <label
              key={range.value}
              className="flex items-center gap-2 cursor-pointer group hover:bg-slate-50 p-2 rounded-lg -m-2 transition-colors"
            >
              <input
                type="radio"
                name="priceRange"
                value={range.value}
                checked={priceRange === range.value}
                onChange={(e) => onChange({ priceRange: e.target.checked ? e.target.value : "" })}
                className="w-4 h-4 text-blue-600 border-slate-300 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700 group-hover:text-blue-600 transition-colors">
                {range.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Area Range Filter */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-3">
          <h3 className="text-base font-bold text-white">Xem theo diện tích</h3>
        </div>
        <div className="p-4 space-y-2">
          {areaRanges.map((range) => (
            <label
              key={range.value}
              className="flex items-center gap-2 cursor-pointer group hover:bg-slate-50 p-2 rounded-lg -m-2 transition-colors"
            >
              <input
                type="radio"
                name="areaRange"
                value={range.value}
                checked={areaRange === range.value}
                onChange={(e) => onChange({ areaRange: e.target.checked ? e.target.value : "" })}
                className="w-4 h-4 text-emerald-600 border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-sm text-slate-700 group-hover:text-emerald-600 transition-colors">
                {range.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Clear Filters Button */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={() => onChange({ keyword: "", minPrice: "", maxPrice: "", priceRange: "", areaRange: "" })}
          className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Xóa bộ lọc
        </button>
      )}

      {/* Recent Posts */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-4 py-3">
          <h3 className="text-base font-bold text-white">Tin mới đăng</h3>
        </div>
        <div className="p-4">
          {loadingRecent ? (
            <div className="flex justify-center py-6">
              <div className="w-6 h-6 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
            </div>
          ) : recent.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              Chưa có bài đăng mới
            </p>
          ) : (
            <ul className="space-y-3">
              {recent.map((p) => (
                <li key={p.postId}>
                  <Link
                    to={`/posts/${p.postId}`}
                    className="flex gap-3 group hover:bg-slate-50 rounded-lg p-2 -m-2 transition-all"
                  >
                    <div className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden border border-slate-200 group-hover:border-blue-300 transition-colors">
                      {p.thumbnailUrl ? (
                        <img
                          src={p.thumbnailUrl}
                          alt={p.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                          <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 line-clamp-2 group-hover:text-blue-600 transition-colors mb-1">
                        {p.title || "Không tiêu đề"}
                      </p>
                      {typeof p.price === "number" && (
                        <p className="text-sm font-bold text-emerald-600 mb-1">
                          {p.price.toLocaleString("vi-VN")} ₫/tháng
                        </p>
                      )}
                      <p className="text-xs text-slate-500">
                        38 phút trước
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}
