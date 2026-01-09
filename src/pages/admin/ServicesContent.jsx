// src/pages/admin/ServicesContent.jsx
import { useEffect, useMemo, useState } from "react";
import { listAllServices, createService, updateService } from "../../api/service";
import { toast } from "react-toastify";

const STATUS_OPTIONS = [
  { value: 1, label: "Hoạt động" },
  { value: 2, label: "Ngừng hoạt động" },
];

// Format duration (ngày) thành text dễ đọc
function formatDuration(days) {
  if (!days) return "—";
  const d = parseInt(days);
  if (d === 10) return "10 ngày";
  if (d === 30) return "30 ngày (1 tháng)";
  if (d === 90) return "90 ngày (3 tháng)";
  if (d === 180) return "180 ngày (6 tháng)";
  if (d === 365) return "365 ngày (1 năm)";
  return `${d} ngày`;
}

const money = (n) =>
  n == null ? "—" : Number(n).toLocaleString("vi-VN") + " đ";

export default function ServicesContent() {
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const [formData, setFormData] = useState({
    serviceName: "",
    price: "",
    totalPost: "",
    duration: "", // số ngày: 10, 30, 90, 180, 365
    description: "",
    discount: "",
    discountExpireDate: "",
    status: 1,
  });

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listAllServices();
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      const msg = e?.message || "Tải danh sách dịch vụ thất bại";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (service = null) => {
    if (service) {
      setEditingService(service);
      setFormData({
        serviceName: service.serviceName || "",
        price: service.price?.toString() || "",
        totalPost: service.totalPost?.toString() || "",
        duration: service.duration?.toString() || "",
        description: service.description || "",
        discount: service.discount?.toString() || "",
        discountExpireDate: service.discountExpireDate || "",
        status: service.status || 1,
      });
    } else {
      setEditingService(null);
      setFormData({
        serviceName: "",
        price: "",
        totalPost: "",
        duration: "",
        description: "",
        discount: "",
        discountExpireDate: "",
        status: 1,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingService(null);
    setError("");
    setFormData({
      serviceName: "",
      price: "",
      totalPost: "",
      duration: "",
      description: "",
      discount: "",
      discountExpireDate: "",
      status: 1,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const errors = [];

    const serviceName = formData.serviceName.trim();
    if (!serviceName) errors.push("Tên dịch vụ là bắt buộc");

    if (formData.price !== "") {
      const price = parseFloat(formData.price);
      if (isNaN(price)) errors.push("Giá phải là một số hợp lệ");
      else if (price < 0) errors.push("Giá phải ≥ 0");
    }

    if (formData.totalPost !== "") {
      const totalPost = parseInt(formData.totalPost);
      if (isNaN(totalPost)) errors.push("Tổng số bài đăng phải là số nguyên");
      else if (totalPost < 1 || totalPost > 255)
        errors.push("Tổng số bài đăng phải từ 1 đến 255");
    }

    if (formData.duration !== "") {
      const duration = parseInt(formData.duration);
      const validDurations = [10, 30, 90, 180, 365];
      if (isNaN(duration)) errors.push("Thời hạn phải là số hợp lệ");
      else if (!validDurations.includes(duration))
        errors.push("Thời hạn chỉ nhận: 10, 30, 90, 180, 365 ngày");
    }

    if (formData.description?.trim().length > 1000)
      errors.push("Mô tả không được vượt quá 1000 ký tự");

    if (formData.discount !== "" && formData.discount !== "0") {
      const discount = parseFloat(formData.discount);
      if (isNaN(discount)) errors.push("Giảm giá phải là số hợp lệ");
      else if (discount < 1 || discount > 100)
        errors.push("Giảm giá phải từ 1 đến 100");
    }

    const status = parseInt(formData.status);
    if (isNaN(status) || status < 1 || status > 2)
      errors.push("Trạng thái phải là 1 hoặc 2");

    if (errors.length > 0) {
      setError(errors.join("\n"));
      toast.error(errors[0]);
      return;
    }

    try {
      const duration =
        formData.duration !== "" ? parseInt(formData.duration) : null;

      let discountValue = null;
      if (formData.discount !== "" && formData.discount !== "0") {
        const d = parseFloat(formData.discount);
        if (!isNaN(d) && d > 0) discountValue = d;
      }

      // ✅ duration ở đây là NGÀY, không phải tháng
      const dto = {
        serviceName,
        price: formData.price !== "" ? parseFloat(formData.price) : null,
        totalPost:
          formData.totalPost !== "" ? parseInt(formData.totalPost) : null,
        duration,
        description: formData.description?.trim() || null,
        discount: discountValue,
        discountExpireDate: formData.discountExpireDate || null,
        status,
      };

      if (editingService) {
        await updateService(editingService.serviceId, dto);
        toast.success("Cập nhật dịch vụ thành công");
      } else {
        await createService(dto);
        toast.success("Tạo dịch vụ thành công");
      }

      handleCloseModal();
      await loadAll();
    } catch (e) {
      const msg = e?.message || "Lưu dịch vụ thất bại";
      setError(msg);
      toast.error(msg);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const stats = useMemo(() => {
    const total = list.length;
    const active = list.filter((s) => s.status === 1).length;
    const inactive = list.filter((s) => s.status === 2).length;
    return { total, active, inactive };
  }, [list]);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow">
            <ServicesIcon />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              Quản lý dịch vụ
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Tạo/cập nhật các gói dịch vụ cho landlord
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={loadAll}
            className="px-3 sm:px-4 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm flex items-center justify-center gap-2 flex-1 sm:flex-none"
          >
            <RefreshIcon />
            Làm mới
          </button>
          <button
            onClick={() => handleOpenModal()}
            className="px-3 sm:px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs sm:text-sm font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 shadow flex items-center justify-center gap-2 flex-1 sm:flex-none"
          >
            <PlusIcon />
            Tạo dịch vụ
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        <StatCard title="Tổng dịch vụ" value={stats.total} color="indigo" />
        <StatCard title="Hoạt động" value={stats.active} color="emerald" />
        <StatCard title="Ngừng hoạt động" value={stats.inactive} color="rose" />
      </div>

      {/* Content box */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <LoadingBlock />
        ) : error && list.length === 0 ? (
          <ErrorBlock message={error} onRetry={loadAll} />
        ) : list.length === 0 ? (
          <EmptyBlock />
        ) : (
          <>
            {/* ===== Mobile cards ===== */}
            <div className="sm:hidden divide-y divide-slate-100">
              {list.map((s) => (
                <div key={s.serviceId} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-indigo-600 font-semibold text-xs">
                          #{s.serviceId}
                        </span>
                        <StatusPill status={s.status} small />
                      </div>

                      <p className="text-sm font-semibold text-slate-800 break-words mt-1">
                        {s.serviceName || "(No name)"}
                      </p>

                      {s.description && (
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                          {s.description}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => handleOpenModal(s)}
                      className="shrink-0 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100 text-xs font-semibold"
                    >
                      Sửa
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                    <InfoBox label="Giá" value={money(s.price)} />
                    <InfoBox label="Thời hạn" value={formatDuration(s.duration)} />
                    <InfoBox label="Tổng bài" value={s.totalPost ?? "—"} />
                    <InfoBox
                      label="Giảm giá"
                      value={s.discount ? `${s.discount}%` : "—"}
                      sub={
                        s.discountExpireDate
                          ? `Hết hạn: ${s.discountExpireDate}`
                          : null
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* ===== Desktop table ===== */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>ID</Th>
                    <Th>Tên dịch vụ</Th>
                    <Th>Giá</Th>
                    <Th>Tổng bài</Th>
                    <Th>Thời hạn</Th>
                    <Th>Giảm giá</Th>
                    <Th>Trạng thái</Th>
                    <Th className="text-right">Thao tác</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {list.map((s) => (
                    <tr key={s.serviceId} className="hover:bg-indigo-50/50">
                      <Td>
                        <span className="font-mono text-indigo-600 font-semibold">
                          #{s.serviceId}
                        </span>
                      </Td>
                      <Td>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">
                            {s.serviceName}
                          </p>
                          {s.description && (
                            <p className="text-xs text-slate-500 mt-1 truncate max-w-xs">
                              {s.description}
                            </p>
                          )}
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap">{money(s.price)}</Td>
                      <Td>{s.totalPost ?? "—"}</Td>
                      <Td className="whitespace-nowrap">
                        {formatDuration(s.duration)}
                      </Td>
                      <Td>
                        {s.discount ? (
                          <div>
                            <span className="font-semibold text-emerald-600">
                              {s.discount}%
                            </span>
                            {s.discountExpireDate && (
                              <p className="text-xs text-slate-500">
                                Hết hạn: {s.discountExpireDate}
                              </p>
                            )}
                          </div>
                        ) : (
                          "—"
                        )}
                      </Td>
                      <Td>
                        <StatusPill status={s.status} />
                      </Td>
                      <Td className="text-right">
                        <button
                          onClick={() => handleOpenModal(s)}
                          className="px-3 py-1.5 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-medium"
                        >
                          Sửa
                        </button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-bold text-slate-800">
                {editingService ? "Chỉnh sửa dịch vụ" : "Tạo dịch vụ mới"}
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-slate-100 rounded-lg"
              >
                <XIcon />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              {error && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-lg text-sm whitespace-pre-line">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Tên dịch vụ *">
                  <input
                    type="text"
                    name="serviceName"
                    value={formData.serviceName}
                    onChange={handleInputChange}
                    className="ip"
                    placeholder="Nhập tên dịch vụ"
                    required
                  />
                </Field>

                <Field label="Giá (VND)">
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    min="0"
                    step="1"
                    className="ip"
                    placeholder="0"
                  />
                </Field>

                <Field label="Tổng số bài">
                  <input
                    type="number"
                    name="totalPost"
                    value={formData.totalPost}
                    onChange={handleInputChange}
                    min="1"
                    max="255"
                    className="ip"
                    placeholder="0"
                  />
                </Field>

                <Field label="Thời hạn (ngày)">
                  <select
                    name="duration"
                    value={formData.duration}
                    onChange={handleInputChange}
                    className="ip"
                  >
                    <option value="">Chọn thời hạn</option>
                    <option value="10">10 ngày</option>
                    <option value="30">30 ngày </option>
                    <option value="90">90 ngày </option>
                    <option value="180">180 ngày </option>
                    <option value="365">365 ngày </option>
                  </select>
                </Field>

                <Field label="Giảm giá (%)">
                  <input
                    type="number"
                    name="discount"
                    value={formData.discount}
                    onChange={handleInputChange}
                    min="0"
                    max="100"
                    step="1"
                    className="ip"
                    placeholder="0"
                  />
                </Field>

                <Field label="Hết hạn giảm giá">
                  <input
                    type="date"
                    name="discountExpireDate"
                    value={formData.discountExpireDate}
                    onChange={handleInputChange}
                    className="ip"
                  />
                </Field>

                <Field label="Trạng thái">
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="ip"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label={
                    <>
                      Mô tả{" "}
                      <span className="text-xs text-slate-400">
                        ({formData.description?.length || 0}/1000)
                      </span>
                    </>
                  }
                  className="md:col-span-2"
                >
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows="3"
                    maxLength="1000"
                    className="ip resize-none"
                    placeholder="Nhập mô tả (tối đa 1000 ký tự)"
                  />
                </Field>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  {editingService ? "Cập nhật" : "Tạo dịch vụ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* local styles */}
      <style>{`
        .ip {
          width: 100%;
          border: 1px solid rgb(203 213 225);
          border-radius: 0.5rem;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          outline: none;
        }
        .ip:focus {
          border-color: transparent;
          box-shadow: 0 0 0 2px rgb(99 102 241 / 0.6);
        }
      `}</style>
    </div>
  );
}

/* ---------- small UI ---------- */
function Th({ children, className = "" }) {
  return (
    <th className={`text-left font-semibold px-6 py-3 text-xs uppercase tracking-wide text-slate-500 whitespace-nowrap ${className}`}>
      {children}
    </th>
  );
}
function Td({ children, className = "" }) {
  return <td className={`px-6 py-3 ${className}`}>{children}</td>;
}

function StatCard({ title, value, color = "indigo" }) {
  const map = {
    indigo: "from-indigo-500 to-purple-500",
    emerald: "from-emerald-500 to-teal-500",
    rose: "from-rose-500 to-pink-500",
  };
  const grad = map[color] || map.indigo;
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex items-center justify-between">
      <div>
        <p className="text-xs text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      </div>
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${grad} shadow`} />
    </div>
  );
}

function InfoBox({ label, value, sub }) {
  return (
    <div className="bg-slate-50 rounded-lg p-2">
      <p className="text-slate-400">{label}</p>
      <p className="font-semibold text-slate-800 mt-0.5 break-words">{value}</p>
      {sub && <p className="text-[10px] text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function StatusPill({ status, small }) {
  const map = {
    1: { text: "Hoạt động", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    2: { text: "Ngừng", cls: "bg-rose-100 text-rose-700 border-rose-200" },
  };
  const m = map[status] || { text: String(status ?? ""), cls: "bg-slate-100 text-slate-700 border-slate-200" };
  return (
    <span
      className={`inline-flex items-center ${small ? "px-2 py-0.5 text-[10px]" : "px-3 py-1.5 text-xs"} rounded-full font-semibold border ${m.cls}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {m.text}
    </span>
  );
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
    <div className="p-8 text-center">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-100 mb-3">
        <XIcon />
      </div>
      <p className="text-rose-600 font-medium">{message}</p>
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
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 mb-3">
        <BoxIcon />
      </div>
      <p className="text-slate-600">Không tìm thấy dịch vụ nào.</p>
    </div>
  );
}

/* ---------- icons ---------- */
function ServicesIcon() {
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
function PlusIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function BoxIcon() {
  return (
    <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293H9.828a1 1 0 01-.707-.293L6.707 13.293A1 1 0 006.586 13H4" />
    </svg>
  );
}
