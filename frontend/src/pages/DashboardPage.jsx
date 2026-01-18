import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
    LayoutDashboard, TrendingUp, Wallet, ArrowDownCircle, ArrowUpCircle, 
    History, Users, Shield, Store, LogOut, Menu, X, Bell, ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { transactionsAPI, investmentsAPI } from '../lib/api';
import { Button } from '../components/ui/button';

const DashboardLayout = ({ children, title }) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        if (!user) {
            navigate('/login');
        }
    }, [user, navigate]);

    if (!user) return null;

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
        { icon: TrendingUp, label: 'Investment Plans', href: '/plans' },
        { icon: ArrowDownCircle, label: 'Deposit', href: '/deposit' },
        { icon: ArrowUpCircle, label: 'Withdraw', href: '/withdraw' },
        { icon: History, label: 'Transactions', href: '/transactions' },
        { icon: Users, label: 'Referrals', href: '/referrals' },
        { icon: Shield, label: 'KYC Verification', href: '/kyc' },
        { icon: Store, label: 'Gold Shop', href: '/shop' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-background">
            <div className="noise-overlay" />
            
            {/* Mobile Header */}
            <div className="lg:hidden fixed top-0 left-0 right-0 z-50 glass border-b border-white/10">
                <div className="flex items-center justify-between px-4 h-16">
                    <Link to="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                            <span className="text-primary-foreground font-bold">G</span>
                        </div>
                        <span className="font-bold text-white">Golden Ladies</span>
                    </Link>
                    <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-white">
                        {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Sidebar */}
            <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
                <Link to="/" className="flex items-center gap-3 mb-8">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                        <span className="text-primary-foreground font-bold text-xl">G</span>
                    </div>
                    <span className="text-lg font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                        Golden Ladies
                    </span>
                </Link>

                {/* User Info */}
                <div className="glass-card rounded-xl p-4 mb-6">
                    <p className="text-white font-medium truncate">{user.full_name}</p>
                    <p className="text-white/50 text-sm truncate">{user.email}</p>
                    <div className={`kyc-badge ${user.kyc_status} mt-2`}>
                        <Shield className="w-3 h-3" />
                        KYC: {user.kyc_status}
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 space-y-1">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            to={item.href}
                            onClick={() => setSidebarOpen(false)}
                            className={`sidebar-link ${location.pathname === item.href ? 'active' : ''}`}
                            data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                        >
                            <item.icon className="w-5 h-5" />
                            {item.label}
                        </Link>
                    ))}
                </nav>

                {/* Logout */}
                <button onClick={handleLogout} className="sidebar-link text-red-400 hover:text-red-300 mt-auto" data-testid="logout-btn">
                    <LogOut className="w-5 h-5" />
                    Logout
                </button>
            </aside>

            {/* Main Content */}
            <main className="dashboard-content pt-20 lg:pt-0">
                {/* Desktop Header */}
                <div className="hidden lg:flex items-center justify-between mb-8">
                    <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                        {title}
                    </h1>
                    <div className="flex items-center gap-4">
                        <button className="p-2 glass rounded-lg hover:bg-white/10 transition-colors">
                            <Bell className="w-5 h-5 text-white/70" />
                        </button>
                        <div className="flex items-center gap-3">
                            <div className="text-right">
                                <p className="text-white font-medium">{user.full_name}</p>
                                <p className="text-white/50 text-sm">{user.email}</p>
                            </div>
                            <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                                <span className="text-primary font-bold">{user.full_name?.charAt(0)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Mobile Title */}
                <h1 className="lg:hidden text-xl font-bold text-white mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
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

