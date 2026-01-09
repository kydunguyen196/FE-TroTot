// src/pages/LoginPage.jsx
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { loginAccount, registerAccount } from "../api/authApi";
import { setAuth, decodeJwt, isLoggedIn } from "../auth/auth";
import { toYMDslash } from "../utils/date";
import "./LoginPage.css";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isActive, setIsActive] = useState(location.pathname === '/register');
  
  // Redirect nếu đã đăng nhập với token hợp lệ
  useEffect(() => {
    if (isLoggedIn()) {
      // User is already logged in with valid token, redirect to home
      navigate("/", { replace: true });
    }
  }, [navigate]);
  
  // Cập nhật isActive khi route thay đổi
  useEffect(() => {
    setIsActive(location.pathname === '/register');
  }, [location.pathname]);
  
  // Login Form Data
  const [loginData, setLoginData] = useState({
    EmailOrPhone: "",
    Password: "",
  });
  
  // Register Form Data
  const [registerData, setRegisterData] = useState({
    FirstName: "",
    LastName: "",
    PhoneNumber: "",
    Email: "",
    BirthDate: "",
    Idnumber: "",
    RoleId: 2, // Mapping hệ thống: 1=Admin, 2=Tenant (Người thuê), 3=Landlord (Chủ nhà)
    Password: "",
    ConfirmPassword: "",
  });
  
  const [loading, setLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Load saved email/phone from localStorage when component mounts
  useEffect(() => {
    const savedEmailOrPhone = localStorage.getItem("rememberedEmailOrPhone");
    if (savedEmailOrPhone) {
      setLoginData(prev => ({ ...prev, EmailOrPhone: savedEmailOrPhone }));
      setRememberMe(true);
    }
  }, []);

  const handleLoginChange = (e) => {
    const { name, value } = e.target;
    setLoginData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegisterChange = (e) => {
    const { name, value } = e.target;
    setRegisterData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginData.EmailOrPhone || !loginData.Password) {
      toast.error("Vui lòng điền đầy đủ thông tin!");
      return;
    }

    setLoading(true);
    try {
      // Gửi RememberMe theo Swagger spec (LoginDTO có field RememberMe)
      const loginPayload = {
        ...loginData,
        RememberMe: rememberMe,
      };
      const data = await loginAccount(loginPayload);
      
      // Kiểm tra tài khoản đã được xác thực chưa
      const accountStatus = data.status ?? data.Status;
      const isVerified = data.isVerified ?? data.IsVerified;
      
      if (accountStatus === 0 || isVerified === false) {
        toast.warning("⚠️ Tài khoản chưa được xác thực. Vui lòng nhập mã OTP!");
        navigate("/verify", { 
          state: { 
            email: loginData.EmailOrPhone.includes("@") ? loginData.EmailOrPhone : null,
            phone: !loginData.EmailOrPhone.includes("@") ? loginData.EmailOrPhone : null
          } 
        });
        setLoading(false);
        return;
      }
      
      const accountId = data.accountId || data.AccountId;

      // Lấy roleId từ API response hoặc JWT token
      let roleId = data.roleId || data.RoleId;
      
      if (!roleId) {
        try {
          const decodedToken = decodeJwt(data.token);
          roleId = decodedToken?.roleId || 
                   decodedToken?.RoleId || 
                   decodedToken?.role || 
                   decodedToken?.Role;
        } catch (error) {
          console.error("JWT decode error:", error);
        }
      }

      // Fallback: nếu vẫn không có roleId, mặc định là Tenant (2)
      if (!roleId) {
        roleId = 2;
        console.warn("RoleId not found in response or JWT, defaulting to Tenant (2)");
      }

      const userInfo = {
        fullName: data.fullName || data.FullName || "User",
        email: loginData.EmailOrPhone.includes("@") ? loginData.EmailOrPhone : null,
        phone: !loginData.EmailOrPhone.includes("@") ? loginData.EmailOrPhone : null,
        firstName: data.firstName || data.FirstName || "",
        lastName: data.lastName || data.LastName || "",
        avatarUrl: data.avatarUrl || data.AvatarUrl || "",
        status: data.status || data.Status || 1,
        roleId: roleId,
      };

      setAuth({
        token: data.token,
        accountId: accountId,
        user: userInfo,
      });
      
      // Lưu EmailOrPhone vào localStorage nếu user chọn "Remember Me"
      if (rememberMe) {
        localStorage.setItem("rememberedEmailOrPhone", loginData.EmailOrPhone);
      } else {
        // Xóa thông tin đã lưu nếu user không chọn "Remember Me"
        localStorage.removeItem("rememberedEmailOrPhone");
      }
      
      toast.success(`Chào mừng ${userInfo.fullName}!`);
      navigate("/");
    } catch (error) {
      const errorMessage = error.message || "";
      
      // Kiểm tra nếu lỗi là do tài khoản chưa được xác thực
      const isUnverified = 
        errorMessage.toLowerCase().includes("xác thực") || 
        errorMessage.toLowerCase().includes("xac thuc") ||
        errorMessage.toLowerCase().includes("verify");
      
      if (isUnverified) {
        toast.warning("⚠️ Tài khoản chưa được xác thực. Vui lòng nhập mã OTP!");
        navigate("/verify", { 
          state: { 
            email: loginData.EmailOrPhone.includes("@") ? loginData.EmailOrPhone : null,
            phone: !loginData.EmailOrPhone.includes("@") ? loginData.EmailOrPhone : null
          } 
        });
        setLoading(false);
        return;
      }
      
      if (error.status === 0) {
        toast.error("⚠️ Không thể kết nối đến server.");
      } else if (error.status === 401) {
        toast.error("🔒 Email/SĐT hoặc mật khẩu không đúng!");
      } else {
        toast.error(error.message || "Đăng nhập thất bại.");
      }
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    
    if (!registerData.FirstName || !registerData.LastName || !registerData.Email || !registerData.Password) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc!");
      return;
    }
    
    if (registerData.Password !== registerData.ConfirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp!");
      return;
    }

    const normalizedBirthDate = toYMDslash(registerData.BirthDate);
    if (!normalizedBirthDate) {
      toast.error("Ngày sinh không hợp lệ.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...registerData,
        BirthDate: normalizedBirthDate,
        RoleId: Number(registerData.RoleId),
      };
      const res = await registerAccount(payload);
      toast.success(res?.message || "Đăng ký thành công! Vui lòng xác thực tài khoản.");
      navigate("/verify", { state: { email: registerData.Email } });
    } catch (error) {
      toast.error(error?.message || "Đăng ký thất bại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      {/* Animated Background Elements */}
      <div className="animated-bg-elements">
        <div className="floating-orb orb-1"></div>
        <div className="floating-orb orb-2"></div>
        <div className="floating-orb orb-3"></div>
      </div>
      
      <div className={`auth-container ${isActive ? "active" : ""}`}>
        {/* Sign Up Form */}
        <div className="form-container sign-up">
          <form onSubmit={handleRegisterSubmit} className="auth-form-animated">
            <h1 className="form-title-animated">Tạo tài khoản</h1>
            
            <div className="input-row">
              <input
                type="text"
                placeholder="Tên"
                name="FirstName"
                value={registerData.FirstName}
                onChange={handleRegisterChange}
                className="input-animated"
                required
              />
              <input
                type="text"
                placeholder="Họ"
                name="LastName"
                value={registerData.LastName}
                onChange={handleRegisterChange}
                className="input-animated"
                required
              />
            </div>
            
            <input
              type="email"
              placeholder="Email"
              name="Email"
              value={registerData.Email}
              onChange={handleRegisterChange}
              className="input-animated"
              required
            />
            
            <input
              type="text"
              placeholder="Số điện thoại"
              name="PhoneNumber"
              value={registerData.PhoneNumber}
              onChange={handleRegisterChange}
              className="input-animated"
              required
            />
            
            <input
              type="date"
              placeholder="Ngày sinh"
              name="BirthDate"
              value={registerData.BirthDate}
              onChange={handleRegisterChange}
              className="input-animated"
              required
            />
            
            <input
              type="text"
              placeholder="Số CMND/CCCD"
              name="Idnumber"
              value={registerData.Idnumber}
              onChange={handleRegisterChange}
              className="input-animated"
              required
            />
            
            {/* Role Selection */}
            <div className="role-selection-container">
              <label className="role-selection-label">
                Đăng ký với tư cách:
              </label>
              <div className="role-options">
                <label className="role-option">
                  <input
                    type="radio"
                    name="RoleId"
                    value="2"
                    checked={registerData.RoleId === 2}
                    onChange={(e) => setRegisterData(prev => ({ ...prev, RoleId: Number(e.target.value) }))}
                  />
                  <span className="role-option-text">🏠 Người thuê (Tenant)</span>
                </label>
                <label className="role-option">
                  <input
                    type="radio"
                    name="RoleId"
                    value="3"
                    checked={registerData.RoleId === 3}
                    onChange={(e) => setRegisterData(prev => ({ ...prev, RoleId: Number(e.target.value) }))}
                  />
                  <span className="role-option-text">🏘️ Chủ nhà (Landlord)</span>
                </label>
              </div>
            </div>
            
            <div className="password-input-wrapper">
              <input
                type={showRegisterPassword ? "text" : "password"}
                placeholder="Mật khẩu"
                name="Password"
                value={registerData.Password}
                onChange={handleRegisterChange}
                required
              />
              <i 
                className={`fas ${showRegisterPassword ? "fa-eye-slash" : "fa-eye"} password-toggle`}
                onClick={() => setShowRegisterPassword(!showRegisterPassword)}
              ></i>
            </div>
            
            <div className="password-input-wrapper">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Xác nhận mật khẩu"
                name="ConfirmPassword"
                value={registerData.ConfirmPassword}
                onChange={handleRegisterChange}
                required
              />
              <i 
                className={`fas ${showConfirmPassword ? "fa-eye-slash" : "fa-eye"} password-toggle`}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              ></i>
            </div>
            
            <button type="submit" disabled={loading} className="btn-submit-animated">
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Đang đăng ký...
                </>
              ) : (
                "Đăng ký"
              )}
            </button>
          </form>
        </div>

        {/* Sign In Form */}
        <div className="form-container sign-in">
          <form onSubmit={handleLoginSubmit} className="auth-form-animated">
            <h1 className="form-title-animated">Đăng nhập</h1>
            
            <input
              type="text"
              placeholder="Email hoặc Số điện thoại"
              name="EmailOrPhone"
              value={loginData.EmailOrPhone}
              onChange={handleLoginChange}
              className="input-animated"
              required
            />
            
            <div className="password-input-wrapper">
              <input
                type={showLoginPassword ? "text" : "password"}
                placeholder="Mật khẩu"
                name="Password"
                value={loginData.Password}
                onChange={handleLoginChange}
                className="input-animated"
                required
              />
              <i 
                className={`fas ${showLoginPassword ? "fa-eye-slash" : "fa-eye"} password-toggle password-toggle-animated`}
                onClick={() => setShowLoginPassword(!showLoginPassword)}
              ></i>
            </div>
            
            <div className="login-options">
              <label className="remember-me-checkbox checkbox-animated">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Ghi nhớ đăng nhập</span>
              </label>
              <a 
                href="#" 
                onClick={(e) => { e.preventDefault(); navigate('/forgot-password'); }}
                className="link-animated"
              >
                Quên mật khẩu?
              </a>
            </div>
            
            <button type="submit" disabled={loading} className="btn-submit-animated">
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Đang đăng nhập...
                </>
              ) : (
                "Đăng nhập"
              )}
            </button>
          </form>
        </div>

        {/* Toggle Container */}
        <div className="toggle-container">
          <div className="toggle">
            <div className="toggle-panel toggle-left">
              <h1 className="toggle-title-animated">Chào mừng trở lại!</h1>
              <p className="toggle-text-animated">Nhập thông tin cá nhân để sử dụng tất cả tính năng của trang web</p>
              <button className="hidden toggle-btn-animated" onClick={() => navigate('/signin')}>
                Đăng nhập
              </button>
            </div>
            <div className="toggle-panel toggle-right">
              <h1 className="toggle-title-animated">Xin chào, bạn!</h1>
              <p className="toggle-text-animated">Đăng ký với thông tin cá nhân để sử dụng tất cả tính năng của trang web</p>
              <button className="hidden toggle-btn-animated" onClick={() => navigate('/register')}>
                Đăng ký
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
