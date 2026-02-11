import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { usePageTracking } from "@/hooks/usePageTracking";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import PublicOnlyRoute from "@/components/PublicOnlyRoute";
import SupportButton from "@/components/SupportButton";
import Footer from "@/components/Footer";
import Index from "./pages/Index";
import SubmitRequest from "./pages/SubmitRequest";
import BrowseRequests from "./pages/BrowseRequests";
import MyRequests from "./pages/MyRequests";
import Auth from "./pages/Auth";
import Pricing from "./pages/Pricing";
import Dashboard from "./pages/Dashboard";
import SubscriptionSuccess from "./pages/SubscriptionSuccess";
import ShopProfile from "./pages/ShopProfile";
import About from "./pages/About";
import FAQ from "./pages/FAQ";
import Legal from "./pages/Legal";
import PartnerShops from "./pages/PartnerShops";
import InvestorPitch from "./pages/InvestorPitch";
import MediaAssets from "./pages/MediaAssets";
import JobInvoice from "./pages/JobInvoice";
import CustomerInvoiceView from "./pages/CustomerInvoiceView";
import PaymentDashboard from "./pages/PaymentDashboard";
import AccountManagerAuth from "./pages/AccountManagerAuth";
import AccountManagerDashboard from "./pages/AccountManagerDashboard";
import AccountManagerOnboarding from "./pages/AccountManagerOnboarding";
import AdminAuth from "./pages/AdminAuth";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

// Component to handle page tracking inside Router context
const PageTracker = () => {
  usePageTracking();
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <PageTracker />
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Index />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/about" element={<About />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/legal" element={<Legal />} />
            <Route path="/partner-shops" element={<PartnerShops />} />
            <Route path="/investors" element={<InvestorPitch />} />
            <Route path="/media" element={<MediaAssets />} />
            <Route path="/invoice/:requestId" element={<CustomerInvoiceView />} />
            
            {/* Auth routes - redirect if already logged in */}
            <Route path="/auth" element={
              <PublicOnlyRoute>
                <Auth />
              </PublicOnlyRoute>
            } />
            <Route path="/account-manager-login" element={
              <PublicOnlyRoute>
                <AccountManagerAuth />
              </PublicOnlyRoute>
            } />
            <Route path="/admin-login" element={
              <PublicOnlyRoute>
                <AdminAuth />
              </PublicOnlyRoute>
            } />
            
            {/* Customer routes */}
            <Route path="/submit" element={
              <ProtectedRoute requiredRoles={["customer"]}>
                <SubmitRequest />
              </ProtectedRoute>
            } />
            <Route path="/my-requests" element={
              <ProtectedRoute requiredRoles={["customer"]}>
                <MyRequests />
              </ProtectedRoute>
            } />
            
            {/* Repair shop routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute requiredRoles={["repair_shop"]}>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/subscription-success" element={
              <ProtectedRoute requiredRoles={["repair_shop"]}>
                <SubscriptionSuccess />
              </ProtectedRoute>
            } />
            <Route path="/shop-profile" element={
              <ProtectedRoute requiredRoles={["repair_shop"]}>
                <ShopProfile />
              </ProtectedRoute>
            } />
            <Route path="/browse" element={
              <ProtectedRoute requiredRoles={["repair_shop"]}>
                <BrowseRequests />
              </ProtectedRoute>
            } />
            <Route path="/job-invoice/:requestId" element={
              <ProtectedRoute requiredRoles={["repair_shop"]}>
                <JobInvoice />
              </ProtectedRoute>
            } />
            <Route path="/payments" element={
              <ProtectedRoute requiredRoles={["repair_shop"]}>
                <PaymentDashboard />
              </ProtectedRoute>
            } />
            
            {/* Account manager routes */}
            <Route path="/account-manager" element={
              <ProtectedRoute requiredRoles={["account_manager", "admin"]}>
                <AccountManagerDashboard />
              </ProtectedRoute>
            } />
            <Route path="/account-manager-onboarding" element={<AccountManagerOnboarding />} />
            
            {/* Admin routes */}
            <Route path="/admin" element={
              <ProtectedRoute requiredRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Footer />
          <SupportButton />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
