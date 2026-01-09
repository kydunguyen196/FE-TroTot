// src/components/Header.jsx
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { isLoggedIn, clearAuth } from "../auth/auth";
import { toast } from "react-toastify";

export default function Header() {
  const [me, setMe] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const nav = useNavigate();
  const location = useLocation();

  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const isDashboardRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/landlord");

  const loadUserInfo = () => {
    if (!isLoggedIn()) {
      setMe(null);
      const auth = JSON.parse(localStorage.getItem("auth") || "{}");
      if (auth.token) clearAuth();
      return;
    }
    try {
      const auth = JSON.parse(localStorage.getItem("auth") || "{}");
      if (auth.user && auth.token) setMe(auth.user);
      else {
        setMe(null);
        clearAuth();
      }
    } catch {
      setMe(null);
      clearAuth();
    }
  };

  useEffect(() => {
    loadUserInfo();
    setShowMobileMenu(false);
    setShowDropdown(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const logout = () => {
    clearAuth();
    setMe(null);
    setShowDropdown(false);
    nav("/signin");
  };

  const getRoleName = (roleId) => {
    const roles = {
      1: "Quản trị viên",
      2: "Người thuê",
      3: "Chủ trọ",
      4: "Quản lý",
    };
    return roles[roleId] || "Người dùng";
  };

  const getRoleBadge = (roleId) => {
    if (roleId === 1)
      return { text: "Quản trị viên", color: "bg-blue-100 text-blue-700" };
    if (roleId === 2)
      return { text: "Người thuê", color: "bg-orange-100 text-orange-700" };
    if (roleId === 3)
      return { text: "Chủ trọ", color: "bg-purple-100 text-purple-700" };
    if (roleId === 4)
      return { text: "Quản lý", color: "bg-emerald-100 text-emerald-700" };
    return { text: "Người dùng", color: "bg-gray-100 text-gray-700" };
  };

  const getStatusBadge = (status) => {
    if (status === 0)
      return { text: "Chưa xác thực", color: "bg-yellow-100 text-yellow-700" };
    if (status === 1)
      return { text: "Đã kích hoạt", color: "bg-green-100 text-green-700" };
    if (status === 2)
      return { text: "Bị khóa", color: "bg-red-100 text-red-700" };
    return { text: "Chưa cập nhật", color: "bg-gray-100 text-gray-700" };
  };

  const isAdmin = me?.roleId === 1;
  const isLandlord = me?.roleId === 3;
  const isTenant = me?.roleId === 2;
  const isGuest = !me;

  const showServicesTab = isGuest || isTenant; // ✅ chỉ guest/tenant thấy tab "Dịch vụ"

  const displayName =
    me?.fullName ||
    (me?.firstName || me?.lastName
      ? `${me.firstName || ""} ${me.lastName || ""}`.trim()
      : me?.email || me?.phone || "Người dùng");

  const displayInitial =
    displayName?.trim()?.charAt(0)?.toUpperCase() || "U";

  const handleSavedPostsClick = () => {
    if (!isLoggedIn()) {
      toast.info("Vui lòng đăng nhập để xem tin đã lưu.");
      nav("/signin");
      return;
    }
    if (!isTenant) {
      toast.info("Chức năng này chỉ dành cho người thuê.");
      return;
    }
    nav("/saved-posts");
  };

  const openDashboardSidebar = () => {
    window.dispatchEvent(new CustomEvent("toggle-dashboard-sidebar"));
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
        {isDashboardRoute && (
          <button
            onClick={openDashboardSidebar}
            className="md:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Mở menu dashboard"
          >
            <svg
              className="w-6 h-6 text-slate-700"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-1.5 sm:gap-2 font-semibold text-base sm:text-lg hover:opacity-85 transition-opacity"
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md">
            <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm bg-white/90" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="bg-gradient-to-r from-blue-600 to-indigo-700 bg-clip-text text-transparent text-sm sm:text-base">
              TRO TOT
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 font-normal hidden sm:block">
              Tìm phòng & quản lý dễ dàng
            </span>
          </div>
        </Link>

        {/* Main nav (Desktop) */}
        <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-sm">
          <Link className="text-slate-600 hover:text-blue-600 transition-colors" to="/">
            Trang chủ
          </Link>

          <Link className="text-slate-600 hover:text-blue-600 transition-colors" to="/about">
            Giới thiệu
          </Link>

          <Link className="text-slate-600 hover:text-blue-600 transition-colors" to="/regulations">
            Quy định
          </Link>

          {/* ✅ Services tab only for guest/tenant */}
          {showServicesTab && (
            <Link className="text-slate-600 hover:text-blue-600 transition-colors" to="/services">
              Dịch vụ
            </Link>
          )}

          {isLoggedIn() && isAdmin && (
            <Link
              to="/admin/dashboard"
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg font-medium"
            >
              <span>Bảng quản trị Admin</span>
            </Link>
          )}

          {isLoggedIn() && isLandlord && (
            <Link
              to="/landlord/dashboard"
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-xl hover:from-orange-700 hover:to-amber-700 transition-all shadow-md hover:shadow-lg font-medium"
            >
              <span>Bảng điều khiển Chủ trọ</span>
            </Link>
          )}
        </nav>

        {!isDashboardRoute && (
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="md:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Mở menu"
          >
            <svg
              className="w-6 h-6 text-slate-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {showMobileMenu ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        )}

        {/* User section */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={handleSavedPostsClick}
            className="relative p-2 rounded-full hover:bg-slate-100 transition-colors"
            title="Tin đã lưu"
          >
            <svg
              className="w-6 h-6 text-slate-600 hover:text-rose-500 transition-colors"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>

          {isLoggedIn() && me ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown((v) => !v)}
                className="flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition-all hover:shadow-md"
              >
                <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-blue-500 bg-slate-200 flex-shrink-0">
                  {me.avatarUrl ? (
                    <img src={me.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-white text-sm font-semibold bg-gradient-to-br from-blue-400 to-blue-600">
                      {displayInitial}
                    </div>
                  )}
                </div>

                <div className="hidden md:block text-left max-w-[160px]">
                  <div className="text-sm font-semibold text-slate-800 truncate">
                    {displayName}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {getRoleName(me.roleId)}
                  </div>
                </div>

                <svg
                  className={`w-4 h-4 text-slate-400 transition-transform ${showDropdown ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 py-2 animate-fadeIn z-50">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-blue-500 bg-slate-200 flex-shrink-0">
                        {me.avatarUrl ? (
                          <img src={me.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full grid place-items-center text-white text-lg font-bold bg-gradient-to-br from-blue-400 to-blue-600">
                            {displayInitial}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-slate-800 truncate">{displayName}</div>
                        <div className="text-sm text-slate-500 truncate">{me.email || me.phone}</div>
                        <div className="mt-1 flex gap-1.5 flex-wrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${getRoleBadge(me.roleId).color}`}>
                            {getRoleBadge(me.roleId).text}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadge(me.status).color}`}>
                            {getStatusBadge(me.status).text}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        nav("/account");
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-blue-50 transition-colors flex items-center gap-3"
                    >
                      <span className="text-slate-700">Tài khoản của tôi</span>
                    </button>

                    {isTenant && (
                      <button
                        onClick={() => {
                          setShowDropdown(false);
                          nav("/saved-posts");
                        }}
                        className="w-full px-4 py-2 text-left text-sm hover:bg-rose-50 transition-colors flex items-center gap-3"
                      >
                        <span className="text-rose-700 font-medium">
                          Tin đã lưu
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-1 mt-1">
                    <button
                      onClick={logout}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 transition-colors text-red-600"
                    >
                      <span className="font-medium">Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/signin"
                className="px-3 sm:px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-50 transition-all text-xs sm:text-sm font-medium text-slate-700"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white transition-all text-xs sm:text-sm font-medium shadow-md hover:shadow-lg"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile menu */}
      {!isDashboardRoute && showMobileMenu && (
        <div className="md:hidden border-t border-slate-200 bg-white">
          <nav className="px-4 py-3 space-y-1">
            <Link
              to="/"
              onClick={() => setShowMobileMenu(false)}
              className="block px-4 py-2 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            >
              Trang chủ
            </Link>

            <Link
              to="/about"
              onClick={() => setShowMobileMenu(false)}
              className="block px-4 py-2 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            >
              Giới thiệu
            </Link>

            <Link
              to="/regulations"
              onClick={() => setShowMobileMenu(false)}
              className="block px-4 py-2 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            >
              Quy định
            </Link>

            {/* ✅ Services mobile tab */}
            {showServicesTab && (
              <Link
                to="/services"
                onClick={() => setShowMobileMenu(false)}
                className="block px-4 py-2 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
              >
                Dịch vụ
              </Link>
            )}
          </nav>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.16s ease-out;
        }
      `}</style>
    </header>
  );
}
