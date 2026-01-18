import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Eye } from 'lucide-react';
import { adminAPI } from '../../lib/api';
import { AdminLayout } from './AdminDashboard';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';

const AdminDeposits = () => {
    const [deposits, setDeposits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending');
    const [viewModal, setViewModal] = useState(null);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        fetchDeposits();
    }, [filter]);

    const fetchDeposits = async () => {
        try {
            setLoading(true);
            const response = await adminAPI.getDeposits(filter === 'all' ? null : filter);
            setDeposits(response.data);
        } catch (error) {
            console.error('Failed to fetch deposits:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleProcess = async (depositId, status) => {
        setProcessing(true);
        try {
            await adminAPI.processDeposit(depositId, status);
            toast.success(`Deposit ${status}`);
            fetchDeposits();
            setViewModal(null);
        } catch (error) {
            toast.error('Failed to process deposit');
        } finally {
            setProcessing(false);
        }
    };

    return (
        <AdminLayout title="Deposits Management">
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
                ) : deposits.length === 0 ? (
                    <div className="p-16 text-center">
                        <Clock className="w-16 h-16 text-white/20 mx-auto mb-4" />
                        <p className="text-white/50">No {filter} deposits</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-dark">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Amount</th>
                                    <th>Method</th>
                                    <th>Reference</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {deposits.map((deposit) => (
                                    <tr key={deposit.id}>
                                        <td>
                                            <div>
                                                <p className="text-white font-medium">{deposit.user?.full_name}</p>
                                                <p className="text-white/50 text-sm">{deposit.user?.email}</p>
                                            </div>
                                        </td>
                                        <td>
                                            <p className="text-white font-bold">
                                                {deposit.currency === 'ZAR' ? 'R' : ''}{deposit.amount?.toLocaleString()}
                                                {deposit.currency === 'USDT' ? ' USDT' : ''}
                                            </p>
                                        </td>
                                        <td className="text-white capitalize">{deposit.payment_method?.replace('_', ' ')}</td>
                                        <td className="text-white/50 font-mono text-sm">{deposit.transaction_reference || '-'}</td>
                                        <td className="text-white/50">{new Date(deposit.created_at).toLocaleDateString()}</td>
                                        <td>
                                            <span className={`badge badge-${deposit.status}`}>{deposit.status}</span>
                                        </td>
                                        <td>
                                            {deposit.status === 'pending' ? (
                                                <div className="flex gap-2">
                                                    <Button
                                                        onClick={() => handleProcess(deposit.id, 'approved')}
                                                        size="sm"
                                                        className="bg-green-600 hover:bg-green-700"
                                                    >
                                                        <CheckCircle className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        onClick={() => handleProcess(deposit.id, 'rejected')}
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

export default AdminDeposits;
