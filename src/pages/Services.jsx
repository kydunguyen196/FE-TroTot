// src/pages/Services.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { listAllServices, getCurrentPack } from "../api/service";
import { changeRoleToLandlord } from "../api/account";

function getAuthInfo() {
  try {
    return JSON.parse(localStorage.getItem("auth") || "{}");
  } catch {
    return {};
  }
}

function setAuthRoleToLandlord() {
  try {
    const auth = JSON.parse(localStorage.getItem("auth") || "{}");
    if (!auth.user) auth.user = {};
    auth.user.roleId = 3;
    localStorage.setItem("auth", JSON.stringify(auth));
  } catch {
    /* ignore */
  }
}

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

export default function Services() {
  const nav = useNavigate();
  const auth = getAuthInfo();
  const roleId = auth?.user?.roleId; // 1 admin, 2 tenant, 3 landlord
  const isGuest = !roleId;
  const isTenant = roleId === 2;
  const isLandlord = roleId === 3;

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [currentPack, setCurrentPack] = useState(null);
  const [purchasing, setPurchasing] = useState(null);

  const [modal, setModal] = useState({
    open: false,
    title: "",
    message: "",
    sub: "",
    okText: "OK",
    cancelText: "Hủy",
    onOk: null,
  });

  const openModal = (cfg) =>
    setModal({
      open: true,
      title: cfg.title || "Thông báo",
      message: cfg.message || "",
      sub: cfg.sub || "",
      okText: cfg.okText || "OK",
      cancelText: cfg.cancelText || "Hủy",
      onOk: cfg.onOk || null,
    });

  const closeModal = () =>
    setModal((m) => ({ ...m, open: false, onOk: null }));

  // Landlord không cần trang này
  useEffect(() => {
    if (isLandlord) {
      nav("/landlord/services", { replace: true });
    }
  }, [isLandlord, nav]);

  useEffect(() => {
    loadAll();

    // ✅ GetMyService chỉ landlord mới được phép => chỉ gọi khi landlord
    if (isLandlord) {
      loadCurrentPack();
    } else {
      setCurrentPack(null);
    }
  }, [isLandlord]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const data = await listAllServices();
      setList((data || []).filter((s) => s.status === 1));
    } catch (e) {
      toast.error(e?.message || "Tải danh sách dịch vụ thất bại");
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentPack = async () => {
    try {
      const res = await getCurrentPack();
      setCurrentPack(res);
    } catch {
      setCurrentPack(null);
    }
  };

  const hasActive = !!currentPack?.hasActivePackage;
  const activeServiceId = hasActive
    ? Number(currentPack?.data?.serviceId)
    : null;

  const stats = useMemo(
    () => ({
      total: list.length,
      available: list.filter((s) => s.status === 1).length,
    }),
    [list]
  );

  const handleRegisterClick = async (serviceId) => {
    if (isGuest) {
      openModal({
        title: "Cần đăng nhập",
        message: "Cần đăng nhập tài khoản chủ trọ để dùng dịch vụ.",
        okText: "OK",
        cancelText: "Đóng",
        onOk: () => {
          closeModal();
          nav("/signin");
        },
      });
      return;
    }

    if (isTenant) {
      openModal({
        title: "Không đủ quyền",
        message:
          "Bạn phải là chủ trọ mới có thể đăng ký dịch vụ, bạn có muốn chuyển vai trò?",
        sub: "Hành động này là vĩnh viễn.",
        okText: "Chuyển vai trò",
        cancelText: "Hủy",
        onOk: async () => {
          closeModal();
          setPurchasing(serviceId);
          try {
            await changeRoleToLandlord();
            toast.success("Đã chuyển vai trò sang Chủ trọ.");

            setAuthRoleToLandlord();

            nav("/landlord", { replace: true });
          } catch (e) {
            toast.error(e?.message || "Chuyển vai trò thất bại.");
          } finally {
            setPurchasing(null);
          }
        },
      });
      return;
    }

    toast.info("Bạn không thể đăng ký dịch vụ bằng vai trò hiện tại.");
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Dịch vụ
          </h1>
          <p className="text-slate-600 mt-1 text-sm sm:text-base">
            Xem các gói dịch vụ dành cho chủ trọ.
          </p>
        </div>

        {/* chỉ landlord mới có current pack => chỉ landlord mới cần refresh */}
        {isLandlord && (
          <button
            onClick={loadCurrentPack}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm border border-slate-300 bg-white hover:bg-slate-50"
          >
            Làm mới gói hiện tại
          </button>
        )}
      </div>

      {/* Banner chỉ hiện khi landlord có pack */}
      {!!currentPack && (
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 text-orange-600">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M12 18.5a6.5 6.5 0 110-13 6.5 6.5 0 010 13z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <div className="font-semibold text-slate-800">
                Gói dịch vụ đang sử dụng
              </div>

              {currentPack.message && (
                <div className="text-sm text-slate-700 mt-0.5">
                  {currentPack.message}
                </div>
              )}

              {hasActive && (
                <div className="text-sm text-slate-600 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    <span className="text-slate-500">Tên gói:</span>{" "}
                    <strong>{currentPack.data.serviceName}</strong>
                  </span>
                  {currentPack.data.durationInDays && (
                    <span>
                      <span className="text-slate-500">Thời hạn:</span>{" "}
                      <strong>
                        {formatDuration(currentPack.data.durationInDays)}
                      </strong>
                    </span>
                  )}
                  {currentPack.data.expireDate && (
                    <span>
                      <span className="text-slate-500">Hết hạn:</span>{" "}
                      <strong>{currentPack.data.expireDate}</strong>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <MiniStat title="Tổng dịch vụ" value={stats.total} tone="orange" />
        <MiniStat
          title="Dịch vụ khả dụng"
          value={stats.available}
          tone="emerald"
        />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">Danh sách dịch vụ</h3>
          <span className="text-sm text-slate-600">{list.length} dịch vụ</span>
        </div>

        <div className="p-4 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center py-14">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-600" />
            </div>
          ) : list.length === 0 ? (
            <div className="py-10 text-center text-slate-500">
              Không có dịch vụ nào khả dụng.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {list.map((service) => {
                const isUsing =
                  activeServiceId != null &&
                  Number(service.serviceId) === activeServiceId;

                return (
                  <ServiceCardGuestTenant
                    key={service.serviceId}
                    service={service}
                    onRegister={() =>
                      handleRegisterClick(service.serviceId)
                    }
                    isUsing={isUsing}
                    isPurchasing={purchasing === service.serviceId}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {modal.open && (
        <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-[1px] grid place-items-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5">
            <h3 className="text-lg font-bold text-slate-900">
              {modal.title}
            </h3>
            <p className="text-sm text-slate-700 mt-2 whitespace-pre-line">
              {modal.message}
            </p>
            {!!modal.sub && (
              <p className="text-xs text-rose-600 mt-1">{modal.sub}</p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
              >
                {modal.cancelText}
              </button>

              <button
                onClick={() => modal.onOk?.()}
                className="px-4 py-2 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
              >
                {modal.okText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ====================== Small UI ====================== */
function MiniStat({ title, value, tone = "orange" }) {
  const toneMap = {
    orange: "from-orange-500 to-amber-500",
    emerald: "from-emerald-500 to-teal-500",
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-600">{title}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
      </div>
      <div
        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${toneMap[tone]} shadow`}
      />
    </div>
  );
}

/* =================== Service Card (guest/tenant) =================== */
function ServiceCardGuestTenant({ service, onRegister, isUsing, isPurchasing }) {
  const finalPrice = service.discount
    ? service.price * (1 - service.discount / 100)
    : service.price;

  const disabled = isUsing || isPurchasing;

  return (
    <div
      className={`rounded-2xl border-2 overflow-hidden transition-all bg-gradient-to-br from-white to-slate-50
      ${
        isUsing
          ? "border-emerald-300 ring-1 ring-emerald-200 opacity-95"
          : "border-slate-200 hover:border-orange-300 hover:shadow-lg"
      }`}
    >
      <div className="p-5 bg-gradient-to-r from-orange-50 to-amber-50 border-b border-slate-200">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-800">
            {service.serviceName}
          </h3>
          {isUsing && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
              Using
            </span>
          )}
        </div>

        {service.description && (
          <p className="text-sm text-slate-600 line-clamp-2 mt-1">
            {service.description}
          </p>
        )}

        <div className="flex items-baseline gap-2 mt-3">
          {service.price ? (
            <>
              {service.discount && (
                <span className="text-sm text-slate-500 line-through">
                  {new Intl.NumberFormat("vi-VN", {
                    style: "currency",
                    currency: "VND",
                  }).format(service.price)}
                </span>
              )}

              <span className="text-2xl font-bold text-orange-600">
                {new Intl.NumberFormat("vi-VN", {
                  style: "currency",
                  currency: "VND",
                }).format(finalPrice)}
              </span>

              {service.discount && (
                <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded">
                  -{service.discount}%
                </span>
              )}
            </>
          ) : (
            <span className="text-2xl font-bold text-green-600">Miễn phí</span>
          )}
        </div>
      </div>

      <div className="p-5 space-y-2 text-sm text-slate-700">
        {service.totalPost && (
          <div>
            <strong>{service.totalPost}</strong> bài đăng
          </div>
        )}
        {service.duration && (
          <div>
            Thời hạn: <strong>{formatDuration(service.duration)}</strong>
          </div>
        )}
        {service.discountExpireDate && (
          <div className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-lg border border-amber-100">
            Khuyến mãi đến:{" "}
            {new Date(service.discountExpireDate).toLocaleDateString("vi-VN")}
          </div>
        )}
      </div>

      <div className="p-5 pt-0">
        <button
          onClick={onRegister}
          disabled={disabled}
          className={`w-full px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all
            ${
              disabled
                ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                : "bg-gradient-to-r from-orange-600 to-amber-600 text-white hover:from-orange-700 hover:to-amber-700 hover:shadow-lg"
            }`}
        >
          {isUsing ? "Using" : isPurchasing ? "Đang xử lý..." : "Đăng ký"}
        </button>
      </div>
    </div>
  );
}
