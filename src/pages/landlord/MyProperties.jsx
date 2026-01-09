// src/pages/MyProperties.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { isLoggedIn } from "../../auth/auth";
import {
  getMyPropertiesPaged,
  deactivateProperty,
  activateProperty,
  createProperty,
  listCities,
  listCommunesByCity,
} from "../../api/property";
import MapPlusCodePicker from "../../components/MapPlusCodePicker";

// Thêm ReactQuill cho Description
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

// Hàm strip HTML để đếm ký tự và validate
function stripHtml(html) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  return (div.textContent || div.innerText || "").replace(/\s+/g, " ").trim();
}

// Hàm render HTML an toàn trong danh sách
function createMarkup(html) {
  return { __html: html || "" };
}

export default function MyProperties() {
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(9);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  // Address for create
  const [cities, setCities] = useState([]);
  const [communes, setCommunes] = useState([]);
  const [addressLoading, setAddressLoading] = useState(false);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState("");
  const [createForm, setCreateForm] = useState({
    propertyName: "",
    cityId: "",
    communeId: "",
    street: "",
    description: "", // <-- sẽ chứa HTML từ Quill
    mapLocation: "",
    electPrice: "",
    waterPrice: "",
    otherPrice: "",
  });

  // Đếm ký tự thực tế (loại bỏ HTML)
  const descriptionLength = stripHtml(createForm.description).length;

  useEffect(() => {
    (async () => {
      try {
        if (!isLoggedIn()) {
          toast.info("Please sign in.");
          nav("/signin");
          return;
        }

        setLoading(true);
        await Promise.all([loadAll(page), loadCitiesData()]);
      } catch (e) {
        setError(e?.message || "Failed to load properties");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const loadAll = async (p = 1) => {
    setError("");
    try {
      const res = await getMyPropertiesPaged({ page: p, pageSize });

      setList(res.data || []);
      setTotalPages(res.totalPages || 0);
      setTotalItems(res.totalItems || 0);

      if (res.totalPages > 0 && p > res.totalPages) {
        setPage(res.totalPages);
      }
    } catch (e) {
      setError(e?.message || "Failed to load");
      setList([]);
      setTotalPages(0);
      setTotalItems(0);
    }
  };

  const loadCitiesData = async () => {
    try {
      const cs = await listCities();
      setCities(cs || []);
    } catch (e) {
      console.error("Load cities failed:", e);
      toast.error("Failed to load cities");
    }
  };

  const handleCityChange = async (e) => {
    const value = e.target.value;

    setCreateForm((s) => ({
      ...s,
      cityId: value,
      communeId: "",
    }));

    setCommunes([]);
    if (!value) return;

    try {
      setAddressLoading(true);
      const list = await listCommunesByCity(Number(value));
      setCommunes(list || []);
    } catch (err) {
      console.error("Load communes failed:", err);
      toast.error("Failed to load communes");
    } finally {
      setAddressLoading(false);
    }
  };

  const handleCreateInputChange = (e) => {
    const { name, value } = e.target;
    setCreateForm((s) => ({ ...s, [name]: value }));
  };

  const rows = useMemo(() => list ?? [], [list]);

  // ===== Create =====
  const openCreate = () => {
    setCreateErr("");
    setCreateForm({
      propertyName: "",
      cityId: "",
      communeId: "",
      street: "",
      description: "",
      mapLocation: "",
      electPrice: "",
      waterPrice: "",
      otherPrice: "",
    });
    setCommunes([]);
    setCreateOpen(true);
  };

  const submitCreate = async () => {
    setCreateErr("");

    const errors = [];
    if (!createForm.propertyName?.trim())
      errors.push("Property Name is required.");
    if (!createForm.cityId) errors.push("City is required.");
    if (!createForm.communeId || Number(createForm.communeId) <= 0)
      errors.push("Ward/Commune is required.");

    // Validate độ dài description (2000 ký tự thực tế)
    if (descriptionLength > 2000)
      errors.push("Description không được vượt quá 2000 ký tự.");

    if (Number(createForm.electPrice) < 0) errors.push("Elect price invalid.");
    if (Number(createForm.waterPrice) < 0) errors.push("Water price invalid.");
    if (Number(createForm.otherPrice) < 0) errors.push("Other price invalid.");

    if (errors.length > 0) {
      const msg = errors.join("\n");
      setCreateErr(msg);
      toast.error(errors[0]);
      return;
    }

    setCreating(true);
    try {
      const dto = {
        PropertyName: createForm.propertyName.trim(),
        Street: createForm.street?.trim() || "",
        MapLocation: createForm.mapLocation?.trim() || "",
        Description: createForm.description || "", // Gửi HTML lên server
        CommuneId: Number(createForm.communeId),

        ElectPrice:
          createForm.electPrice === "" ? null : Number(createForm.electPrice),
        WaterPrice:
          createForm.waterPrice === "" ? null : Number(createForm.waterPrice),
        OtherPrice:
          createForm.otherPrice === "" ? null : Number(createForm.otherPrice),
      };

      await createProperty(dto);

      toast.success("Tạo nhà trọ thành công!");
      setCreateOpen(false);

      setPage(1);
      await loadAll(1);
    } catch (e) {
      const msg =
        e?.body?.message || e?.body?.title || e?.message || "Create failed.";
      setCreateErr(String(msg));
      toast.error(String(msg));
    } finally {
      setCreating(false);
    }
  };

  // ===== Toggle status =====
  const toggleStatus = async (row, e) => {
    e.stopPropagation();
    try {
      if (row.status === 1) {
        await deactivateProperty(row.propertyId);
        toast.success("Đã vô hiệu hóa.");
      } else {
        await activateProperty(row.propertyId);
        toast.success("Đã kích hoạt.");
      }
      await loadAll(page);
    } catch (e2) {
      toast.error(
        e2?.body?.message ||
          e2?.body?.title ||
          e2?.message ||
          "Failed to toggle status."
      );
    }
  };

  const renderStatusBadge = (status) => {
    let label = "Unknown";
    let cls = "bg-slate-100 text-slate-600 border border-slate-200";

    if (status === 1) {
      label = "Active";
      cls = "bg-emerald-50 text-emerald-700 border-emerald-200";
    } else if (status === 0) {
      label = "Inactive";
      cls = "bg-amber-50 text-amber-700 border-amber-200";
    } else if (status === 2) {
      label = "Deactivated";
      cls = "bg-rose-50 text-rose-700 border-rose-200";
    }

    return { label, cls };
  };

  // Stats
  const stats = {
    total: totalItems,
    active: rows.filter((p) => p.status === 1).length,
    inactive: rows.filter((p) => p.status === 0).length,
    deactivated: rows.filter((p) => p.status === 2).length,
  };

  const goToDetail = (propertyId) => {
    nav(`/landlord/properties/${propertyId}`);
  };

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="p-3 sm:p-4 bg-gradient-to-br from-indigo-500 to-sky-600 rounded-2xl shadow-lg">
            <HouseIcon />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-sky-600 bg-clip-text text-transparent">
              Nhà trọ của tôi
            </h1>
            <p className="text-slate-600 mt-1 text-sm sm:text-base">
              Quản lý tất cả các Nhà trọ mà bạn sở hữu và kiểm soát các phòng/hợp đồng.
            </p>
          </div>
        </div>

        <button
          onClick={openCreate}
          className="w-full sm:w-auto justify-center px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-medium rounded-xl hover:from-emerald-600 hover:to-teal-600 shadow-md hover:shadow-lg transition-all flex items-center gap-2"
        >
          <PlusIcon />
          Tạo nhà trọ mới
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap- gap-3 sm:gap-4">
        <StatCard icon={<HouseIcon />} title="Tổng nhà trọ" value={stats.total} color="blue" />
        <StatCard icon={<CheckCircleIcon />} title="Hoạt động" value={stats.active} color="green" />
        <StatCard icon={<PauseIcon />} title="Ngừng đoạt động" value={stats.inactive} color="amber" />
        <StatCard icon={<XCircleIcon />} title="Vô hiệu hoá" value={stats.deactivated} color="red" />
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <ListIcon />
              Danh sách nhà trọ
            </h3>
            <span className="sm:ml-auto text-sm text-slate-600 font-normal">
              {rows.length} nhà trọ (page {page}/{Math.max(totalPages, 1)})
            </span>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : error && rows.length === 0 ? (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
              <XCircleIcon className="w-8 h-8 text-red-600" />
            </div>
            <p className="text-red-600 font-medium">Error: {error}</p>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState onCreate={openCreate} />
        ) : (
          <>
            <div className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 p-4 sm:p-6">
              {rows.map((p) => {
                const statusInfo = renderStatusBadge(p.status);

                return (
                  <div
                    key={p.propertyId}
                    onClick={() => goToDetail(p.propertyId)}
                    className="group cursor-pointer rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-lg hover:border-indigo-200 transition-all duration-200 overflow-hidden flex flex-col"
                  >
                    <div className="p-4 sm:p-5 flex-1">
                      <h3 className="font-semibold text-base sm:text-lg text-slate-900 mb-1 truncate">
                        {p.propertyName}
                      </h3>
                      <p className="text-sm text-slate-600 truncate">
                        {p.street} • {p?.commune?.communeName},{" "}
                        {p?.commune?.cityName}
                      </p>

                      <div className="mt-3 flex items-center gap-2">
                        <span
                          className={`px-3 py-0.5 text-xs font-medium rounded-full border ${statusInfo.cls}`}
                        >
                          {statusInfo.label}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          #{p.propertyId}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <Chip label="Elect" value={p.electPrice} unit="/kWh" color="indigo" />
                        <Chip label="Water" value={p.waterPrice} unit="/m³" color="sky" />
                        <Chip label="Other" value={p.otherPrice} unit="" color="purple" />
                      </div>

                      {/* HIỂN THỊ HTML ĐẸP TRONG DANH SÁCH */}
                      {p.description && (
                        <div
                          className="mt-4 text-sm text-slate-700 prose prose-sm max-w-none line-clamp-4"
                          dangerouslySetInnerHTML={createMarkup(p.description)}
                        />
                      )}
                    </div>

                    {/* Action bar */}
                    <div className="border-t border-slate-100 bg-slate-50 px-3 sm:px-4 py-3">
                      <div className="grid grid-cols-3 gap-2">
                        <Link
                          to={`/landlord/properties/${p.propertyId}/rooms`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-center px-2 py-1.5 rounded-full text-xs sm:text-sm font-medium text-indigo-700 border border-indigo-200 hover:bg-indigo-50 transition"
                        >
                          Rooms
                        </Link>

                        <Link
                          to={`/landlord/properties/${p.propertyId}/contracts`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-center px-2 py-1.5 rounded-full text-xs sm:text-sm font-medium text-purple-700 border border-purple-200 hover:bg-purple-50 transition"
                        >
                          Contracts
                        </Link>

                        <button
                          onClick={(e) => toggleStatus(p, e)}
                          className={`text-center px-2 py-1.5 rounded-full text-xs sm:text-sm font-medium transition ${
                            p.status === 1
                              ? "text-rose-700 border border-rose-200 hover:bg-rose-50"
                              : "text-emerald-700 border border-emerald-200 hover:bg-emerald-50"
                          }`}
                        >
                          {p.status === 1 ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 sm:px-6 pb-5 sm:pb-6">
              <div className="text-sm text-slate-600">
                Total: <b>{totalItems}</b> nhà trọ
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-sm disabled:opacity-50 hover:bg-slate-50"
                >
                  Prev
                </button>

                {Array.from(
                  { length: Math.max(totalPages, 1) },
                  (_, i) => i + 1
                )
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - page) <= 1
                  )
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showDots = prev && p - prev > 1;

                    return (
                      <span key={p} className="flex items-center gap-2">
                        {showDots && (
                          <span className="px-1 text-slate-400">…</span>
                        )}
                        <button
                          onClick={() => setPage(p)}
                          className={`min-w-[36px] px-3 py-1.5 rounded-lg text-sm border transition ${
                            p === page
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "border-slate-300 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {p}
                        </button>
                      </span>
                    );
                  })}

                <button
                  disabled={totalPages === 0 || page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-sm disabled:opacity-50 hover:bg-slate-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create Modal - ĐÃ ĐỔI THÀNH REACTQUILL HOÀN TOÀN */}
      {createOpen && (
  <ModalShell title="Tạo nhà trọ mới" onClose={() => setCreateOpen(false)}>
    <div className="p-4 sm:p-6 space-y-6">
      {/* Thông báo lỗi */}
      {createErr && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm whitespace-pre-line">
          {createErr}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Tên nhà trọ */}
        <Field label="Tên nhà trọ *">
          <input
            name="propertyName"
            className="input"
            placeholder="VD: Nhà trọ Hoa Phượng, KTX An Phát..."
            value={createForm.propertyName}
            onChange={handleCreateInputChange}
          />
        </Field>

        {/* Tỉnh/Thành phố */}
        <Field label="Tỉnh / Thành phố *">
          <select
            name="cityId"
            value={createForm.cityId}
            onChange={handleCityChange}
            className="input"
          >
            <option value="">Chọn tỉnh/thành phố</option>
            {cities.map((c) => (
              <option key={c.cityId} value={c.cityId}>
                {c.cityName}
              </option>
            ))}
          </select>
        </Field>

        {/* Quận/Huyện → sửa thành Phường/Xã cho đúng */}
        <Field label="Phường / Xã *">
          <select
            name="communeId"
            value={createForm.communeId}
            onChange={handleCreateInputChange}
            disabled={!createForm.cityId || addressLoading}
            className="input disabled:bg-slate-100"
          >
            <option value="">
              {createForm.cityId
                ? addressLoading
                  ? "Đang tải danh sách phường/xã..."
                  : "Chọn phường/xã"
                : "Vui lòng chọn tỉnh/thành phố trước"}
            </option>
            {communes.map((cm) => (
              <option key={cm.communeId} value={cm.communeId}>
                {cm.communeName}
              </option>
            ))}
          </select>
        </Field>

        {/* Đường / Thôn / Tổ */}
        <Field label="Đường / Số nhà / Thôn" className="md:col-span-2">
          <input
            name="street"
            className="input"
            placeholder="VD: 123 Nguyễn Văn Cừ, Thôn 5, Tổ 12..."
            value={createForm.street}
            onChange={handleCreateInputChange}
          />
        </Field>

        {/* Giá điện */}
        <Field label="Giá điện (₫/kWh)">
          <input
            name="electPrice"
            type="number"
            min="0"
            className="input"
            placeholder="VD: 3500"
            value={createForm.electPrice}
            onChange={handleCreateInputChange}
          />
        </Field>

        {/* Giá nước */}
        <Field label="Giá nước (₫/m³)">
          <input
            name="waterPrice"
            type="number"
            min="0"
            className="input"
            placeholder="VD: 15000"
            value={createForm.waterPrice}
            onChange={handleCreateInputChange}
          />
        </Field>

        {/* Dịch vụ khác */}
        <Field label="Phí dịch vụ khác (₫/tháng)">
          <input
            name="otherPrice"
            type="number"
            min="0"
            className="input"
            placeholder="VD: rác, wifi, giữ xe... (không bắt buộc)"
            value={createForm.otherPrice}
            onChange={handleCreateInputChange}
          />
        </Field>

        {/* Vị trí trên bản đồ */}
        <Field label="Vị trí nhà trọ (Plus Code / Bản đồ)" className="md:col-span-2">
          <input
            className="input bg-slate-100 cursor-not-allowed"
            value={createForm.mapLocation || "Chưa chọn vị trí"}
            readOnly
          />
          <p className="text-xs text-slate-500 mt-2">
            Nhấn vào bản đồ bên dưới để chọn vị trí chính xác
          </p>
        </Field>

        {/* Bản đồ chọn vị trí */}
        <div className="md:col-span-2 border border-slate-200 rounded-xl overflow-hidden h-96">
          <MapPlusCodePicker
            value={createForm.mapLocation}
            onChange={(pc) =>
              setCreateForm((s) => ({ ...s, mapLocation: pc }))
            }
          />
        </div>

        {/* Mô tả chi tiết */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Mô tả nhà trọ{" "}
            <span className="text-xs text-slate-500">
              ({descriptionLength}/2000 ký tự)
            </span>
          </label>

          <div className="border border-slate-300 rounded-xl overflow-hidden bg-white">
            <ReactQuill
              theme="snow"
              value={createForm.description}
              onChange={(value) =>
                setCreateForm((s) => ({ ...s, description: value }))
              }
              modules={{
                toolbar: [
                  [{ header: [1, 2, 3, false] }],
                  ["bold", "italic", "underline", "strike"],
                  [{ list: "ordered" }, { list: "bullet" }],
                  ["link"],
                  ["clean"],
                ],
              }}
              formats={[
                "header",
                "bold",
                "italic",
                "underline",
                "strike",
                "list",
                "bullet",
                "link",
              ]}
              placeholder="Giới thiệu về nhà trọ: tiện ích, nội quy, đối tượng cho thuê, giờ giấc..."
              style={{ minHeight: "180px" }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Bạn có thể định dạng chữ, chèn link hình ảnh, danh sách tiện ích...
          </p>
        </div>
      </div>

      {/* Nút hành động */}
      <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-200">
        <button
          onClick={submitCreate}
          disabled={creating}
          className="flex-1 btn-primary"
        >
          {creating ? "Đang tạo nhà trọ..." : "Tạo nhà trọ"}
        </button>
        <button
          onClick={() => setCreateOpen(false)}
          className="btn-ghost"
        >
          Hủy bỏ
        </button>
      </div>
    </div>
  </ModalShell>
)}

      {/* Style đồng bộ với PropertyDetail */}
      <style>{`
        /* Quill editor style */
        .ql-container.ql-snow { border: none; font-size: .875rem; }
        .ql-toolbar.ql-snow {
          border: none;
          border-bottom: 1px solid #e2e8f0;
          background: #f8fafc;
        }
        .ql-editor { min-height: 160px; padding: 12px 16px; }
        .ql-editor.ql-blank::before { color: #94a3b8; font-style: normal; }

        /* Input & Button style (giữ nguyên) */
        .input{
          width:100%;
          border:1px solid #cbd5e1;
          border-radius:0.9rem;
          padding:0.65rem 0.9rem;
          font-size:0.875rem;
          outline:none;
          transition:all .15s ease;
          background:white;
        }
        .input:focus{
          box-shadow:0 0 0 3px rgba(124,58,237,.2);
          border-color:#8b5cf6;
        }
        .btn-primary{
          padding:0.7rem 1rem;
          border-radius:0.9rem;
          font-size:0.875rem;
          font-weight:700;
          color:white;
          background:linear-gradient(90deg,#4f46e5,#7c3aed);
          box-shadow:0 8px 20px rgba(79,70,229,.25);
          transition:all .2s ease;
        }
        .btn-primary:hover{
          transform:translateY(-1px);
          background:linear-gradient(90deg,#4338ca,#6d28d9);
          box-shadow:0 12px 26px rgba(79,70,229,.35);
        }
        .btn-primary:disabled{ opacity:.6; cursor:not-allowed; transform:none; }
        .btn-ghost{
          padding:0.7rem 1rem;
          border-radius:0.9rem;
          font-size:0.875rem;
          font-weight:700;
          border:1px solid #cbd5e1;
          background:white;
        }
        .btn-ghost:hover{ background:#f8fafc; }

        /* Prose để hiển thị HTML đẹp trong list */
        .prose :where(p):not(:where([class~="not-prose"] *)) {
          margin-top: 0;
          margin-bottom: 0.5rem;
        }
        .prose ul, .prose ol {
          margin-top: 0;
          margin-bottom: 0.5rem;
          padding-left: 1.2rem;
        }
      `}</style>
    </main>
  );
}

/* Các component nhỏ giữ nguyên */
function Chip({ label, value, unit, color = "indigo" }) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
    sky: "bg-sky-50 text-sky-700 border-sky-200",
    purple: "bg-purple-50 text-purple-700 border-purple-200",
  };
  return (
    <span className={`text-[11px] px-2 py-1 rounded-full border font-semibold ${colors[color]}`}>
      {label}: ₫{Number(value || 0).toLocaleString()}
      {unit}
    </span>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function EmptyState({ onCreate }) {
  return (
    <div className="p-8 sm:p-10 text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 grid place-items-center shadow-sm">
        <ListIcon className="w-7 h-7 text-slate-500" />
      </div>
      <h4 className="mt-4 text-lg font-semibold text-slate-800">
        No properties yet
      </h4>
      <p className="mt-1 text-sm text-slate-600">
        Create your first property to start managing rooms & contracts.
      </p>
      <button onClick={onCreate} className="mt-4 btn-primary">
        Create Property
      </button>
    </div>
  );
}

function ModalShell({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-[fadeIn_.15s_ease]">
        <div className="sticky top-0 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-slate-800">{title}</h2>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-white grid place-items-center text-slate-600"
          >
            x
          </button>
        </div>
        {children}
      </div>
      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}

/* StatCard + Icons giữ nguyên */
function StatCard({ icon, title, value, color }) {
  const colorClasses = {
    blue: "from-blue-500 to-cyan-500",
    green: "from-green-500 to-emerald-500",
    amber: "from-amber-500 to-orange-500",
    red: "from-red-500 to-rose-500",
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-6 hover:shadow-xl transition-all">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs sm:text-sm text-slate-600 mb-1">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800">{value}</p>
        </div>
        <div className={`p-3 sm:p-4 bg-gradient-to-br ${colorClasses[color]} rounded-2xl shadow-lg`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function HouseIcon({ className = "w-6 h-6 text-white" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  );
}
function PlusIcon({ className = "w-5 h-5" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
    </svg>
  );
}
function ListIcon({ className = "w-5 h-5 text-indigo-600" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M3 7h18M3 12h18M3 17h10" />
    </svg>
  );
}
function CheckCircleIcon({ className = "w-6 h-6 text-white" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
function PauseIcon({ className = "w-6 h-6 text-white" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M10 9v6m4-6v6M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
    </svg>
  );
}
function XCircleIcon({ className = "w-6 h-6 text-white" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}