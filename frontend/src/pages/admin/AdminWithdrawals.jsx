import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { adminAPI } from '../../lib/api';
import { AdminLayout } from './AdminDashboard';
import { Button } from '../../components/ui/button';
import { toast } from 'sonner';

const AdminWithdrawals = () => {
    const [withdrawals, setWithdrawals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending');
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        fetchWithdrawals();
    }, [filter]);

    const fetchWithdrawals = async () => {
        try {
            setLoading(true);
            const response = await adminAPI.getWithdrawals(filter === 'all' ? null : filter);
            setWithdrawals(response.data);
        } catch (error) {
            console.error('Failed to fetch withdrawals:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleProcess = async (withdrawalId, status) => {
        setProcessing(true);
        try {
            await adminAPI.processWithdrawal(withdrawalId, status);
            toast.success(`Withdrawal ${status}`);
            fetchWithdrawals();
        } catch (error) {
            toast.error('Failed to process withdrawal');
        } finally {
            setProcessing(false);
        }
    };

    return (
        <AdminLayout title="Withdrawals Management">
            <div className="mb-6 flex flex-wrap gap-2">
                {['pending', 'approved', 'rejected', 'all'].map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-colors ${
                            filter === f
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-white/5 text-white/70 hover:bg-white/10'
                        }`}
                    >
                        {f}
                    </button>
                ))}
            </div>

            <div className="glass-card rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-20 bg-white/5 rounded-lg animate-pulse" />
                        ))}
                    </div>
                ) : withdrawals.length === 0 ? (
                    <div className="p-16 text-center">
                        <Clock className="w-16 h-16 text-white/20 mx-auto mb-4" />
                        <p className="text-white/50">No {filter} withdrawals</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-dark">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Amount</th>
                                    <th>Method</th>
                                    <th>Destination</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {withdrawals.map((w) => (
                                    <tr key={w.id}>
                                        <td>
                                            <div>
                                                <p className="text-white font-medium">{w.user?.full_name}</p>
                                                <p className="text-white/50 text-sm">{w.user?.email}</p>
                                            </div>
                                        </td>
                                        <td>
                                            <p className="text-red-400 font-bold">
                                                -{w.currency === 'ZAR' ? 'R' : ''}{w.amount?.toLocaleString()}
                                                {w.currency === 'USDT' ? ' USDT' : ''}
                                            </p>
                                        </td>
                                        <td className="text-white capitalize">{w.payment_method?.replace('_', ' ')}</td>
                                        <td>
                                            {w.wallet_address ? (
                                                <p className="text-white/50 font-mono text-xs truncate max-w-32">{w.wallet_address}</p>
                                            ) : (
                                                <div className="text-sm">
                                                    <p className="text-white">{w.bank_name}</p>
                                                    <p className="text-white/50">{w.account_number}</p>
                                                </div>
                                            )}
                                        </td>
                                        <td className="text-white/50">{new Date(w.created_at).toLocaleDateString()}</td>
                                        <td>
                                            <span className={`badge badge-${w.status}`}>{w.status}</span>
                                        </td>
                                        <td>
                                            {w.status === 'pending' ? (
                                                <div className="flex gap-2">
                                                    <Button
                                                        onClick={() => handleProcess(w.id, 'approved')}
                                                        disabled={processing}
                                                        size="sm"
                                                        className="bg-green-600 hover:bg-green-700"
                                                    >
                                                        <CheckCircle className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        onClick={() => handleProcess(w.id, 'rejected')}
                                                        disabled={processing}
                                                        size="sm"
                                                        variant="destructive"
                                                    >
                                                        <XCircle className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <span className="text-white/30">Processed</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
};

export default AdminWithdrawals;
