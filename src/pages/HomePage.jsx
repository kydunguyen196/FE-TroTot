// src/pages/HomePage.jsx
import { useEffect, useRef, useState, useMemo } from "react";
import { getAllPosts } from "../api/post";
import { listCities, listCommunesByCity } from "../api/property";
import FilterSidebar from "../components/FilterSidebar";
import PostCard from "../components/PostCard";

/* ==== Các khoảng giá / diện tích dùng chung cho sidebar + modal ==== */
const PRICE_RANGES = [
  { value: "0-1000000", label: "Dưới 1 triệu" },
  { value: "1000000-2000000", label: "Từ 1 - 2 triệu" },
  { value: "2000000-3000000", label: "Từ 2 - 3 triệu" },
  { value: "3000000-5000000", label: "Từ 3 - 5 triệu" },
  { value: "5000000-7000000", label: "Từ 5 - 7 triệu" },
  { value: "7000000-10000000", label: "Từ 7 - 10 triệu" },
  { value: "10000000-15000000", label: "Từ 10 - 15 triệu" },
  { value: "15000000-999999999", label: "Trên 15 triệu" },
];

const AREA_RANGES = [
  { value: "0-20", label: "Dưới 20 m²" },
  { value: "20-30", label: "Từ 20 - 30m²" },
  { value: "30-40", label: "Từ 30 - 40m²" },
  { value: "40-50", label: "Từ 40 - 50m²" },
  { value: "50-60", label: "Từ 50 - 60m²" },
  { value: "60-70", label: "Từ 60 - 70m²" },
  { value: "70-90", label: "Từ 70 - 90m²" },
  { value: "90-999999", label: "Trên 90m²" },
];

