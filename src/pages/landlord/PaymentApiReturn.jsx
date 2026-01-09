// src/pages/PaymentApiReturn.jsx
// Component này bắt URL /api/payment/payment-return từ PayOS
// Lấy query params và gọi API payment-return, sau đó redirect về /payment-return
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { handlePaymentReturn } from "../../api/service";

export default function PaymentApiReturn() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const processPayment = async () => {
      try {
        // Lấy các query params từ URL
        const queryParams = {
          code: searchParams.get("code"),
          id: searchParams.get("id"),
          cancel: searchParams.get("cancel"),
          status: searchParams.get("status"),
          orderCode: searchParams.get("orderCode"),
        };

        console.log("PaymentApiReturn - Query params:", queryParams);

        // VALIDATION: Chỉ xử lý khi có thông tin từ PayOS (orderCode hoặc id)
        // Đảm bảo đây là callback thật từ PayOS, không phải truy cập trực tiếp
        const hasPayOSCallback = queryParams.orderCode || queryParams.id;
        if (!hasPayOSCallback) {
          console.warn("PaymentApiReturn: Không có thông tin từ PayOS, redirect về services");
          navigate("/landlord/services", { replace: true });
          return;
        }

        // Gọi backend để lưu kết quả thanh toán
        let response = null;
        try {
          response = await handlePaymentReturn(queryParams);
          } catch (e) {
            console.warn("Error calling payment-return API:", e);
          }

        // Xác định trạng thái thanh toán để hiển thị toast ở trang services
        const rawStatus = String(queryParams.status || "").toUpperCase();
        const cancelFlag = String(queryParams.cancel || "").toLowerCase();
        const message =
          response?.message ||
          response?.Message ||
          response?.data?.message ||
          response?.data?.Message ||
          "";
        const isCancelled =
          cancelFlag === "true" || rawStatus === "CANCELLED";
        const isSuccess =
          rawStatus === "PAID" ||
          rawStatus === "COMPLETED" ||
          queryParams.code === "00";

        let paymentStatus = null;
        if (isCancelled) paymentStatus = "cancelled";
        else if (isSuccess) paymentStatus = "success";

        // Điều hướng thẳng về trang dịch vụ landlord, kèm trạng thái (chỉ khi có callback từ PayOS)
          navigate("/landlord/services", {
            replace: true,
          state: paymentStatus
            ? {
                paymentStatus,
              orderCode: queryParams.orderCode || null,
                paymentMessage: message || null,
                fromPayOS: true, // Flag để đảm bảo đây là từ PayOS callback
              }
            : undefined,
        });
      } catch (error) {
        console.error("PaymentApiReturn error:", error);
        // Nếu có lỗi vẫn quay về trang services, không hiển thị màn hình trung gian
        navigate("/landlord/services", { replace: true });
      }
    };

    processPayment();
  }, [searchParams, navigate]);

  // Hiển thị loading trong khi xử lý
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-100 mb-6">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Đang xử lý thanh toán...</h2>
        <p className="text-slate-600">Vui lòng đợi trong giây lát</p>
      </div>
    </div>
  );
}