const DashboardPage = () => {
    const { user, refreshUser } = useAuth();
    const [investments, setInvestments] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [invRes, transRes] = await Promise.all([
                investmentsAPI.getAll(),
                transactionsAPI.getAll(5),
            ]);
            setInvestments(invRes.data);
            setTransactions(transRes.data);
            await refreshUser();
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount, currency = 'ZAR') => {
        return currency === 'ZAR' ? `R${amount?.toLocaleString() || 0}` : `${amount?.toLocaleString() || 0} USDT`;
    };

    const stats = [
        { label: 'ZAR Balance', value: formatCurrency(user?.balance_zar), color: 'from-green-500/20 to-green-600/10' },
        { label: 'USDT Balance', value: formatCurrency(user?.balance_usdt, 'USDT'), color: 'from-blue-500/20 to-blue-600/10' },
        { label: 'Total Invested', value: formatCurrency(user?.total_invested), color: 'from-primary/20 to-accent/10' },
        { label: 'Total Earnings', value: formatCurrency(user?.total_earnings), color: 'from-purple-500/20 to-purple-600/10' },
    ];

    return (
        <DashboardLayout title="Dashboard">
            {/* Stats */}
            <div className="stats-grid mb-8">
                {stats.map((stat, index) => (
                    <div key={index} className={`stat-card bg-gradient-to-br ${stat.color}`}>
                        <p className="text-white/60 text-sm mb-2">{stat.label}</p>
                        <p className="text-2xl font-bold text-white">{stat.value}</p>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="grid md:grid-cols-2 gap-4 mb-8">
                <Link to="/deposit" className="glass-card rounded-xl p-6 hover:border-primary/50 transition-colors group">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                                <ArrowDownCircle className="w-6 h-6 text-green-400" />
                            </div>
                            <div>
                                <h3 className="text-white font-semibold">Deposit Funds</h3>
                                <p className="text-white/50 text-sm">Add money to your wallet</p>
                            </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-white/30 group-hover:text-primary transition-colors" />
                    </div>
                </Link>
                <Link to="/plans" className="glass-card rounded-xl p-6 hover:border-primary/50 transition-colors group">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                                <TrendingUp className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                                <h3 className="text-white font-semibold">Invest Now</h3>
                                <p className="text-white/50 text-sm">Browse investment plans</p>
                            </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-white/30 group-hover:text-primary transition-colors" />
                    </div>
                </Link>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
                {/* Active Investments */}
                <div className="glass-card rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold text-white">Active Investments</h2>
                        <Link to="/plans" className="text-primary text-sm hover:text-accent">View All</Link>
                    </div>
                    {loading ? (
                        <div className="space-y-4">
                            {[1, 2].map((i) => (
                                <div key={i} className="h-20 bg-white/5 rounded-lg animate-pulse" />
                            ))}
                        </div>
                    ) : investments.length === 0 ? (
                        <div className="text-center py-8">
                            <TrendingUp className="w-12 h-12 text-white/20 mx-auto mb-3" />
                            <p className="text-white/50">No active investments</p>
                            <Link to="/plans">
                                <Button className="btn-gold mt-4">Start Investing</Button>
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {investments.slice(0, 3).map((inv) => {
                                const startDate = new Date(inv.start_date || inv.created_at);
                                const now = new Date();
                                const daysPassed = Math.floor((now - startDate) / (1000 * 60 * 60 * 24));
                                const daysRemaining = Math.max(0, inv.duration_days - daysPassed);
                                const dailyProfit = (inv.amount * inv.roi_percentage / 100) / inv.duration_days;
                                const totalEarned = dailyProfit * Math.min(daysPassed, inv.duration_days);
                                const progress = Math.min(100, (daysPassed / inv.duration_days) * 100);
                                
                                return (
                                    <div key={inv.id} className="p-4 bg-white/5 rounded-xl border border-white/10">
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <p className="text-white font-medium">{inv.plan_name}</p>
                                                <p className="text-primary text-lg font-bold">
                                                    {inv.currency === 'ZAR' ? 'R' : ''}{inv.amount.toLocaleString()}{inv.currency === 'USDT' ? ' USDT' : ''}
                                                </p>
                                            </div>
                                            <span className={`badge ${inv.status === 'active' ? 'badge-active' : 'badge-approved'}`}>
                                                {inv.status}
                                            </span>
                                        </div>
                                        
                                        {/* Progress Bar */}
                                        <div className="mb-3">
                                            <div className="flex justify-between text-xs text-white/50 mb-1">
                                                <span>Progress</span>
                                                <span>{Math.round(progress)}%</span>
                                            </div>
                                            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                                <div 
                                                    className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all"
                                                    style={{ width: `${progress}%` }}
                                                />
                                            </div>
                                        </div>
                                        
                                        {/* Stats */}
                                        <div className="grid grid-cols-3 gap-2 text-center">
                                            <div className="bg-white/5 rounded-lg p-2">
                                                <p className="text-xs text-white/50">Daily Profit</p>
                                                <p className="text-green-400 font-bold text-sm">+R{dailyProfit.toFixed(2)}</p>
                                            </div>
                                            <div className="bg-white/5 rounded-lg p-2">
                                                <p className="text-xs text-white/50">Earned</p>
                                                <p className="text-primary font-bold text-sm">R{totalEarned.toFixed(2)}</p>
                                            </div>
                                            <div className="bg-white/5 rounded-lg p-2">
                                                <p className="text-xs text-white/50">Days Left</p>
                                                <p className="text-white font-bold text-sm">{daysRemaining}</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Recent Transactions */}
                <div className="glass-card rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold text-white">Recent Transactions</h2>
                        <Link to="/transactions" className="text-primary text-sm hover:text-accent">View All</Link>
                    </div>
                    {loading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-16 bg-white/5 rounded-lg animate-pulse" />
                            ))}
                        </div>
                    ) : transactions.length === 0 ? (
                        <div className="text-center py-8">
                            <History className="w-12 h-12 text-white/20 mx-auto mb-3" />
                            <p className="text-white/50">No transactions yet</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {transactions.map((tx) => (
                                <div key={tx.id} className="transaction-item">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                            tx.type === 'deposit' ? 'bg-green-500/20' :
                                            tx.type === 'withdrawal' ? 'bg-red-500/20' : 'bg-primary/20'
                                        }`}>
                                            {tx.type === 'deposit' ? <ArrowDownCircle className="w-5 h-5 text-green-400" /> :
                                             tx.type === 'withdrawal' ? <ArrowUpCircle className="w-5 h-5 text-red-400" /> :
                                             <TrendingUp className="w-5 h-5 text-primary" />}
                                        </div>
                                        <div>
                                            <p className="text-white font-medium capitalize">{tx.type}</p>
                                            <p className="text-white/50 text-xs">{new Date(tx.created_at).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className={`font-medium ${tx.type === 'withdrawal' ? 'text-red-400' : 'text-green-400'}`}>
                                            {tx.type === 'withdrawal' ? '-' : '+'}{tx.currency === 'ZAR' ? 'R' : ''}{tx.amount?.toLocaleString()}{tx.currency === 'USDT' ? ' USDT' : ''}
                                        </p>
                                        <span className={`badge badge-${tx.status}`}>{tx.status}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
};

export { DashboardLayout };
export default DashboardPage;
