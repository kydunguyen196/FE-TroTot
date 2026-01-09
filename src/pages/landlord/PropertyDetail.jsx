// src/pages/PropertyDetail.jsx
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  getPropertyById,
  updateProperty,
  listCities,
  listCommunesByCity,
} from "../../api/property";
import MapPlusCodePicker from "../../components/MapPlusCodePicker";

import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

export default function PropertyDetail() {
  const { propertyId } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [cities, setCities] = useState([]);
  const [communes, setCommunes] = useState([]);
  const [addressLoading, setAddressLoading] = useState(false);

  const [form, setForm] = useState({
    propertyId: null,
    propertyName: "",
    street: "",
    mapLocation: "",
    description: "",
    status: 1,
    cityId: "",
    communeId: "",
    cityName: "",
    communeName: "",
    createAt: "",
    updateAt: "",

    electPrice: "",
    waterPrice: "",
    otherPrice: "",
  });

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError("");

      try {
        const [prop, cs] = await Promise.all([
          getPropertyById(propertyId),
          listCities(),
        ]);

        if (!prop) {
          setError("Property not found.");
          return;
        }

        setCities(cs || []);

        let cityId = "";
        if (prop.commune?.cityName && Array.isArray(cs)) {
          const found = cs.find((c) => c.cityName === prop.commune.cityName);
          if (found) cityId = found.cityId;
        }

        setForm((s) => ({
          ...s,
          propertyId: prop.propertyId,
          propertyName: prop.propertyName || "",
          street: prop.street || "",
          mapLocation: prop.mapLocation || "",
          description: prop.description || "",
          status: prop.status ?? 1,
          cityId: cityId || "",
          communeId: prop.commune?.communeId ?? "",
          cityName: prop.commune?.cityName || "",
          communeName: prop.commune?.communeName || "",
          createAt: prop.createAt || "",
          updateAt: prop.updateAt || "",

          electPrice: prop.electPrice ?? "",
          waterPrice: prop.waterPrice ?? "",
          otherPrice: prop.otherPrice ?? "",
        }));

        if (cityId) {
          setAddressLoading(true);
          const cms = await listCommunesByCity(cityId);
          setCommunes(cms || []);
          setAddressLoading(false);
        }
      } catch (e) {
        console.error(e);
        setError(e?.message || "Failed to load property.");
      } finally {
        setLoading(false);
      }
    })();
  }, [propertyId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  };

  const handleCityChange = async (e) => {
    const value = e.target.value;
    setForm((s) => ({ ...s, cityId: value, communeId: "" }));
    setCommunes([]);

    if (!value) return;

    try {
      setAddressLoading(true);
      const cms = await listCommunesByCity(Number(value));
      setCommunes(cms || []);
    } catch (err) {
      console.error("Load communes failed:", err);
      toast.error("Failed to load communes");
    } finally {
      setAddressLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const errors = [];

    if (!form.propertyName?.trim()) errors.push("Property Name is required.");
    if (!form.communeId || Number(form.communeId) <= 0)
      errors.push("Commune is required.");

    const descPlain = stripHtml(form.description);
    if (descPlain.length > 2000)
      errors.push("Description không được vượt quá 2000 ký tự.");

    if (Number(form.electPrice) < 0) errors.push("Elect price invalid.");
    if (Number(form.waterPrice) < 0) errors.push("Water price invalid.");
    if (Number(form.otherPrice) < 0) errors.push("Other price invalid.");

    if (errors.length > 0) {
      const msg = errors.join("\n");
      setError(msg);
      toast.error(errors[0]);
      return;
    }

    setSaving(true);
    try {
      const dto = {
        PropertyName: form.propertyName.trim(),
        Street: form.street?.trim() || "",
        MapLocation: form.mapLocation?.trim() || "",
        Description: (form.description || "").trim(),
        Status: Number(form.status),
        CommuneId: Number(form.communeId),

        ElectPrice: form.electPrice === "" ? null : Number(form.electPrice),
        WaterPrice: form.waterPrice === "" ? null : Number(form.waterPrice),
        OtherPrice: form.otherPrice === "" ? null : Number(form.otherPrice),
      };

      await updateProperty(form.propertyId, dto);
      toast.success("Property updated successfully.");

      setForm((s) => ({ ...s, updateAt: new Date().toISOString() }));
    } catch (e2) {
      console.error(e2);
      const msg =
        e2?.body?.message ||
        e2?.body?.title ||
        e2?.message ||
        "Update failed.";
      setError(String(msg));
      toast.error(String(msg));
    } finally {
      setSaving(false);
    }
  };

  const descriptionLength = stripHtml(form.description).length;

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-3 sm:px-6 py-6">
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-slate-600 font-medium">Loading property...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error && !form.propertyId) {
    return (
      <main className="max-w-4xl mx-auto px-3 sm:px-6 py-6">
        <button
          onClick={() => nav(-1)}
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-800 mb-4"
        >
          <span>←</span> Back
        </button>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
          {error}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={() => nav("/landlord/properties")}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 hover:bg-slate-100 transition-all shadow-sm"
            title="Back"
          >
            ←
          </button>
          <div className="p-3 sm:p-4 bg-gradient-to-br from-indigo-500 to-sky-600 rounded-2xl shadow-lg">
            <HouseIcon />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-sky-600 bg-clip-text text-transparent">
              Chi tiết nhà trọ
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Xem và chỉnh sửa thông tin bất nhà trọ.
            </p>
          </div>
        </div>

        {/* meta card */}
        <div className="w-full md:w-auto bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm">
          <div className="text-[11px] space-y-1">
            <div className="text-slate-700 font-medium">
              ID:{" "}
              <span className="text-indigo-600">#{form.propertyId}</span>
            </div>
            {form.createAt && (
              <div className="text-slate-500">
                Created:{" "}
                <span className="text-slate-700">
                  {new Date(form.createAt).toLocaleDateString()}
                </span>
              </div>
            )}
            {form.updateAt && (
              <div className="text-slate-500">
                Updated:{" "}
                <span className="text-slate-700">
                  {new Date(form.updateAt).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="flex flex-wrap gap-2">
        <Link
          to={`/landlord/properties/${form.propertyId}/rooms`}
          className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 text-indigo-700 hover:from-indigo-100 hover:to-blue-100 transition-all shadow-sm"
        >
          Danh sách phòng
        </Link>

        <Link
          to={`/landlord/properties/${form.propertyId}/contracts`}
          className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 text-purple-700 hover:from-purple-100 hover:to-indigo-100 transition-all shadow-sm"
        >
          Danh sách hợp đồng
        </Link>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-xl border border-slate-200 p-4 sm:p-6 md:p-8 space-y-6"
      >
        {/* Thông báo lỗi */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm whitespace-pre-line">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {/* Tên nhà trọ */}
          <Field label="Tên nhà trọ *" className="md:col-span-2">
            <input
              name="propertyName"
              className="input"
              placeholder="VD: Nhà trọ Hoa Phượng, KTX Sài Gòn, Nhà trọ Anh Thư..."
              value={form.propertyName}
              onChange={handleInputChange}
            />
          </Field>

          {/* Tỉnh / Thành phố */}
          <Field label="Tỉnh / Thành phố">
            <select
              name="cityId"
              value={form.cityId}
              onChange={handleCityChange}
              className="input"
            >
              <option value="">
                {form.cityName ? `Hiện tại: ${form.cityName}` : "Chọn tỉnh/thành phố"}
              </option>
              {cities.map((c) => (
                <option key={c.cityId} value={c.cityId}>
                  {c.cityName}
                </option>
              ))}
            </select>
          </Field>

          {/* Phường / Xã */}
          <Field label="Phường / Xã *">
            <select
              name="communeId"
              value={form.communeId}
              onChange={handleInputChange}
              disabled={!form.cityId && communes.length === 0}
              className="input disabled:bg-slate-100"
            >
              <option value="">
                {form.cityId
                  ? addressLoading
                    ? "Đang tải danh sách phường/xã..."
                    : "Chọn phường/xã"
                  : form.communeName
                    ? `Hiện tại: ${form.communeName}`
                    : "Vui lòng chọn tỉnh/thành phố trước"}
              </option>
              {communes.map((cm) => (
                <option key={cm.communeId} value={cm.communeId}>
                  {cm.communeName}
                </option>
              ))}
            </select>
          </Field>

          {/* Đường / Số nhà */}
          <Field label="Đường / Số nhà / Thôn / Tổ" className="md:col-span-2">
            <input
              name="street"
              className="input"
              placeholder="VD: 123 Nguyễn Văn Cừ, Thôn 3, Tổ 15..."
              value={form.street}
              onChange={handleInputChange}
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
              value={form.electPrice}
              onChange={handleInputChange}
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
              value={form.waterPrice}
              onChange={handleInputChange}
            />
          </Field>

          {/* Phí dịch vụ khác */}
          <Field label="Phí dịch vụ khác (₫/tháng)">
            <input
              name="otherPrice"
              type="number"
              min="0"
              className="input"
              placeholder="VD: wifi, rác, giữ xe... (không bắt buộc)"
              value={form.otherPrice}
              onChange={handleInputChange}
            />
          </Field>

          {/* Vị trí trên bản đồ */}
          <Field label="Vị trí nhà trọ (Plus Code / Bản đồ)" className="md:col-span-2">
            <input
              name="mapLocation"
              className="input bg-slate-50 cursor-not-allowed"
              value={form.mapLocation || "Chưa chọn vị trí"}
              readOnly
            />
            <p className="text-xs text-slate-500 mt-2">
              Nhấp vào bản đồ bên dưới để chọn vị trí chính xác. Mã Plus Code sẽ tự động tạo.
            </p>
          </Field>

          {/* Bản đồ chọn vị trí */}
          <div className="md:col-span-2 border border-slate-200 rounded-xl overflow-hidden h-96">
            <MapPlusCodePicker
              value={form.mapLocation}
              onChange={(pc) => setForm((s) => ({ ...s, mapLocation: pc }))}
            />
          </div>

          {/* Trạng thái hoạt động */}
          <Field label="Trạng thái nhà trọ">
            <select
              name="status"
              value={form.status}
              onChange={handleInputChange}
              className="input"
            >
              <option value={1}>Đang hoạt động</option>
              <option value={0}>Tạm ngừng cho thuê</option>
              <option value={2}>Đã đóng cửa</option>
            </select>
          </Field>

          {/* Mô tả chi tiết */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Mô tả nhà trọ{" "}
              <span className="text-xs text-slate-500 ml-2">
                ({descriptionLength}/2000 ký tự)
              </span>
            </label>

            <div className="border border-slate-300 rounded-xl overflow-hidden bg-white">
              <ReactQuill
                theme="snow"
                value={form.description}
                onChange={(value) =>
                  setForm((s) => ({ ...s, description: value }))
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
                placeholder="Giới thiệu về nhà trọ: tiện ích, nội quy, giờ giấc, đối tượng phù hợp..."
                style={{ minHeight: "180px" }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Bạn có thể chèn hình ảnh (dán link), tạo danh sách tiện ích, bôi đậm nội quy...
            </p>
          </div>
        </div>

        {/* Nút hành động */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-200">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex-1 order-last sm:order-none"
          >
            {saving ? "Đang lưu thay đổi..." : "Lưu thay đổi"}
          </button>
          <button
            type="button"
            onClick={() => nav("/landlord/properties")}
            className="btn-ghost"
          >
            Quay lại danh sách
          </button>
        </div>
      </form>
      <style>{`
        /* Quill override for consistency & mobile */
        .ql-container.ql-snow { border: none; font-size: .875rem; }
        .ql-toolbar.ql-snow {
          border: none;
          border-bottom: 1px solid #e2e8f0;
          background: #f8fafc;
        }
        .ql-editor { min-height: 160px; }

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
      `}</style>
    </main>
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

function HouseIcon() {
  return (
    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
      />
    </svg>
  );
}
