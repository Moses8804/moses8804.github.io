import { useState, useEffect } from 'react';
import { ArrowDownCircle, ArrowUpCircle, TrendingUp, History } from 'lucide-react';
import { transactionsAPI } from '../lib/api';
import { DashboardLayout } from './DashboardPage';

const TransactionsPage = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        fetchTransactions();
    }, []);

    const fetchTransactions = async () => {
        try {
            const response = await transactionsAPI.getAll(100);
            setTransactions(response.data);
        } catch (error) {
            console.error('Failed to fetch transactions:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredTransactions = filter === 'all' 
        ? transactions 
        : transactions.filter(t => t.type === filter);

    const getIcon = (type) => {
        switch (type) {
            case 'deposit': return ArrowDownCircle;
            case 'withdrawal': return ArrowUpCircle;
            case 'investment': return TrendingUp;
            default: return History;
        }
    };

    const getColor = (type) => {
        switch (type) {
            case 'deposit': return 'text-green-400 bg-green-500/20';
            case 'withdrawal': return 'text-red-400 bg-red-500/20';
            case 'investment': return 'text-primary bg-primary/20';
            default: return 'text-white/50 bg-white/5';
        }
    };

    return (
        <DashboardLayout title="Transaction History">
            {/* Filters */}
            <div className="flex flex-wrap gap-2 mb-8">
                {['all', 'deposit', 'withdrawal', 'investment'].map((type) => (
                    <button
                        key={type}
                        onClick={() => setFilter(type)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                            filter === type
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-white/5 text-white/70 hover:bg-white/10'
                        }`}
                        data-testid={`filter-${type}`}
                    >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                ))}
            </div>

            {/* Transactions List */}
            <div className="glass-card rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 space-y-4">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="h-20 bg-white/5 rounded-lg animate-pulse" />
                        ))}
                    </div>
                ) : filteredTransactions.length === 0 ? (
                    <div className="p-16 text-center">
                        <History className="w-16 h-16 text-white/20 mx-auto mb-4" />
                        <p className="text-white/50 text-lg">No transactions found</p>
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {filteredTransactions.map((tx) => {
                            const Icon = getIcon(tx.type);
                            const colorClass = getColor(tx.type);
                            
                            return (
                                <div key={tx.id} className="p-4 hover:bg-white/5 transition-colors">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClass.split(' ')[1]}`}>
                                                <Icon className={`w-6 h-6 ${colorClass.split(' ')[0]}`} />
                                            </div>
                                            <div>
                                                <p className="text-white font-medium capitalize">
                                                    {tx.type}
                                                    {tx.type === 'investment' && tx.plan_name && ` - ${tx.plan_name}`}
                                                </p>
                                                <p className="text-white/50 text-sm">
                                                    {new Date(tx.created_at).toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className={`font-bold text-lg ${tx.type === 'withdrawal' ? 'text-red-400' : 'text-green-400'}`}>
                                                {tx.type === 'withdrawal' ? '-' : '+'}
                                                {tx.currency === 'ZAR' ? 'R' : ''}{tx.amount?.toLocaleString()}
                                                {tx.currency === 'USDT' ? ' USDT' : ''}
                                            </p>
                                            <span className={`badge badge-${tx.status}`}>{tx.status}</span>
                                        </div>
                                    </div>
                                    {tx.type === 'investment' && (
                                        <div className="mt-3 ml-16 flex gap-4 text-sm text-white/50">
                                            <span>ROI: <strong className="text-primary">{tx.roi_percentage}%</strong></span>
                                            <span>Duration: {tx.duration_days} days</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default TransactionsPage;
