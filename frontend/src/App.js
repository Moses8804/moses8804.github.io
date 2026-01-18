import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { Toaster } from "./components/ui/sonner";

// Pages
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import PlansPage from "./pages/PlansPage";
import DepositPage from "./pages/DepositPage";
import WithdrawPage from "./pages/WithdrawPage";
import TransactionsPage from "./pages/TransactionsPage";
import ReferralsPage from "./pages/ReferralsPage";
import KYCPage from "./pages/KYCPage";
import ShopPage from "./pages/ShopPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminKYC from "./pages/admin/AdminKYC";
import AdminDeposits from "./pages/admin/AdminDeposits";
import AdminWithdrawals from "./pages/admin/AdminWithdrawals";
import AdminPlans from "./pages/admin/AdminPlans";

function App() {
    return (
        <div className="App">
            <AuthProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/" element={<LandingPage />} />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/plans" element={<PlansPage />} />
                        <Route path="/deposit" element={<DepositPage />} />
                        <Route path="/withdraw" element={<WithdrawPage />} />
                        <Route path="/transactions" element={<TransactionsPage />} />
                        <Route path="/referrals" element={<ReferralsPage />} />
                        <Route path="/kyc" element={<KYCPage />} />
                        <Route path="/shop" element={<ShopPage />} />
                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/admin/users" element={<AdminUsers />} />
                        <Route path="/admin/kyc" element={<AdminKYC />} />
                        <Route path="/admin/deposits" element={<AdminDeposits />} />
                        <Route path="/admin/withdrawals" element={<AdminWithdrawals />} />
                        <Route path="/admin/plans" element={<AdminPlans />} />
                        <Route path="*" element={<Navigate to="/" />} />
                    </Routes>
                </BrowserRouter>
                <Toaster position="top-right" />
            </AuthProvider>
        </div>
    );
}

export default App;
