// src/layouts/AdminLayout.jsx
import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import { ROLE } from "../constants/roles";

export default function AdminLayout() {
  const nav = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let auth = {};
    try {
      auth = JSON.parse(localStorage.getItem("auth") || "{}");
    } catch {
      auth = {};
    }

    const me = auth.user;

    if (!me) {
      nav("/signin");
      return;
    }

    const isAllowed = me.roleId === ROLE.ADMIN;
    if (!isAllowed) {
      toast.error("⛔ Bạn không có quyền truy cập trang quản trị (Admin).");
      nav("/", { replace: true });
      return;
    }
  }, [nav]);

  // ✅ nghe event mở sidebar từ Header
  useEffect(() => {
    const fn = () => setSidebarOpen(true);
    window.addEventListener("toggle-dashboard-sidebar", fn);
    return () => window.removeEventListener("toggle-dashboard-sidebar", fn);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <DashboardSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="md:ml-64 ml-0 min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}
