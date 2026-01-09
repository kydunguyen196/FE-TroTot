// src/components/dashboard/LandlordSidebar.jsx
import { useState } from "react";
import { NavLink } from "react-router-dom";

export default function LandlordSidebar() {
  const [expandedSections, setExpandedSections] = useState({
    "property-management": true,
    "service-management": true,
  });

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const sectionHeader =
    "w-full text-left px-4 py-3 rounded-lg hover:bg-slate-700/50 transition-all flex items-center justify-between text-slate-300";
  const itemClass = ({ isActive }) =>
    `w-full text-left px-4 py-2 text-sm rounded-lg hover:bg-slate-700/50 transition-all flex items-center gap-2 ${
      isActive ? "text-white bg-slate-700/30" : "text-slate-400 hover:text-white"
    }`;

  return (
    <aside className="w-64 bg-gradient-to-b from-slate-800 to-slate-900 text-white flex-shrink-0 shadow-xl h-screen fixed left-0 top-0 overflow-y-auto">
      <div className="p-6">
        {/* Logo/Brand */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-700 rounded-full flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-orange-400 to-orange-200 bg-clip-text text-transparent">
                AccommoFind
              </h1>
              <p className="text-xs text-slate-400">Landlord Panel</p>
            </div>
          </div>
          <div className="h-px bg-gradient-to-r from-slate-700 via-slate-600 to-transparent"></div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1">
          {/* Dashboard Overview */}
          <NavLink
            to="/landlord/dashboard"
            className={({ isActive }) =>
              `w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3 ${
                isActive ? "bg-orange-600 text-white shadow-lg" : "hover:bg-slate-700/50 text-slate-300"
              }`
            }
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
              />
            </svg>
            <span className="font-medium">Dashboard Overview</span>
          </NavLink>

          {/* Divider */}
          <div className="pt-6 pb-2">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-4">
              Property Management
            </div>
          </div>

          {/* Property Management */}
          <div>
            <button onClick={() => toggleSection("property-management")} className={sectionHeader}>
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
                <span className="font-medium">Property Management</span>
              </div>
              <svg
                className={`w-4 h-4 transition-transform ${
                  expandedSections["property-management"] ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {expandedSections["property-management"] && (
              <div className="ml-4 mt-1 space-y-1">
                <NavLink to="/properties" className={itemClass}>
                  <span className="w-1.5 h-1.5 bg-slate-500 rounded-full"></span>
                  My Properties
                </NavLink>
              </div>
            )}
          </div>

          {/* Service Management */}
          <div>
            <button onClick={() => toggleSection("service-management")} className={sectionHeader}>
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span className="font-medium">Service Management</span>
              </div>
              <svg
                className={`w-4 h-4 transition-transform ${
                  expandedSections["service-management"] ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {expandedSections["service-management"] && (
              <div className="ml-4 mt-1 space-y-1">
                <NavLink to="/landlord/services" className={itemClass}>
                  <span className="w-1.5 h-1.5 bg-slate-500 rounded-full"></span>
                  Browse & Register Services
                </NavLink>
              </div>
            )}
          </div>
        </nav>
      </div>
    </aside>
  );
}

