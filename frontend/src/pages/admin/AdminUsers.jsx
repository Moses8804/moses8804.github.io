import { useState, useEffect } from 'react';
import { Search, MoreVertical, UserCheck, UserX, Wallet } from 'lucide-react';
import { adminAPI } from '../../lib/api';
import { AdminLayout } from './AdminDashboard';
import { Button } from '../../components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';

const AdminUsers = () => {
    const [users, setUsers] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [addBalanceModal, setAddBalanceModal] = useState(null);
    const [balanceAmount, setBalanceAmount] = useState('');
    const [balanceCurrency, setBalanceCurrency] = useState('ZAR');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const response = await adminAPI.getUsers(0, 100);
            setUsers(response.data.users);
            setTotal(response.data.total);
        } catch (error) {
            console.error('Failed to fetch users:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = async (userId) => {
        try {
            const response = await adminAPI.toggleUserStatus(userId);
            setUsers(users.map(u => u.id === userId ? { ...u, is_active: response.data.is_active } : u));
            toast.success(response.data.message);
        } catch (error) {
            toast.error('Failed to update user status');
        }
    };

    const handleAddBalance = async () => {
        if (!balanceAmount || parseFloat(balanceAmount) <= 0) {
            toast.error('Enter a valid amount');
            return;
        }
        try {
            await adminAPI.addUserBalance(addBalanceModal.id, parseFloat(balanceAmount), balanceCurrency);
            toast.success(`Added ${balanceCurrency === 'ZAR' ? 'R' : ''}${balanceAmount}${balanceCurrency === 'USDT' ? ' USDT' : ''} to user`);
            setAddBalanceModal(null);
            setBalanceAmount('');
            fetchUsers();
        } catch (error) {
            toast.error('Failed to add balance');
        }
    };

    const filteredUsers = users.filter(u => 
        u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <AdminLayout title="Users Management">
            <div className="mb-6 flex flex-wrap gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search users..."
                        className="form-input pl-12 w-full"
                    />
                </div>
                <p className="text-white/50 self-center">Total: {total} users</p>
            </div>

            <div className="glass-card rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 space-y-4">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="h-16 bg-white/5 rounded-lg animate-pulse" />
                        ))}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-dark">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>KYC Status</th>
                                    <th>Balance</th>
                                    <th>Invested</th>
                                    <th>Status</th>
                                    <th>Joined</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.map((user) => (
                                    <tr key={user.id}>
                                        <td>
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                                                    <span className="text-primary font-bold">{user.full_name?.charAt(0)}</span>
                                                </div>
                                                <div>
                                                    <p className="text-white font-medium">{user.full_name}</p>
                                                    <p className="text-white/50 text-sm">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`badge badge-${user.kyc_status}`}>{user.kyc_status}</span>
                                        </td>
                                        <td>
                                            <p className="text-white">R{user.balance_zar?.toLocaleString()}</p>
                                            <p className="text-white/50 text-sm">{user.balance_usdt?.toLocaleString()} USDT</p>
                                        </td>
                                        <td className="text-white">R{user.total_invested?.toLocaleString()}</td>
                                        <td>
                                            <span className={`badge ${user.is_active ? 'badge-approved' : 'badge-rejected'}`}>
                                                {user.is_active ? 'Active' : 'Suspended'}
                                            </span>
                                        </td>
                                        <td className="text-white/50">{new Date(user.created_at).toLocaleDateString()}</td>
                                        <td>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <button className="p-2 hover:bg-white/10 rounded-lg">
                                                        <MoreVertical className="w-5 h-5 text-white/50" />
                                                    </button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="bg-card border-border">
                                                    <DropdownMenuItem onClick={() => setAddBalanceModal(user)} className="cursor-pointer">
                                                        <Wallet className="w-4 h-4 mr-2" /> Add Balance
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleToggleStatus(user.id)} className="cursor-pointer">
                                                        {user.is_active ? (
                                                            <><UserX className="w-4 h-4 mr-2" /> Suspend User</>
                                                        ) : (
                                                            <><UserCheck className="w-4 h-4 mr-2" /> Activate User</>
                                                        )}
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Balance Modal */}
            <Dialog open={!!addBalanceModal} onOpenChange={() => setAddBalanceModal(null)}>
                <DialogContent className="bg-card border-border text-white max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Add Balance to {addBalanceModal?.full_name}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                        <div>
                            <label className="form-label">Currency</label>
                            <select
                                value={balanceCurrency}
                                onChange={(e) => setBalanceCurrency(e.target.value)}
                                className="form-input form-select"
                            >
                                <option value="ZAR">ZAR (R)</option>
                                <option value="USDT">USDT</option>
                            </select>
                        </div>
                        <div>
                            <label className="form-label">Amount</label>
                            <input
                                type="number"
                                value={balanceAmount}
                                onChange={(e) => setBalanceAmount(e.target.value)}
                                placeholder="Enter amount"
                                className="form-input"
                            />
                        </div>
                        <Button onClick={handleAddBalance} className="btn-gold w-full">
                            Add Balance
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
};

export default AdminUsers;
