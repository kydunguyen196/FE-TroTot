// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Header from "./components/Header";
import HomePage from "./pages/HomePage";
import AccountDetail from "./pages/AccountDetail";
import RequireAuth from "./auth/RequireAuth";
import VerifyAccountPage from "./pages/VerifyAccountPage";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import PaymentApiReturn from "./pages/landlord/PaymentApiReturn";
import AboutUs from "./pages/AboutUs";
import Regulations from "./pages/Regulations";

// ✅ NEW: Services page for Guest + Tenant
import Services from "./pages/Services";

// Admin
import AdminLayout from "./layouts/AdminLayout";
import DashboardContent from "./pages/admin/DashboardContent";
import AccountsContent from "./pages/admin/AccountsContent";
import ServicesContent from "./pages/admin/ServicesContent";
import PostsContent from "./pages/admin/PostsContent";
import PostDetailContent from "./pages/admin/PostDetailContent";
import AdminTransactions from "./pages/admin/AdminTransactions";
import ServiceAccountsContent from "./pages/admin/ServiceAccountsContent";

// ✅ NEW: Admin Reports
import AdminReports from "./pages/admin/AdminReports";

// Landlord
import LandlordLayout from "./layouts/LandlordLayout";
import LandlordDashboard from "./pages/landlord/LandlordDashboard";
import LandlordServicesContent from "./pages/landlord/LandlordServicesContent";
import LandlordTransactions from "./pages/landlord/LandlordTransactions";
import MyProperties from "./pages/landlord/MyProperties";
import PropertyRooms from "./pages/landlord/PropertyRooms";
import PropertyContracts from "./pages/landlord/PropertyContracts";
import PropertyDetail from "./pages/landlord/PropertyDetail";
import LandlordPosts from "./pages/landlord/LandlordPosts";
import LandlordPostDetail from "./pages/landlord/LandlordPostDetail";

// ✅ NEW: Contract invoices page (landlord)
import ContractInvoices from "./pages/landlord/ContractInvoices";

// ✅ NEW: Landlord Reports
import LandlordReports from "./pages/landlord/LandlordReports";

// Public post detail
import PostDetail from "./pages/PostDetail";

// ✅ Trang tin đã lưu
import SavedPosts from "./pages/SavedPosts";

function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-slate-800 mb-4">404</h1>
        <p className="text-xl text-slate-600 mb-8">Page not found</p>
        <a
          href="/"
          className="inline-block px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Go Home
        </a>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />

        <Routes>
          {/* Home */}
          <Route path="/" element={<HomePage />} />

          {/* Public Pages */}
          <Route path="/about" element={<AboutUs />} />
          <Route path="/regulations" element={<Regulations />} />

          {/* ✅ NEW Public Services (Guest + Tenant see it, Landlord auto redirect in page) */}
          <Route path="/services" element={<Services />} />

          {/* Auth */}
          <Route path="/register" element={<LoginPage />} />
          <Route path="/verify" element={<VerifyAccountPage />} />
          <Route path="/signin" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Payment Return */}
          <Route
            path="/api/payment/payment-return"
            element={
              <RequireAuth>
                <PaymentApiReturn />
              </RequireAuth>
            }
          />

          {/* Account (self) */}
          <Route
            path="/account"
            element={
              <RequireAuth>
                <AccountDetail />
              </RequireAuth>
            }
          />

          {/* Saved Posts */}
          <Route
            path="/saved-posts"
            element={
              <RequireAuth>
                <SavedPosts />
              </RequireAuth>
            }
          />

          {/* ADMIN */}
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardContent />} />
            <Route path="dashboard" element={<DashboardContent />} />
            <Route path="accounts" element={<AccountsContent />} />
            <Route path="accounts/:accountId" element={<AccountDetail />} />
            <Route path="services" element={<ServicesContent />} />
            <Route path="service-accounts" element={<ServiceAccountsContent />} />
            <Route path="transactions" element={<AdminTransactions />} />
            <Route path="posts" element={<PostsContent />} />
            <Route path="posts/:postId" element={<PostDetailContent />} />
            <Route path="reports" element={<AdminReports />} />
          </Route>

          {/* LANDLORD */}
          <Route
            path="/landlord"
            element={
              <RequireAuth>
                <LandlordLayout />
              </RequireAuth>
            }
          >
            <Route index element={<LandlordDashboard />} />
            <Route path="dashboard" element={<LandlordDashboard />} />
            <Route path="services" element={<LandlordServicesContent />} />
            <Route path="transactions" element={<LandlordTransactions />} />
            <Route path="properties" element={<MyProperties />} />
            <Route path="properties/:propertyId" element={<PropertyDetail />} />
            <Route
              path="properties/:propertyId/rooms"
              element={<PropertyRooms />}
            />
            
            <Route
              path="properties/:propertyId/contracts"
              element={<PropertyContracts />}
            />
            <Route
              path="contracts/:contractId/invoices"
              element={<ContractInvoices />}
            />
            <Route path="posts" element={<LandlordPosts />} />
            <Route path="posts/:postId" element={<LandlordPostDetail />} />
            <Route path="reports" element={<LandlordReports />} />
          </Route>



          {/* Public post detail */}
          <Route path="/posts/:postId" element={<PostDetail />} />
          <Route path="/post/:postId" element={<PostDetail />} />

          {/* Redirect old */}
          <Route
            path="/properties"
            element={<Navigate to="/landlord/properties" replace />}
          />
          <Route
            path="/properties/:propertyId/rooms"
            element={<Navigate to="/landlord/properties" replace />}
          />
          <Route
            path="/properties/:propertyId/contracts"
            element={<Navigate to="/landlord/properties" replace />}
          />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        pauseOnHover
        theme="light"
      />
    </BrowserRouter>
  );
}
