import { useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

/**
 * Sidebar dùng chung cho Admin/Landlord
 * - Desktop (md+): luôn mở fixed
 * - Mobile: dạng drawer, cần isOpen + onClose từ Layout
 */
export default function DashboardSidebar({ isOpen = false, onClose }) {
  const loc = useLocation();
  const currentPath = loc.pathname;

  // Parse propertyId nếu đang ở /landlord/properties/:id/(rooms|contracts)?
  const { propertyId } = useMemo(() => {
    const m = currentPath.match(
      /^\/landlord\/properties\/(\d+)(?:\/(rooms|contracts))?/i
    );
    return { propertyId: m ? m[1] : null };
  }, [currentPath]);

  const isAdmin = currentPath.startsWith("/admin");
  const isLandlord = currentPath.startsWith("/landlord");

  const [expandedSections, setExpandedSections] = useState({
    "account-management": true,
    "property-management": true,
    "room-management": true,
    "contract-management": true,
    "service-management": true,
    "post-management": true,
    "transaction-management": true,
    "report-management": true,
  });

  const toggle = (k) =>
    setExpandedSections((p) => ({
      ...p,
      [k]: !p[k],
    }));

  const sectionHeader =
    "w-full text-left px-4 py-3 rounded-lg hover:bg-slate-700/50 transition-all flex items-center justify-between text-slate-300";

  const itemClass = ({ isActive }) =>
    `w-full text-left px-4 py-2 text-sm rounded-lg hover:bg-slate-700/50 transition-all flex items-center gap-2 ${
      isActive ? "text-white bg-slate-700/30" : "text-slate-400 hover:text-white"
    }`;

  if (!isAdmin && !isLandlord) return null;

  return (
    <>
      {/* Overlay mobile */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 z-40 md:hidden transition-opacity ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      <aside
        className={`
          w-64 bg-gradient-to-b from-slate-800 to-slate-900 text-white shadow-xl
          h-screen fixed left-0 top-0 overflow-y-auto z-50
          transform transition-transform duration-200
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        <div className="p-6">
          {/* Mobile close button */}
          <div className="md:hidden flex justify-end mb-2">
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-700/50"
              aria-label="Đóng menu"
            >
              <svg
                className="w-6 h-6 text-slate-200"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Brand */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg
                ${isAdmin ? "bg-gradient-to-br from-blue-500 to-blue-700" : "bg-gradient-to-br from-orange-500 to-amber-700"}`}
              >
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
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-blue-400 to-blue-200 bg-clip-text text-transparent">
                  TRO TOT
                </h1>
                <p className="text-xs text-slate-400">
                  {isAdmin ? "Bảng quản trị" : "Bảng điều khiển"}
                </p>
              </div>
            </div>
            <div className="h-px bg-gradient-to-r from-slate-700 via-slate-600 to-transparent" />
          </div>

          <nav className="space-y-1">
            {/* ================= ADMIN ================= */}
            {isAdmin && (
              <>
                {/* Dashboard */}
                <NavLink
                  to="/admin/dashboard"
                  className={({ isActive }) =>
                    `w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3 ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-lg"
                        : "hover:bg-slate-700/50 text-slate-300"
                    }`
                  }
                  onClick={onClose}
                >
                  <GridIcon />
                  <span className="font-medium">Tổng quan hệ thống</span>
                </NavLink>

                {/* Account Management */}
                <SectionTitle text="Quản lý tài khoản" />
                <div>
                  <button
                    onClick={() => toggle("account-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <UsersIcon />
                      <span className="font-medium">Tài khoản người dùng</span>
                    </div>
                    <Caret open={expandedSections["account-management"]} />
                  </button>
                  {expandedSections["account-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink
                        to="/admin/accounts"
                        className={itemClass}
                        onClick={onClose}
                      >
                        <Dot /> Danh sách tài khoản
                      </NavLink>
                    </div>
                  )}
                </div>

                {/* Service Management */}
                <SectionTitle text="Quản lý gói dịch vụ" />
                <div>
                  <button
                    onClick={() => toggle("service-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <ShieldIcon />
                      <span className="font-medium">Gói dịch vụ</span>
                    </div>
                    <Caret open={expandedSections["service-management"]} />
                  </button>
                  {expandedSections["service-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink
                        to="/admin/services"
                        className={itemClass}
                        onClick={onClose}
                      >
                        <Dot /> Quản lý dịch vụ
                      </NavLink>
                    </div>
                  )}
                </div>

                {/* Transaction Management */}
                <SectionTitle text="Quản lý giao dịch" />
                <div>
                  <button
                    onClick={() => toggle("transaction-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <CreditCardIcon />
                      <span className="font-medium">Giao dịch</span>
                    </div>
                    <Caret open={expandedSections["transaction-management"]} />
                  </button>
                  {expandedSections["transaction-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink
                        to="/admin/transactions"
                        className={itemClass}
                        onClick={onClose}
                      >
                        <Dot /> Tất cả giao dịch
                      </NavLink>
                    </div>
                  )}
                </div>

                {/* Post Management */}
                <SectionTitle text="Quản lý bài đăng" />
                <div>
                  <button
                    onClick={() => toggle("post-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <PostIcon />
                      <span className="font-medium">Bài đăng</span>
                    </div>
                    <Caret open={expandedSections["post-management"]} />
                  </button>
                  {expandedSections["post-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink to="/admin/posts" className={itemClass} onClick={onClose}>
                        <Dot /> Duyệt bài đăng
                      </NavLink>
                      <NavLink to="/admin/service-accounts" className={itemClass} onClick={onClose}>
                        <Dot /> Tài khoản dịch vụ
                      </NavLink>
                    </div>
                  )}
                </div>

                {/* Reports */}
                <SectionTitle text="Báo cáo" />
                <div>
                  <button
                    onClick={() => toggle("report-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <ChartIcon />
                      <span className="font-medium">Thống kê báo cáo</span>
                    </div>
                    <Caret open={expandedSections["report-management"]} />
                  </button>
                  {expandedSections["report-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink to="/admin/reports" className={itemClass} onClick={onClose}>
                        <Dot /> Báo cáo tổng quan
                      </NavLink>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= LANDLORD ================= */}
            {isLandlord && (
              <>
                <NavLink
                  to="/landlord/dashboard"
                  className={({ isActive }) =>
                    `w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3 ${
                      isActive
                        ? "bg-orange-600 text-white shadow-lg"
                        : "hover:bg-slate-700/50 text-slate-300"
                    }`
                  }
                  onClick={onClose}
                >
                  <GridIcon />
                  <span className="font-medium">Tổng quan của tôi</span>
                </NavLink>

                <SectionTitle text="Bất động sản" />
                <div>
                  <button
                    onClick={() => toggle("property-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <HomeIcon />
                      <span className="font-medium">Quản lý tài sản</span>
                    </div>
                    <Caret open={expandedSections["property-management"]} />
                  </button>

                  {expandedSections["property-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink
                        to="/landlord/properties"
                        className={itemClass}
                        onClick={onClose}
                      >
                        <Dot /> Danh sách nhà trọ
                      </NavLink>

                      {propertyId && (
                        <>
                          <NavLink
                            to={`/landlord/properties/${propertyId}/rooms`}
                            className={itemClass}
                            onClick={onClose}
                          >
                            <Dot /> Quản lý phòng
                          </NavLink>
                          <NavLink
                            to={`/landlord/properties/${propertyId}/contracts`}
                            className={itemClass}
                            onClick={onClose}
                          >
                            <Dot /> Quản lý hợp đồng
                          </NavLink>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <SectionTitle text="Dịch vụ & đăng ký" />
                <div>
                  <button
                    onClick={() => toggle("service-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <ShieldIcon />
                      <span className="font-medium">Gói dịch vụ</span>
                    </div>
                    <Caret open={expandedSections["service-management"]} />
                  </button>
                  {expandedSections["service-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink
                        to="/landlord/services"
                        className={itemClass}
                        onClick={onClose}
                      >
                        <Dot /> Danh sách gói dịch vụ
                      </NavLink>
                    </div>
                  )}
                </div>

                <SectionTitle text="Giao dịch" />
                <div>
                  <button
                    onClick={() => toggle("transaction-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <CreditCardIcon />
                      <span className="font-medium">Lịch sử giao dịch</span>
                    </div>
                    <Caret open={expandedSections["transaction-management"]} />
                  </button>
                  {expandedSections["transaction-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink
                        to="/landlord/transactions"
                        className={itemClass}
                        onClick={onClose}
                      >
                        <Dot /> Giao dịch của tôi
                      </NavLink>
                    </div>
                  )}
                </div>

                <SectionTitle text="Bài đăng" />
                <div>
                  <button
                    onClick={() => toggle("post-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <PostIcon />
                      <span className="font-medium">Quản lý bài đăng</span>
                    </div>
                    <Caret open={expandedSections["post-management"]} />
                  </button>
                  {expandedSections["post-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink
                        to="/landlord/posts"
                        className={itemClass}
                        onClick={onClose}
                      >
                        <Dot /> Bài đăng của tôi
                      </NavLink>
                    </div>
                  )}
                </div>

                <SectionTitle text="Báo cáo" />
                <div>
                  <button
                    onClick={() => toggle("report-management")}
                    className={sectionHeader}
                  >
                    <div className="flex items-center gap-3">
                      <ChartIcon />
                      <span className="font-medium">Thống kê báo cáo</span>
                    </div>
                    <Caret open={expandedSections["report-management"]} />
                  </button>
                  {expandedSections["report-management"] && (
                    <div className="ml-4 mt-1 space-y-1">
                      <NavLink
                        to="/landlord/reports"
                        className={itemClass}
                        onClick={onClose}
                      >
                        <Dot /> Báo cáo của tôi
                      </NavLink>
                    </div>
                  )}
                </div>
              </>
            )}
          </nav>
        </div>
      </aside>
    </>
  );
}

/* ---------- Small UI helpers ---------- */
function SectionTitle({ text }) {
  return (
    <div className="pt-6 pb-2">
      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-4">
        {text}
      </div>
    </div>
  );
}
function Dot() {
  return <span className="w-1.5 h-1.5 bg-slate-500 rounded-full" />;
}
function Caret({ open }) {
  return (
    <svg
      className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );
}

/* ---------- Icons ---------- */
const GridIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
);
const UsersIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);
const ShieldIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);
const CreditCardIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M4 6h16M4 18h16M6 12h.01M18 12h.01M12 8c-1.657 0-3 .843-3 1.88v4.24C9 15.157 10.343 16 12 16s3-.843 3-1.88v-4.24C15 8.843 13.657 8 12 8z" />
  </svg>
);
const PostIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M9 5h6M9 9h3m-7 4h12M5 5h.01M5 9h.01M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);
const ChartIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M9 17v-6m4 6V7m4 10V9M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z" />
  </svg>
);
const HomeIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);