export default function HomePage() {
  const [filters, setFilters] = useState({
    keyword: "",
    minPrice: "",
    maxPrice: "",
    priceRange: "",
    areaRange: "",
    cityName: "",
    cityId: null,
    communeId: null,
  });

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [sortBy, setSortBy] = useState("newest"); // newest, suggested, hasVideo

  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");

  const [allCities, setAllCities] = useState([]);
  const [allCommunes, setAllCommunes] = useState([]);
  const [showCityModal, setShowCityModal] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const cityModalRef = useRef(null);

  // NEW: modal bộ lọc kiểu phongtro123
  const [showFilterModal, setShowFilterModal] = useState(false);

  const backendDownRef = useRef(false);
  const lastErrorTimeRef = useRef(0);

  // chống race-condition load nhiều lần
  const reqIdRef = useRef(0);

  const quickCities = [
    { id: "hcm", label: "Hồ Chí Minh", hint: "Phòng trọ HCM" },
    { id: "hn", label: "Hà Nội", hint: "Phòng trọ Hà Nội" },
    { id: "dn", label: "Đà Nẵng", hint: "Phòng trọ Đà Nẵng" },
    { id: "bd", label: "Bình Dương", hint: "Phòng trọ Bình Dương" },
  ];

  // ---- Load cities on mount
  useEffect(() => {
    (async () => {
      try {
        const cities = await listCities();
        setAllCities(cities || []);
      } catch {
        setAllCities([
          { cityId: 1, cityName: "Hồ Chí Minh" },
          { cityId: 2, cityName: "Hà Nội" },
          { cityId: 3, cityName: "Đà Nẵng" },
          { cityId: 4, cityName: "Bình Dương" },
          { cityId: 5, cityName: "Cần Thơ" },
        ]);
      }
    })();
  }, []);

  // ---- Load communes when cityId changes
  useEffect(() => {
    (async () => {
      if (!filters.cityId) {
        setAllCommunes([]);
        return;
      }
      try {
        const communes = await listCommunesByCity(filters.cityId);
        setAllCommunes(communes || []);
      } catch {
        setAllCommunes([]);
      }
    })();
  }, [filters.cityId]);

  // ---- Close city modal when click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (cityModalRef.current && !cityModalRef.current.contains(e.target)) {
        setShowCityModal(false);
      }
    }
    if (showCityModal) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showCityModal]);

  // ---- Debounce keyword
  useEffect(() => {
    const t = setTimeout(() => load(), filters.keyword ? 500 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.keyword]);

  // ---- Immediate load for other filters
  useEffect(() => {
    if (!filters.keyword) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.minPrice,
    filters.maxPrice,
    filters.priceRange,
    filters.areaRange,
    filters.cityId,
    filters.communeId,
    page,
    sortBy,
  ]);

  // ✅ đổi sort => về trang 1
  useEffect(() => setPage(1), [sortBy]);

  async function load() {
    if (backendDownRef.current) {
      const dt = Date.now() - lastErrorTimeRef.current;
      if (dt < 5000) return;
      backendDownRef.current = false;
    }

    const reqId = ++reqIdRef.current;

    setLoading(true);
    setError("");

    try {
      let minPrice = filters.minPrice;
      let maxPrice = filters.maxPrice;

      if (filters.priceRange) {
        const [min, max] = filters.priceRange.split("-").map(Number);
        if (!isNaN(min)) minPrice = min;
        if (!isNaN(max)) maxPrice = max;
      }

      let minArea, maxArea;
      if (filters.areaRange) {
        const [minA, maxA] = filters.areaRange.split("-").map(Number);
        if (!isNaN(minA)) minArea = minA;
        if (!isNaN(maxA)) maxArea = maxA;
      }

      const { items } = await getAllPosts({
        page: 1,
        pageSize: 100000,
        keyword: filters.keyword.trim() || undefined,
        minPrice: minPrice !== "" ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== "" ? Number(maxPrice) : undefined,
        minArea,
        maxArea,
        cityId: filters.cityId || undefined,
        communeId: filters.communeId || undefined,

        status: 1,
        isHidden: false,
      });

      if (reqId !== reqIdRef.current) return;

      backendDownRef.current = false;

      let filteredItems = items;

      if (!filters.cityId && filters.cityName) {
        const cityLower = filters.cityName.toLowerCase();
        filteredItems = filteredItems.filter((post) => {
          const rooms = Array.isArray(post.rooms) ? post.rooms : [];
          const mainRoom = rooms[0] || null;
          const address = mainRoom
            ? [mainRoom.propertyName, mainRoom.propertyStreet]
                .filter(Boolean)
                .join(" ")
            : post.address || "";
          return address.toLowerCase().includes(cityLower);
        });
      }

      filteredItems = sortPosts(filteredItems, sortBy);

      const totalFiltered = filteredItems.length;
      setTotal(totalFiltered);

      const start = (page - 1) * pageSize;
      const pagedItems = filteredItems.slice(start, start + pageSize);

      setPosts(pagedItems);
    } catch (e) {
      const isConnectionError =
        e?.status === 0 ||
        e?.message?.includes("ECONNREFUSED") ||
        e?.message?.includes("NetworkError") ||
        e?.message?.includes("Failed to fetch");

      if (isConnectionError) {
        backendDownRef.current = true;
        lastErrorTimeRef.current = Date.now();
        setError(
          "Không thể kết nối đến server. Vui lòng kiểm tra mạng hoặc backend đang chạy."
        );
      } else {
        setError(e?.message || "Không tải được danh sách bài đăng.");
      }
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }

  function sortPosts(list, mode) {
    const arr = [...(list || [])];

    if (mode === "newest") {
      return arr.sort((a, b) => {
        const da = new Date(a.publishDate || a.createAt || 0).getTime();
        const db = new Date(b.publishDate || b.createAt || 0).getTime();
        return db - da;
      });
    }

    if (mode === "hasVideo") {
      return arr.sort((a, b) => {
        const av = a.rooms?.some((r) =>
          (r.images || []).some((i) =>
            /\.(mp4|mov|avi|mkv|webm)$/i.test(i.imageUrl)
          )
        );
        const bv = b.rooms?.some((r) =>
          (r.images || []).some((i) =>
            /\.(mp4|mov|avi|mkv|webm)$/i.test(i.imageUrl)
          )
        );
        return Number(bv) - Number(av);
      });
    }

    if (mode === "suggested") {
      return arr.sort((a, b) => {
        const ap = a.price ?? 1e18;
        const bp = b.price ?? 1e18;
        if (ap !== bp) return ap - bp;
        const aa = a.rooms?.[0]?.amenities?.length ?? 0;
        const ba = b.rooms?.[0]?.amenities?.length ?? 0;
        return ba - aa;
      });
    }

    return arr;
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function handleFilterChange(partial) {
    setFilters((prev) => ({ ...prev, ...partial }));
    setPage(1);
  }

  const activeCityQuick = useMemo(
    () => quickCities.find((c) => c.label === filters.cityName),
    [filters.cityName]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* ===== HERO / SEARCH (compact) ===== */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Tìm phòng trọ nhanh, dễ và chính xác
              </h1>
              <p className="text-slate-600 mt-1 text-sm">
                Có <b>{total.toLocaleString("vi-VN")}</b> tin đăng đang hiển thị
              </p>
            </div>

            <div className="w-full lg:w-[460px]">
              <label className="text-[11px] font-semibold text-slate-500">
                Tìm theo tên phòng, địa chỉ...
              </label>
              <div className="mt-1 flex gap-2">
                {/* ô tìm kiếm */}
                <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-indigo-500">
                  <SearchIcon />
                  <input
                    value={filters.keyword}
                    onChange={(e) =>
                      handleFilterChange({ keyword: e.target.value })
                    }
                    placeholder="Ví dụ: Hoàng Hoa Thám, Bình Thạnh..."
                    className="w-full bg-transparent outline-none text-sm"
                  />
                  {filters.keyword && (
                    <button
                      type="button"
                      onClick={() => handleFilterChange({ keyword: "" })}
                      className="text-xs px-2 py-1 rounded-lg hover:bg-slate-200 whitespace-nowrap"
                    >
                      Xóa
                    </button>
                  )}
                </div>

                {/* nút bộ lọc (desktop) */}
                <button
                  type="button"
                  onClick={() => setShowFilterModal(true)}
                  className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:border-indigo-500 hover:text-indigo-600 transition"
                >
                  <FilterIcon />
                  <span>Bộ lọc</span>
                </button>
              </div>

              {/* nút bộ lọc cho mobile */}
              <button
                type="button"
                onClick={() => setShowFilterModal(true)}
                className="mt-2 inline-flex sm:hidden items-center justify-center gap-2 w-full px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:border-indigo-500 hover:text-indigo-600 transition"
              >
                <FilterIcon />
                <span>Bộ lọc</span>
              </button>
            </div>
          </div>

          <div className="my-4 h-px bg-slate-100" />

          {/* phần khu vực + city modal giữ nguyên */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <LocationIcon />
              <span className="text-sm font-semibold text-slate-700">
                Khu vực phổ biến
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {quickCities.map((city) => {
                const active = filters.cityName === city.label;
                return (
                  <button
                    key={city.id}
                    onClick={() => {
                      if (active) {
                        handleFilterChange({
                          cityName: "",
                          cityId: null,
                          communeId: null,
                        });
                        return;
                      }
                      const found = allCities.find(
                        (c) => c.cityName === city.label
                      );
                      handleFilterChange({
                        cityName: city.label,
                        cityId: found?.cityId ?? null,
                        communeId: null,
                      });
                    }}
                    className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                      active
                        ? "bg-indigo-600 text-white border-indigo-600 shadow"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {city.hint}
                  </button>
                );
              })}

              <div className="relative" ref={cityModalRef}>
                <button
                  onClick={() => setShowCityModal((v) => !v)}
                  className={`px-4 py-2 rounded-full text-sm font-medium border transition-all flex items-center gap-1 ${
                    filters.cityName && !activeCityQuick
                      ? "bg-indigo-600 text-white border-indigo-600 shadow"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {filters.cityName && !activeCityQuick
                    ? `Phòng trọ ${filters.cityName}`
                    : "Tất cả tỉnh thành"}
                  <span className="text-xs">▾</span>
                </button>

                {showCityModal && (
                  <div className="absolute z-50 mt-2 w-[320px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                    <div className="p-3 border-b border-slate-200 bg-slate-50">
                      <input
                        value={citySearch}
                        onChange={(e) => setCitySearch(e.target.value)}
                        placeholder="Tìm tỉnh thành..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="max-h-72 overflow-y-auto">
                      <button
                        onClick={() => {
                          handleFilterChange({
                            cityName: "",
                            cityId: null,
                            communeId: null,
                          });
                          setShowCityModal(false);
                          setCitySearch("");
                        }}
                        className={`w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 ${
                          !filters.cityName
                            ? "bg-indigo-50 text-indigo-700 font-semibold"
                            : ""
                        }`}
                      >
                        Tất cả tỉnh thành
                      </button>

                      {allCities
                        .filter((c) =>
                          c.cityName
                            ?.toLowerCase()
                            .includes(citySearch.toLowerCase())
                        )
                        .map((c) => {
                          const selected = filters.cityId === c.cityId;
                          return (
                            <button
                              key={c.cityId}
                              onClick={() => {
                                handleFilterChange({
                                  cityName: c.cityName,
                                  cityId: c.cityId,
                                  communeId: null,
                                });
                                setShowCityModal(false);
                                setCitySearch("");
                              }}
                              className={`w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 ${
                                selected
                                  ? "bg-indigo-50 text-indigo-700 font-semibold"
                                  : "text-slate-700"
                              }`}
                            >
                              Phòng trọ {c.cityName}
                            </button>
                          );
                        })}

                      {allCities.length === 0 && (
                        <div className="px-4 py-3 text-sm text-slate-500">
                          Không có dữ liệu tỉnh thành.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {filters.cityId && allCommunes.length > 0 && (
                <select
                  value={filters.communeId || ""}
                  onChange={(e) =>
                    handleFilterChange({
                      communeId: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="px-3 py-2 rounded-full text-sm font-medium border border-slate-200 bg-white hover:bg-slate-50"
                >
                  <option value="">Tất cả quận/huyện</option>
                  {allCommunes.map((cm) => (
                    <option key={cm.communeId} value={cm.communeId}>
                      {cm.communeName}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-slate-500">Sắp xếp:</span>
            <SortPill
              active={sortBy === "suggested"}
              onClick={() => setSortBy("suggested")}
              label="Đề xuất"
            />
            <SortPill
              active={sortBy === "newest"}
              onClick={() => setSortBy("newest")}
              label="Mới nhất"
            />
            <SortPill
              active={sortBy === "hasVideo"}
              onClick={() => setSortBy("hasVideo")}
              label="Có video"
            />
          </div>
        </section>

        {/* ===== MAIN GRID ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
          <main className="space-y-4 min-w-0">
            {loading ? (
              <LoadingState />
            ) : error ? (
              <ErrorState onRetry={load} error={error} />
            ) : posts.length === 0 ? (
              <EmptyState
                onReset={() =>
                  handleFilterChange({
                    keyword: "",
                    minPrice: "",
                    maxPrice: "",
                    priceRange: "",
                    areaRange: "",
                    cityName: "",
                    cityId: null,
                    communeId: null,
                  })
                }
              />
            ) : (
              <>
                <div className="space-y-4">
                  {posts.map((p) => (
                    <PostCard key={p.postId} post={p} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onChange={setPage}
                  />
                )}
              </>
            )}
          </main>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <FilterSidebar
                keyword={filters.keyword}
                minPrice={filters.minPrice}
                maxPrice={filters.maxPrice}
                priceRange={filters.priceRange}
                areaRange={filters.areaRange}
                onChange={handleFilterChange}
              />

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 text-sm text-slate-700">
                <p className="font-semibold mb-1">Mẹo tìm nhanh</p>
                <ul className="list-disc ml-5 space-y-1 text-slate-600">
                  <li>Dùng từ khóa quận/hẻm/đường để lọc tốt hơn.</li>
                  <li>Chọn “Có video” để xem phòng thật.</li>
                  <li>Giảm min/max giá để tránh bị lọc quá ít bài.</li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* ===== MODAL BỘ LỌC kiểu phongtro123 ===== */}
      <FilterModal
        open={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        filters={filters}
        onChange={handleFilterChange}
        allCities={allCities}
        allCommunes={allCommunes}
      />

      {/* Floating buttons */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-30">
        <button className="w-12 h-12 rounded-full bg-indigo-600 text-white shadow-lg hover:bg-indigo-700 transition-all grid place-items-center">
          <ChatIcon />
        </button>
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="w-12 h-12 rounded-full bg-slate-700 text-white shadow-lg hover:bg-slate-800 transition-all grid place-items-center"
          title="Lên đầu trang"
        >
          <UpIcon />
        </button>
      </div>
    </div>
  );
}

/* ===== Modal Bộ Lọc ===== */
function FilterModal({ open, onClose, filters, onChange, allCities, allCommunes }) {
  if (!open) return null;

  const handlePriceClick = (value) => {
    const active = filters.priceRange === value;
    onChange({
      priceRange: active ? "" : value,
      minPrice: "",
      maxPrice: "",
    });
  };

  const handleAreaClick = (value) => {
    const active = filters.areaRange === value;
    onChange({
      areaRange: active ? "" : value,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      ></div>

      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-3xl mx-4 md:mx-0 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">Bộ lọc</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 grid place-items-center text-slate-600"
          >
            <svg
              className="w-5 h-5"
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
          </button>
        </div>

        <div className="px-6 py-5 space-y-6 text-sm">
          
          {/* Lọc theo khu vực */}
          <div>
            <p className="font-semibold text-slate-800 mb-3">
              Lọc theo khu vực
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-500">
                  Tỉnh thành
                </span>
                <select
                  value={filters.cityId || ""}
                  onChange={(e) => {
                    const cityId = e.target.value ? Number(e.target.value) : null;
                    const cityName = cityId
                      ? allCities.find((c) => c.cityId === cityId)?.cityName || ""
                      : "";
                    onChange({
                      cityId,
                      cityName,
                      communeId: null,
                    });
                  }}
                  className="w-full px-3 py-2.5 rounded-2xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="">Toàn quốc</option>
                  {allCities.map((c) => (
                    <option key={c.cityId} value={c.cityId}>
                      {c.cityName}
                    </option>
                  ))}
                </select>
              </div>

              

              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-500">
                  Phường xã
                </span>
                <select
                  value={filters.communeId || ""}
                  onChange={(e) =>
                    onChange({
                      communeId: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-2xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  disabled={!filters.cityId || allCommunes.length === 0}
                >
                  <option value="">Tất cả</option>
                  {allCommunes.map((cm) => (
                    <option key={cm.communeId} value={cm.communeId}>
                      {cm.communeName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Khoảng giá */}
          <div>
            <p className="font-semibold text-slate-800 mb-3">Khoảng giá</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    priceRange: "",
                    minPrice: "",
                    maxPrice: "",
                  })
                }
                className={`px-3.5 py-1.5 rounded-2xl border text-xs sm:text-sm font-medium ${
                  !filters.priceRange
                    ? "bg-orange-50 border-orange-500 text-orange-600"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Tất cả
              </button>
              {PRICE_RANGES.map((r) => {
                const active = filters.priceRange === r.value;
                return (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => handlePriceClick(r.value)}
                    className={`px-3.5 py-1.5 rounded-2xl border text-xs sm:text-sm font-medium ${
                      active
                        ? "bg-orange-50 border-orange-500 text-orange-600"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Khoảng diện tích */}
          <div>
            <p className="font-semibold text-slate-800 mb-3">Khoảng diện tích</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    areaRange: "",
                  })
                }
                className={`px-3.5 py-1.5 rounded-2xl border text-xs sm:text-sm font-medium ${
                  !filters.areaRange
                    ? "bg-orange-50 border-orange-500 text-orange-600"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Tất cả
              </button>
              {AREA_RANGES.map((r) => {
                const active = filters.areaRange === r.value;
                return (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => handleAreaClick(r.value)}
                    className={`px-3.5 py-1.5 rounded-2xl border text-xs sm:text-sm font-medium ${
                      active
                        ? "bg-orange-50 border-orange-500 text-orange-600"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* nút áp dụng kiểu cam dưới cùng */}
        <div className="px-6 pb-5 pt-3 border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-2xl bg-[#ff6b00] text-white font-semibold text-sm hover:bg-[#ff5500] transition"
          >
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===== Small UI bits ===== */

function SortPill({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
        active
          ? "bg-slate-900 text-white border-slate-900 shadow"
          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
      }`}
    >
      {label}
    </button>
  );
}

function LoadingState() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
      <div className="mx-auto w-14 h-14 rounded-full border-4 border-slate-200 border-t-indigo-600 animate-spin" />
      <p className="mt-5 text-slate-600 font-medium">
        Đang tải danh sách phòng trọ...
      </p>
    </div>
  );
}

function ErrorState({ error, onRetry }) {
  return (
    <div className="bg-white rounded-2xl border border-rose-200 shadow-sm p-10 text-center">
      <div className="w-16 h-16 mx-auto rounded-full bg-rose-100 grid place-items-center">
        <WarningIcon />
      </div>
      <h3 className="mt-3 text-lg font-bold text-slate-900">Có lỗi xảy ra</h3>
      <p className="mt-1 text-slate-600 text-sm">{error}</p>
      <button
        onClick={onRetry}
        className="mt-5 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg transition"
      >
        Thử lại
      </button>
    </div>
  );
}

function EmptyState({ onReset }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
      <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 grid place-items-center">
        <SearchIcon />
      </div>
      <h3 className="mt-3 text-lg font-bold text-slate-900">
        Không tìm thấy bài đăng
      </h3>
      <p className="mt-1 text-slate-600 text-sm">
        Hãy thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.
      </p>
      <button
        onClick={onReset}
        className="mt-5 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold shadow-lg transition"
      >
        Xóa bộ lọc
      </button>
    </div>
  );
}

function Pagination({ page, totalPages, onChange }) {
  const nums = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3 flex items-center justify-center gap-2">
      <button
        disabled={page === 1}
        onClick={() => onChange(Math.max(1, page - 1))}
        className="px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
      >
        ← Trước
      </button>

      {nums.map((p, i) => {
        const prev = nums[i - 1];
        const dots = prev && p - prev > 1;
        return (
          <span key={p} className="flex items-center gap-2">
            {dots && <span className="text-slate-400">…</span>}
            <button
              onClick={() => onChange(p)}
              className={`w-9 h-9 rounded-lg text-sm font-semibold border transition ${
                p === page
                  ? "bg-indigo-600 text-white border-indigo-600 shadow"
                  : "border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {p}
            </button>
          </span>
        );
      })}

      <button
        disabled={page === totalPages}
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        className="px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
      >
        Sau →
      </button>
    </div>
  );
}

/* ===== Icons ===== */

function SearchIcon() {
  return (
    <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
    </svg>
  );
}
function LocationIcon() {
  return (
    <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M12 11c1.657 0 3-1.343 3-3S13.657 5 12 5 9 6.343 9 8s1.343 3 3 3z"/>
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M19.5 8c0 7-7.5 12-7.5 12S4.5 15 4.5 8a7.5 7.5 0 1115 0z"/>
    </svg>
  );
}
function WarningIcon() {
  return (
    <svg className="w-8 h-8 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M12 9v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  );
}
function ChatIcon() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
    </svg>
  );
}
function UpIcon() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M5 10l7-7m0 0l7 7m-7-7v18"/>
    </svg>
  );
}
function FilterIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        d="M3 4h18M6 10h12M9 16h6M10 20h4"/>
    </svg>
  );
}
