import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  listAllServices,
  purchaseService,
  getCurrentPack,
} from "../../api/service";
import { toast } from "react-toastify";

// Format duration (số ngày) thành text dễ đọc
function formatDuration(days) {
  if (!days) return "";
  const daysNum = parseInt(days);
  if (daysNum === 10) return "10 ngày";
  if (daysNum === 30) return "30 ngày (1 tháng)";
  if (daysNum === 90) return "90 ngày (3 tháng)";
  if (daysNum === 180) return "180 ngày (6 tháng)";
  if (daysNum === 365) return "365 ngày (1 năm)";
  return `${daysNum} ngày`;
}

export default function LandlordServicesContent() {
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");
  const [purchasing, setPurchasing] = useState(null);

  const [currentPack, setCurrentPack] = useState(null);

  // modal xác nhận
  const [confirmModal, setConfirmModal] = useState({
    open: false,
    serviceId: null,
    message: "",
    note: "",
  });

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    loadAll();
    loadCurrentPack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hiển thị thông báo sau khi quay về từ trang thanh toán
  useEffect(() => {
    const state = location.state;
    if (!state || !state.paymentStatus) return;
    if (!state.fromPayOS) return;

    const { paymentStatus, paymentMessage } = state;

    if (paymentStatus === "success") {
      toast.success(
        paymentMessage ||
          "Thanh toán thành công! Dịch vụ đã được kích hoạt."
      );
      loadAll();
      loadCurrentPack();
    } else if (paymentStatus === "cancelled") {
      toast.warning(paymentMessage || "Bạn đã hủy thanh toán.");
    }

    navigate(".", { replace: true, state: {} });
  }, [location.state, navigate]);

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listAllServices();
      setList(data.filter((s) => s.status === 1)); // Active only
    } catch (e) {
      setError(e.message || "Tải danh sách dịch vụ thất bại");
      toast.error(e.message || "Tải danh sách dịch vụ thất bại");
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentPack = async () => {
    try {
      const res = await getCurrentPack();
      setCurrentPack(res);
    } catch (e) {
      console.warn("Không thể lấy gói hiện tại:", e);
      setCurrentPack(null);
    }
  };

  // mở modal xác nhận khi bấm "Đăng ký"
  const openConfirmModal = async (serviceId) => {
    // hiển thị modal ngay, text sẽ cập nhật sau khi load xong
    setConfirmModal({
      open: true,
      serviceId,
      message: "Đang kiểm tra gói dịch vụ hiện tại...",
      note: "",
    });

    try {
      const cur = await getCurrentPack();
      setCurrentPack(cur);

      let message = "Bạn có chắc chắn muốn đăng ký dịch vụ này?";
      let note = "";

      if (cur?.hasActivePackage && cur?.data?.serviceName) {
        const curName = cur.data.serviceName;
        const curExpire = cur.data.expireDate;
        message =
          `Bạn đang sử dụng gói "${curName}"` +
          (curExpire ? ` (hết hạn: ${curExpire}).\n` : ".\n") +
          `Bạn có muốn đăng ký gói mới và thay thế gói hiện tại không?`;
        note = "Lưu ý: Gói mới sẽ thay thế gói hiện tại.";
      } else if (cur?.message) {
        message = cur.message;
      }

      setConfirmModal({
        open: true,
        serviceId,
        message,
        note,
      });
    } catch {
      setConfirmModal({
        open: true,
        serviceId,
        message: "Bạn có chắc chắn muốn đăng ký dịch vụ này?",
        note: "",
      });
    }
  };

  // thực hiện purchase sau khi user bấm "Đồng ý" trong modal
  const handleConfirmPurchase = async () => {
    const serviceId = confirmModal.serviceId;
    if (!serviceId) {
      setConfirmModal({ open: false, serviceId: null, message: "", note: "" });
      return;
    }

    setPurchasing(serviceId);

    try {
      const response = await purchaseService(serviceId);

      // ✅ free pack / auto paid
      if (response?.paid === true || response?.amount === 0) {
        toast.success(response?.message || "Kích hoạt dịch vụ thành công!");
        await loadCurrentPack();
        setPurchasing(null);
        setConfirmModal({
          open: false,
          serviceId: null,
          message: "",
          note: "",
        });
        return;
      }

      const paymentUrl =
        response?.paymentLink ||
        response?.paymentUrl ||
        response?.url ||
        response?.link ||
        response?.data?.paymentLink ||
        response?.data?.paymentUrl;

      if (paymentUrl) {
        window.open(paymentUrl, "_blank");
        toast.info("Đã mở trang thanh toán. Vui lòng hoàn tất thanh toán.");
        setPurchasing(null);
        setConfirmModal({
          open: false,
          serviceId: null,
          message: "",
          note: "",
        });
        return;
      }

      toast.success("Đăng ký dịch vụ thành công!");
      await loadCurrentPack();
      setPurchasing(null);
      setConfirmModal({
        open: false,
        serviceId: null,
        message: "",
        note: "",
      });
    } catch (e) {
      const errorMessage =
        e?.body?.message ||
        e?.body?.Message ||
        e?.message ||
        `Đăng ký dịch vụ thất bại${e?.status ? ` (${e.status})` : ""}`;
      console.error("Purchase error:", e);
      toast.error(errorMessage);
      setPurchasing(null);
      setConfirmModal({
        open: false,
        serviceId: null,
        message: "",
        note: "",
      });
    }
  };

  const stats = {
    total: list.length,
    available: list.filter((s) => s.status === 1).length,
  };

  const hasActive = !!currentPack?.hasActivePackage;
  const activeServiceId = hasActive
    ? Number(currentPack?.data?.serviceId)
    : null;
  const availablePostLeft = hasActive
    ? currentPack?.data?.availablePostLeft
    : null;

  const FIXED_NOTE =
    "Lưu ý: Gói đang sử dụng sẽ được đánh dấu 'Đang dùng' và không thể mua lại. " +
    "Nếu bạn mua gói mới, hệ thống sẽ thay thế gói hiện tại.";

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 min-w-0">
          <div className="p-3 sm:p-4 bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl shadow-lg shrink-0">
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
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent break-words">
              Dịch Vụ & Gói Đăng Ký
            </h1>
            <p className="text-slate-600 mt-1 text-sm sm:text-base">
              Xem và đăng ký các dịch vụ để quản lý bất động sản của bạn
            </p>
          </div>
        </div>
      </div>

      {/* Current Pack Banner */}
      {currentPack && (
        <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-orange-600 mt-0.5 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M12 18.5a6.5 6.5 0 110-13 6.5 6.5 0 010 13z"
              />
            </svg>

            <div className="flex-1 min-w-0">
              <div className="font-semibold text-slate-800">
                Gói dịch vụ đang sử dụng
              </div>

              {currentPack.message && (
                <div className="text-sm text-slate-700 mt-0.5 break-words">
                  {currentPack.message}
                </div>
              )}

              {hasActive && (
                <div className="text-sm text-slate-600 mt-1 flex flex-col sm:flex-row sm:flex-wrap gap-x-4 gap-y-1">
                  <span className="break-words">
                    <span className="text-slate-500">Tên gói:</span>{" "}
                    <strong>{currentPack.data.serviceName}</strong>
                  </span>

                  {currentPack.data.durationInDays && (
                    <span className="break-words">
                      <span className="text-slate-500">Thời hạn:</span>{" "}
                      <strong>
                        {formatDuration(currentPack.data.durationInDays)}
                      </strong>
                    </span>
                  )}

                  {currentPack.data.expireDate && (
                    <span className="break-words">
                      <span className="text-slate-500">Hết hạn:</span>{" "}
                      <strong>{currentPack.data.expireDate}</strong>
                    </span>
                  )}

                  {typeof availablePostLeft === "number" && (
                    <span className="break-words">
                      <span className="text-slate-500">
                        Bài đăng còn lại:
                      </span>{" "}
                      <strong>{availablePostLeft} bài</strong>
                    </span>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={loadCurrentPack}
              className="shrink-0 px-3 py-1.5 text-xs rounded-lg border border-slate-300 hover:bg-white bg-slate-50 text-slate-700"
            >
              Làm mới
            </button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-2 gap-4">
        <StatCard
          icon={<ServicesIcon />}
          title="Tổng Dịch Vụ"
          value={stats.total}
          color="orange"
        />
        <StatCard
          icon={<CheckCircleIcon />}
          title="Dịch Vụ Khả Dụng"
          value={stats.available}
          color="green"
        />
      </div>

      {/* Services Grid */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <svg
              className="w-5 h-5 text-orange-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
            Danh Sách Dịch Vụ
            <span className="ml-auto text-sm text-slate-600 font-normal">
              {list.length} dịch vụ
            </span>
          </h3>
        </div>

        <div className="p-4 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
            </div>
          ) : error && list.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-red-600 font-medium">Lỗi: {error}</p>
            </div>
          ) : list.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-slate-600">Không có dịch vụ nào khả dụng.</p>
            </div>
          ) : (
            <>
              {/* Message cố định */}
              <div className="mb-5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-sm break-words">
                {FIXED_NOTE}
              </div>

              {/* ✅ responsive grid: mobile 1 col, desktop nhiều cột */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
                {list.map((service) => {
                  const isUsing =
                    activeServiceId != null &&
                    Number(service.serviceId) === activeServiceId;

                  return (
                    <ServiceCard
                      key={service.serviceId}
                      service={service}
                      onPurchase={openConfirmModal}
                      isPurchasing={purchasing === service.serviceId}
                      isUsing={isUsing}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal xác nhận */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-1">
              Xác nhận đăng ký dịch vụ
            </h2>
            <p className="text-sm text-slate-700 whitespace-pre-line">
              {confirmModal.message}
            </p>
            {confirmModal.note && (
              <p className="mt-1 text-xs text-red-500">{confirmModal.note}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
                onClick={() =>
                  setConfirmModal({
                    open: false,
                    serviceId: null,
                    message: "",
                    note: "",
                  })
                }
                disabled={purchasing === confirmModal.serviceId}
              >
                Hủy
              </button>
              <button
                type="button"
                className="px-4 py-2 text-sm font-medium rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 text-white hover:from-orange-700 hover:to-amber-700 disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={handleConfirmPurchase}
                disabled={purchasing === confirmModal.serviceId}
              >
                {purchasing === confirmModal.serviceId
                  ? "Đang xử lý..."
                  : "Đồng ý"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Service Card Component
function ServiceCard({ service, onPurchase, isPurchasing, isUsing }) {
  const price = Number(service.price ?? 0); // ✅ giữ nguyên giá từ BE
  const hasPrice = price > 0;

  const discountValue =
    service.discount !== null && service.discount !== undefined
      ? Number(service.discount)
      : 0;
  const hasDiscount = hasPrice && discountValue > 0;

  const finalPrice = hasDiscount
    ? price * (1 - discountValue / 100)
    : price;

  const disabled = isPurchasing || isUsing;

  const formatCurrency = (value) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(Math.round(value));

  return (
    <div
      className={`bg-gradient-to-br from-white to-slate-50 rounded-xl border-2 transition-all overflow-hidden ${
        isUsing
          ? "border-emerald-300 ring-1 ring-emerald-200 opacity-95"
          : "border-slate-200 hover:border-orange-300 hover:shadow-lg"
      }`}
    >
      {/* Header card */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-orange-50 to-amber-50 border-b border-slate-200">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg sm:text-xl font-bold text-slate-800 mb-1 break-words">
            {service.serviceName}
          </h3>
          {/* ĐÃ BỎ badge Using ở góc trên phải */}
        </div>

        {service.description && (
          <p className="text-sm text-slate-600 line-clamp-2 break-words">
            {service.description}
          </p>
        )}

        <div className="flex flex-wrap items-baseline gap-2 mt-3">
          {hasPrice ? (
            <>
              {hasDiscount && (
                <span className="text-sm text-slate-500 line-through">
                  {formatCurrency(price)}
                </span>
              )}

              <span className="text-2xl font-bold text-orange-600 break-words">
                {formatCurrency(finalPrice)}
              </span>

              {hasDiscount && (
                <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded">
                  -{discountValue}%
                </span>
              )}
            </>
          ) : (
            <span className="text-2xl font-bold text-green-600">Miễn phí</span>
          )}
        </div>
      </div>

      {/* Body card */}
      <div className="p-5 sm:p-6 space-y-3">
        {service.totalPost && (
          <div className="text-sm text-slate-700 break-words">
            <strong>{service.totalPost}</strong> bài đăng
          </div>
        )}

        {service.duration && (
          <div className="text-sm text-slate-700 break-words">
            Thời hạn: <strong>{formatDuration(service.duration)}</strong>
          </div>
        )}

        {service.discountExpireDate && (
          <div className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-lg break-words">
            Khuyến mãi đến:{" "}
            {new Date(service.discountExpireDate).toLocaleDateString("vi-VN")}
          </div>
        )}

        {/* ĐÃ BỎ block "Hạn sử dụng còn" & "Bài đăng còn lại" ở đây */}
      </div>

      {/* Footer card */}
      <div className="p-5 sm:p-6 pt-0">
        <button
          onClick={() => onPurchase(service.serviceId)}
          disabled={disabled}
          className={`w-full px-4 py-2 text-sm font-medium rounded-xl shadow-md transition-all flex items-center justify-center gap-2
            ${
              disabled
                ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                : "bg-gradient-to-r from-orange-600 to-amber-600 text-white hover:from-orange-700 hover:to-amber-700 hover:shadow-lg"
            }`}
        >
          {isUsing
            ? "Đang dùng"
            : isPurchasing
            ? "Đang đăng ký..."
            : "Đăng Ký Ngay"}
        </button>
      </div>
    </div>
  );
}

/* ================== small UI components ================== */

function StatCard({ icon, title, value, color }) {
  const colorClasses = {
    orange: "from-orange-500 to-amber-500",
    green: "from-green-500 to-emerald-500",
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-6 hover:shadow-xl transition-all">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-600 mb-1 break-words">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800 break-words">
            {value}
          </p>
        </div>
        <div
          className={`p-3 sm:p-4 bg-gradient-to-br ${colorClasses[color]} rounded-2xl shadow-lg shrink-0`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

/* ================== Icons ================== */

function ServicesIcon() {
  return (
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
        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
      />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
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
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}
