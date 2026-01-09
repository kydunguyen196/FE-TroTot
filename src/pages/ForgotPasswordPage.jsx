// src/pages/ForgotPasswordPage.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { sendOtpForPasswordReset, resetPassword } from "../api/authApi";
import "./LoginPage.css";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  
  // Step 1: Request OTP, Step 2: Reset Password
  const [step, setStep] = useState(1);
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [formData, setFormData] = useState({
    OtpCode: "",
    NewPassword: "",
    ConfirmNewPassword: "",
  });
  
  const [loading, setLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Step 1: Send OTP
  const handleSendOTP = async (e) => {
    e.preventDefault();
    
    if (!emailOrPhone) {
      toast.error("Vui lòng nhập email hoặc số điện thoại!");
      return;
    }

    // Validate email or phone format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]{10,11}$/;
    
    if (!emailRegex.test(emailOrPhone) && !phoneRegex.test(emailOrPhone)) {
      toast.error("Email hoặc số điện thoại không hợp lệ!");
      return;
    }

    setLoading(true);
    try {
      const response = await sendOtpForPasswordReset(emailOrPhone);
      toast.success(response?.message || "Mã OTP đã được gửi!");
      setStep(2); // Move to step 2
    } catch (error) {
      if (error.status === 0) {
        toast.error("⚠️ Không thể kết nối đến server.");
      } else if (error.status === 404) {
        toast.error("Email hoặc số điện thoại không tồn tại trong hệ thống!");
      } else {
        toast.error(error.message || "Gửi yêu cầu thất bại.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!formData.OtpCode || !formData.NewPassword || !formData.ConfirmNewPassword) {
      toast.error("Vui lòng điền đầy đủ thông tin!");
      return;
    }

    if (formData.NewPassword !== formData.ConfirmNewPassword) {
      toast.error("Mật khẩu xác nhận không khớp!");
      return;
    }

    // Validate password: at least 8 chars, contains letters and numbers
    if (formData.NewPassword.length < 8) {
      toast.error("Mật khẩu phải có ít nhất 8 ký tự!");
      return;
    }

    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
    if (!passwordRegex.test(formData.NewPassword)) {
      toast.error("Mật khẩu phải chứa cả chữ và số!");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        EmailOrPhone: emailOrPhone,
        OtpCode: Number(formData.OtpCode),
        NewPassword: formData.NewPassword,
        ConfirmPassword: formData.ConfirmNewPassword,
      };
      
      const response = await resetPassword(payload);
      toast.success(response?.message || "Đặt lại mật khẩu thành công!");
      
      // Redirect to login page after success
      setTimeout(() => {
        navigate("/signin");
      }, 1500);
    } catch (error) {
      if (error.status === 0) {
        toast.error("⚠️ Không thể kết nối đến server.");
      } else if (error.status === 400) {
        toast.error("Mã OTP không hợp lệ hoặc đã hết hạn!");
      } else if (error.status === 404) {
        toast.error("Email hoặc số điện thoại không tồn tại trong hệ thống!");
      } else {
        toast.error(error.message || "Đặt lại mật khẩu thất bại.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    try {
      const response = await sendOtpForPasswordReset(emailOrPhone);
      toast.success(response?.message || "Mã OTP mới đã được gửi!");
    } catch (error) {
      toast.error(error.message || "Gửi lại OTP thất bại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      <div className="auth-container">
        <div className="form-container sign-in" style={{ width: "100%", maxWidth: "450px", margin: "0 auto" }}>
          {step === 1 ? (
            // Step 1: Request OTP
            <form onSubmit={handleSendOTP}>
              <h1>Quên mật khẩu?</h1>
              <p style={{ fontSize: "14px", color: "#666", marginBottom: "20px" }}>
                Nhập email hoặc số điện thoại để nhận mã OTP đặt lại mật khẩu
              </p>
              
              <input
                type="text"
                placeholder="Email hoặc Số điện thoại"
                value={emailOrPhone}
                onChange={(e) => setEmailOrPhone(e.target.value)}
                required
              />
              
              <button type="submit" disabled={loading}>
                {loading ? "Đang gửi..." : "Gửi mã OTP"}
              </button>
              
              <div style={{ marginTop: "20px", textAlign: "center" }}>
                <a 
                  href="#" 
                  onClick={(e) => { e.preventDefault(); navigate("/signin"); }}
                  style={{ color: "#512da8", textDecoration: "none" }}
                >
                  ← Quay lại đăng nhập
                </a>
              </div>
            </form>
          ) : (
            // Step 2: Reset Password
            <form onSubmit={handleResetPassword}>
              <h1>Đặt lại mật khẩu</h1>
              <p style={{ fontSize: "14px", color: "#666", marginBottom: "10px" }}>
                Nhập mã OTP đã được gửi đến <strong>{emailOrPhone}</strong>
              </p>
              <p style={{ fontSize: "12px", color: "#999", marginBottom: "20px" }}>
                Mật khẩu mới phải có ít nhất 8 ký tự, bao gồm chữ và số
              </p>
              
              <input
                type="text"
                placeholder="Mã OTP"
                name="OtpCode"
                value={formData.OtpCode}
                onChange={handleFormChange}
                required
                maxLength="6"
              />
              
              <div className="password-input-wrapper">
                <input
                  type={showNewPassword ? "text" : "password"}
                  placeholder="Mật khẩu mới"
                  name="NewPassword"
                  value={formData.NewPassword}
                  onChange={handleFormChange}
                  required
                />
                <i 
                  className={`fas ${showNewPassword ? "fa-eye-slash" : "fa-eye"} password-toggle`}
                  onClick={() => setShowNewPassword(!showNewPassword)}
                ></i>
              </div>
              
              <div className="password-input-wrapper">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Xác nhận mật khẩu mới"
                  name="ConfirmNewPassword"
                  value={formData.ConfirmNewPassword}
                  onChange={handleFormChange}
                  required
                />
                <i 
                  className={`fas ${showConfirmPassword ? "fa-eye-slash" : "fa-eye"} password-toggle`}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                ></i>
              </div>
              
              <button type="submit" disabled={loading}>
                {loading ? "Đang xử lý..." : "Đặt lại mật khẩu"}
              </button>
              
              <div style={{ marginTop: "20px", textAlign: "center" }}>
                <a 
                  href="#" 
                  onClick={(e) => { e.preventDefault(); handleResendOTP(); }}
                  style={{ color: "#512da8", textDecoration: "none", fontSize: "14px", marginRight: "15px" }}
                >
                  Gửi lại mã OTP
                </a>
                <span style={{ color: "#ccc" }}>|</span>
                <a 
                  href="#" 
                  onClick={(e) => { e.preventDefault(); setStep(1); setFormData({ OtpCode: "", NewPassword: "", ConfirmNewPassword: "" }); }}
                  style={{ color: "#512da8", textDecoration: "none", fontSize: "14px", marginLeft: "15px" }}
                >
                  Thay đổi thông tin
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
