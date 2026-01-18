import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
    LayoutDashboard, Users, Shield, ArrowDownCircle, ArrowUpCircle, 
    TrendingUp, LogOut, Menu, X, DollarSign, UserCheck
} from 'lucide-react';
import { adminAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const AdminLayout = ({ children, title }) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        if (!user?.is_admin) {
            navigate('/login');
        }
    }, [user, navigate]);

    if (!user?.is_admin) return null;

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', href: '/admin' },
        { icon: Users, label: 'Users', href: '/admin/users' },
        { icon: Shield, label: 'KYC Verification', href: '/admin/kyc' },
        { icon: ArrowDownCircle, label: 'Deposits', href: '/admin/deposits' },
        { icon: ArrowUpCircle, label: 'Withdrawals', href: '/admin/withdrawals' },
        { icon: TrendingUp, label: 'Investment Plans', href: '/admin/plans' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-background flex">
            <div className="noise-overlay" />
            
            {/* Sidebar */}
            <aside className={`admin-sidebar fixed lg:static inset-y-0 left-0 z-50 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300`}>
                <div className="p-6">
                    <Link to="/admin" className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                            <span className="text-primary-foreground font-bold text-xl">G</span>
                        </div>
                        <span className="text-lg font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                            Admin Panel
                        </span>
                    </Link>
                </div>

                <nav className="flex-1 px-4 space-y-1">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            to={item.href}
                            onClick={() => setSidebarOpen(false)}
                            className={`admin-nav-item ${location.pathname === item.href ? 'active' : ''}`}
                        >
                            <item.icon className="w-5 h-5" />
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="p-4 mt-auto">
                    <Link to="/" className="admin-nav-item text-white/50 hover:text-white mb-2">
                        <LayoutDashboard className="w-5 h-5" />
                        View Site
                    </Link>
                    <button onClick={handleLogout} className="admin-nav-item w-full text-red-400 hover:text-red-300">
                        <LogOut className="w-5 h-5" />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Mobile Header */}
            <div className="lg:hidden fixed top-0 left-0 right-0 z-40 glass border-b border-white/10">
                <div className="flex items-center justify-between px-4 h-16">
                    <span className="font-bold text-white">Admin Panel</span>
                    <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-white">
                        {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <main className="flex-1 p-6 lg:p-8 pt-20 lg:pt-8 overflow-auto">
                <h1 className="text-2xl font-bold text-white mb-8" style={{ fontFamily: 'Playfair Display, serif' }}>
                    {title}
                </h1>
                {children}
            </main>

            {/* Mobile Overlay */}
            {sidebarOpen && (
                <div className="lg:hidden fixed inset-0 bg-black/50 z-40" onClick={() => setSidebarOpen(false)} />
            )}
        </div>
    );
};

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            await adminAPI.seed();
            const response = await adminAPI.getStats();
            setStats(response.data);
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const statCards = [
        { label: 'Total Users', value: stats?.total_users || 0, icon: Users, color: 'from-blue-500/20 to-blue-600/10' },
        { label: 'Pending KYC', value: stats?.pending_kyc || 0, icon: Shield, color: 'from-yellow-500/20 to-yellow-600/10' },
        { label: 'Pending Deposits', value: stats?.pending_deposits || 0, icon: ArrowDownCircle, color: 'from-green-500/20 to-green-600/10' },
        { label: 'Pending Withdrawals', value: stats?.pending_withdrawals || 0, icon: ArrowUpCircle, color: 'from-red-500/20 to-red-600/10' },
        { label: 'Total Investments', value: stats?.total_investments || 0, icon: TrendingUp, color: 'from-primary/20 to-accent/10' },
        { label: 'Total Deposits (ZAR)', value: `R${(stats?.total_deposits_zar || 0).toLocaleString()}`, icon: DollarSign, color: 'from-purple-500/20 to-purple-600/10' },
    ];

    return (
        <AdminLayout title="Dashboard">
            {loading ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="h-32 bg-white/5 rounded-2xl animate-pulse" />
                    ))}
                </div>
            ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {statCards.map((stat, index) => (
                        <div key={index} className={`glass-card rounded-2xl p-6 bg-gradient-to-br ${stat.color}`}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-white/60 text-sm mb-1">{stat.label}</p>
                                    <p className="text-3xl font-bold text-white">{stat.value}</p>
                                </div>
                                <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
                                    <stat.icon className="w-6 h-6 text-white/70" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Quick Actions */}
            <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Link to="/admin/kyc" className="glass-card rounded-xl p-4 hover:border-primary/50 transition-colors">
                    <p className="text-white font-medium">Review KYC</p>
                    <p className="text-white/50 text-sm">{stats?.pending_kyc || 0} pending</p>
                </Link>
                <Link to="/admin/deposits" className="glass-card rounded-xl p-4 hover:border-primary/50 transition-colors">
                    <p className="text-white font-medium">Process Deposits</p>
                    <p className="text-white/50 text-sm">{stats?.pending_deposits || 0} pending</p>
                </Link>
                <Link to="/admin/withdrawals" className="glass-card rounded-xl p-4 hover:border-primary/50 transition-colors">
                    <p className="text-white font-medium">Process Withdrawals</p>
                    <p className="text-white/50 text-sm">{stats?.pending_withdrawals || 0} pending</p>
                </Link>
                <Link to="/admin/users" className="glass-card rounded-xl p-4 hover:border-primary/50 transition-colors">
                    <p className="text-white font-medium">Manage Users</p>
                    <p className="text-white/50 text-sm">{stats?.total_users || 0} total</p>
                </Link>
            </div>
        </AdminLayout>
    );
};

export { AdminLayout };
export default AdminDashboard;
