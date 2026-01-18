import { useState } from 'react';
import { ArrowUpCircle, Building2, Bitcoin, AlertCircle } from 'lucide-react';
import { withdrawalsAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from './DashboardPage';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const WithdrawPage = () => {
    const { user, refreshUser } = useAuth();
    const [selectedMethod, setSelectedMethod] = useState('bank_transfer');
    const [selectedCurrency, setSelectedCurrency] = useState('ZAR');
    const [amount, setAmount] = useState('');
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        wallet_address: '',
        bank_name: '',
        account_number: '',
        account_holder: '',
    });

    const handleSubmit = async () => {
        if (!amount || parseFloat(amount) <= 0) {
            toast.error('Please enter a valid amount');
            return;
        }

        const minWithdrawal = selectedCurrency === 'ZAR' ? 100 : 10;
        if (parseFloat(amount) < minWithdrawal) {
            toast.error(`Minimum withdrawal is ${selectedCurrency === 'ZAR' ? 'R' : ''}${minWithdrawal}${selectedCurrency === 'USDT' ? ' USDT' : ''}`);
            return;
        }

        const balance = selectedCurrency === 'ZAR' ? user?.balance_zar : user?.balance_usdt;
        if (parseFloat(amount) > balance) {
            toast.error('Insufficient balance');
            return;
        }

        setLoading(true);
        try {
            await withdrawalsAPI.create({
                amount: parseFloat(amount),
                currency: selectedCurrency,
                payment_method: selectedMethod,
                ...formData,
            });
            toast.success('Withdrawal request submitted!');
            await refreshUser();
            setAmount('');
            setFormData({ wallet_address: '', bank_name: '', account_number: '', account_holder: '' });
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Withdrawal failed');
        } finally {
            setLoading(false);
        }
    };

    const paymentMethods = [
        { id: 'bank_transfer', label: 'Bank Transfer', icon: Building2, currency: 'ZAR' },
        { id: 'crypto_btc', label: 'Bitcoin (BTC)', icon: Bitcoin, currency: 'USDT' },
        { id: 'crypto_usdt', label: 'USDT (TRC20)', icon: Bitcoin, currency: 'USDT' },
        { id: 'crypto_eth', label: 'Ethereum (ETH)', icon: Bitcoin, currency: 'USDT' },
    ];

    return (
        <DashboardLayout title="Withdraw Funds">
            {user?.kyc_status !== 'approved' && (
                <div className="glass-card rounded-xl p-4 mb-8 border-yellow-500/30 bg-yellow-500/10">
                    <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-400" />
                        <div>
                            <p className="text-white font-medium">KYC Verification Required</p>
                            <p className="text-white/60 text-sm">Complete your KYC to withdraw funds</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid lg:grid-cols-2 gap-8">
                {/* Balances */}
                <div className="space-y-6">
                    <div className="glass-card rounded-xl p-6">
                        <h2 className="text-lg font-semibold text-white mb-4">Available Balance</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="balance-card">
                                <p className="text-white/50 text-sm">ZAR Balance</p>
                                <p className="text-2xl font-bold text-white">R{user?.balance_zar?.toLocaleString() || 0}</p>
                            </div>
                            <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                                <p className="text-white/50 text-sm">USDT Balance</p>
                                <p className="text-2xl font-bold text-white">{user?.balance_usdt?.toLocaleString() || 0} USDT</p>
                            </div>
                        </div>
                    </div>

                    <div className="glass-card rounded-xl p-6">
                        <h2 className="text-lg font-semibold text-white mb-4">Select Withdrawal Method</h2>
                        <div className="space-y-3">
                            {paymentMethods.map((method) => (
                                <button
                                    key={method.id}
                                    onClick={() => {
                                        setSelectedMethod(method.id);
                                        setSelectedCurrency(method.currency);
                                    }}
                                    className={`payment-method-card w-full text-left ${selectedMethod === method.id ? 'selected' : ''}`}
                                    data-testid={`method-${method.id}`}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${selectedMethod === method.id ? 'bg-primary/20' : 'bg-white/5'}`}>
                                            <method.icon className={`w-6 h-6 ${selectedMethod === method.id ? 'text-primary' : 'text-white/50'}`} />
                                        </div>
                                        <div>
                                            <p className="text-white font-medium">{method.label}</p>
                                            <p className="text-white/50 text-sm">{method.currency}</p>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Withdrawal Form */}
                <div className="glass-card rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                            <ArrowUpCircle className="w-6 h-6 text-red-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-white">Withdrawal Details</h2>
                            <p className="text-white/50 text-sm">Min: {selectedCurrency === 'ZAR' ? 'R100' : '10 USDT'}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="form-label">Amount ({selectedCurrency})</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder={`Enter amount`}
                                className="form-input"
                                data-testid="withdraw-amount"
                            />
                        </div>

                        {selectedMethod === 'bank_transfer' && (
                            <>
                                <div>
                                    <label className="form-label">Bank Name</label>
                                    <input
                                        type="text"
                                        value={formData.bank_name}
                                        onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                                        placeholder="e.g., FNB, Standard Bank"
                                        className="form-input"
                                        data-testid="bank-name"
                                    />
                                </div>
                                <div>
                                    <label className="form-label">Account Number</label>
                                    <input
                                        type="text"
                                        value={formData.account_number}
                                        onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                                        placeholder="Your bank account number"
                                        className="form-input"
                                        data-testid="account-number"
                                    />
                                </div>
                                <div>
                                    <label className="form-label">Account Holder Name</label>
                                    <input
                                        type="text"
                                        value={formData.account_holder}
                                        onChange={(e) => setFormData({ ...formData, account_holder: e.target.value })}
                                        placeholder="Name on bank account"
                                        className="form-input"
                                        data-testid="account-holder"
                                    />
                                </div>
                            </>
                        )}

                        {(selectedMethod === 'crypto_btc' || selectedMethod === 'crypto_usdt' || selectedMethod === 'crypto_eth') && (
                            <div>
                                <label className="form-label">Wallet Address</label>
                                <input
                                    type="text"
                                    value={formData.wallet_address}
                                    onChange={(e) => setFormData({ ...formData, wallet_address: e.target.value })}
                                    placeholder="Your crypto wallet address"
                                    className="form-input"
                                    data-testid="wallet-address"
                                />
                            </div>
                        )}

                        <Button
                            onClick={handleSubmit}
                            disabled={loading || user?.kyc_status !== 'approved'}
                            className="btn-gold w-full"
                            data-testid="submit-withdrawal"
                        >
                            {loading ? 'Processing...' : 'Request Withdrawal'}
                        </Button>

                        <p className="text-white/40 text-xs text-center">
                            Withdrawals are processed within 24-48 hours
                        </p>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default WithdrawPage;
