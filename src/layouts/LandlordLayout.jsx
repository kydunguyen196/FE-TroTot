// src/layouts/LandlordLayout.jsx
import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";

export default function LandlordLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const fn = () => setSidebarOpen(true);
    window.addEventListener("toggle-dashboard-sidebar", fn);
    return () => window.removeEventListener("toggle-dashboard-sidebar", fn);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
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
