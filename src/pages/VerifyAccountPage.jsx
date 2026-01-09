// src/pages/VerifyAccountPage.jsx
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { verifyAccount, resendOtpForVerification } from "../api/authApi";

export default function VerifyAccountPage() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const [otp, setOtp] = useState("");
  const [emailOrPhone, setEmailOrPhone] = useState(
    state?.email || state?.phone || ""
  );
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!emailOrPhone.trim()) {
      toast.error("Vui lòng nhập email hoặc số điện thoại!");
      return;
    }
    if (!otp.trim()) {
      toast.error("Vui lòng nhập OTP!");
      return;
    }

    setLoading(true);
    try {
      const res = await verifyAccount({
        EmailOrPhone: emailOrPhone.trim(),
        OtpCode: Number(otp),
      });
      toast.success(res.message || "Xác thực thành công!");
      navigate("/signin");
    } catch (err) {
      toast.error(err.message || "Xác thực thất bại.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!emailOrPhone.trim()) {
      toast.error("Vui lòng nhập email hoặc số điện thoại!");
      return;
    }

    setResending(true);
    try {
      await resendOtpForVerification(emailOrPhone.trim());
      toast.success("📧 Mã OTP mới đã được gửi!");
    } catch (err) {
      toast.error(err.message || "Không thể gửi lại mã OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">
              Xác thực tài khoản
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Nhập mã OTP đã gửi tới email hoặc số điện thoại của bạn
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Email hoặc Số điện thoại">
              <input
                type="text"
                placeholder="example@gmail.com / 09xxxxxxxx"
                value={emailOrPhone}
                onChange={(e) => setEmailOrPhone(e.target.value)}
                className="input"
                required
              />
            </Field>

            <Field label="Mã OTP">
              <input
                type="text"
                placeholder="6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="input tracking-widest text-center font-semibold"
                required
              />
            </Field>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Đang xác thực..." : "Xác thực"}
            </button>

            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resending}
              className="btn-secondary w-full"
            >
              {resending ? "Đang gửi..." : "📧 Gửi lại mã OTP"}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => navigate("/signin")}
                className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
              >
                Quay lại đăng nhập
              </button>
            </div>
          </form>
        </div>
      </div>

      <style>{`
        .input{
          width:100%;
          border:1px solid #cbd5e1;
          border-radius:12px;
          padding:10px 12px;
          font-size:14px;
          outline:none;
          transition:.2s;
        }
        .input:focus{
          border-color:transparent;
          box-shadow:0 0 0 2px #6366f1;
        }
        .btn-primary{
          padding:10px 14px;
          border-radius:12px;
          font-weight:600;
          font-size:14px;
          color:white;
          background:linear-gradient(90deg,#4f46e5,#7c3aed);
          transition:.2s;
        }
        .btn-primary:hover{filter:brightness(.95)}
        .btn-primary:disabled{opacity:.6;cursor:not-allowed}
        .btn-secondary{
          padding:10px 14px;
          border-radius:12px;
          font-weight:600;
          font-size:14px;
          border:1px solid #4f46e5;
          color:#4f46e5;
          background:white;
        }
        .btn-secondary:hover{background:#eef2ff}
      `}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <div className="text-sm font-medium text-slate-700 mb-1">{label}</div>
      {children}
    </label>
  );
}
