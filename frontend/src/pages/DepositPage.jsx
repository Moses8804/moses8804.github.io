import { useState, useEffect } from 'react';
import { Copy, Check, ArrowDownCircle, Building2, Bitcoin, Smartphone } from 'lucide-react';
import { depositsAPI } from '../lib/api';
import { DashboardLayout } from './DashboardPage';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const DepositPage = () => {
    const [paymentDetails, setPaymentDetails] = useState({});
    const [selectedMethod, setSelectedMethod] = useState('bank_transfer');
    const [selectedCurrency, setSelectedCurrency] = useState('ZAR');
    const [amount, setAmount] = useState('');
    const [reference, setReference] = useState('');
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState('');

    useEffect(() => {
        fetchPaymentDetails();
    }, []);

    const fetchPaymentDetails = async () => {
        try {
            const response = await depositsAPI.getPaymentDetails();
            setPaymentDetails(response.data);
        } catch (error) {
            console.error('Failed to fetch payment details:', error);
        }
    };

    const copyToClipboard = (text, field) => {
        navigator.clipboard.writeText(text);
        setCopied(field);
        toast.success('Copied to clipboard');
        setTimeout(() => setCopied(''), 2000);
    };

    const handleSubmit = async () => {
        if (!amount || parseFloat(amount) <= 0) {
            toast.error('Please enter a valid amount');
            return;
        }
        setLoading(true);
        try {
            await depositsAPI.create({
                amount: parseFloat(amount),
                currency: selectedCurrency,
                payment_method: selectedMethod,
                transaction_reference: reference,
            });
            toast.success('Deposit submitted! Awaiting confirmation.');
            setAmount('');
            setReference('');
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Deposit failed');
        } finally {
            setLoading(false);
        }
    };

    const paymentMethods = [
        { id: 'bank_transfer', label: 'Bank Transfer', icon: Building2, currency: 'ZAR' },
        { id: 'crypto_btc', label: 'Bitcoin (BTC)', icon: Bitcoin, currency: 'USDT' },
        { id: 'crypto_usdt', label: 'USDT (TRC20/ERC20)', icon: Bitcoin, currency: 'USDT' },
        { id: 'crypto_eth', label: 'Ethereum (ETH)', icon: Bitcoin, currency: 'USDT' },
        { id: 'mobile_money', label: 'Mobile Money', icon: Smartphone, currency: 'ZAR' },
    ];

    const currentMethod = paymentMethods.find(m => m.id === selectedMethod);
    const details = paymentDetails[selectedMethod] || {};

    return (
        <DashboardLayout title="Deposit Funds">
            <div className="grid lg:grid-cols-2 gap-8">
                {/* Payment Method Selection */}
                <div className="space-y-6">
                    <div className="glass-card rounded-xl p-6">
                        <h2 className="text-lg font-semibold text-white mb-4">Select Payment Method</h2>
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

                    {/* Deposit Form */}
                    <div className="glass-card rounded-xl p-6">
                        <h2 className="text-lg font-semibold text-white mb-4">Deposit Amount</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="form-label">Amount ({selectedCurrency})</label>
                                <input
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder={`Enter amount in ${selectedCurrency}`}
                                    className="form-input"
                                    data-testid="deposit-amount"
                                />
                            </div>
                            <div>
                                <label className="form-label">Transaction Reference (Optional)</label>
                                <input
                                    type="text"
                                    value={reference}
                                    onChange={(e) => setReference(e.target.value)}
                                    placeholder="Your payment reference"
                                    className="form-input"
                                    data-testid="deposit-reference"
                                />
                            </div>
                            <Button onClick={handleSubmit} disabled={loading} className="btn-gold w-full" data-testid="submit-deposit">
                                {loading ? 'Processing...' : 'Submit Deposit'}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Payment Details */}
                <div className="glass-card rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                            <ArrowDownCircle className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-white">Payment Details</h2>
                            <p className="text-white/50 text-sm">{currentMethod?.label}</p>
                        </div>
                    </div>

                    {selectedMethod === 'bank_transfer' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                                <div>
                                    <p className="text-white/50 text-sm">Bank Name</p>
                                    <p className="text-white font-medium">{details.bank_name}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                                <div>
                                    <p className="text-white/50 text-sm">Account Name</p>
                                    <p className="text-white font-medium">{details.account_name}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                                <div>
                                    <p className="text-white/50 text-sm">Account Number</p>
                                    <p className="text-white font-medium">{details.account_number}</p>
                                </div>
                                <button onClick={() => copyToClipboard(details.account_number, 'account')} className="p-2 hover:bg-white/10 rounded-lg">
                                    {copied === 'account' ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5 text-white/50" />}
                                </button>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                                <div>
                                    <p className="text-white/50 text-sm">Branch Code</p>
                                    <p className="text-white font-medium">{details.branch_code}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-primary/10 border border-primary/30 rounded-xl">
                                <div>
                                    <p className="text-primary text-sm">Reference (Use this!)</p>
                                    <p className="text-white font-bold text-lg">{details.reference}</p>
                                </div>
                                <button onClick={() => copyToClipboard(details.reference, 'ref')} className="p-2 hover:bg-white/10 rounded-lg">
                                    {copied === 'ref' ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5 text-primary" />}
                                </button>
                            </div>
                        </div>
                    )}

                    {(selectedMethod === 'crypto_btc' || selectedMethod === 'crypto_usdt' || selectedMethod === 'crypto_eth') && (
                        <div className="space-y-4">
                            <div className="p-4 bg-white/5 rounded-xl">
                                <p className="text-white/50 text-sm mb-2">Network</p>
                                <p className="text-white font-medium">{details.network}</p>
                            </div>
                            <div className="p-4 bg-white/5 rounded-xl">
                                <p className="text-white/50 text-sm mb-2">Wallet Address</p>
                                <p className="text-white font-mono text-sm break-all">{details.wallet_address}</p>
                                <button
                                    onClick={() => copyToClipboard(details.wallet_address, 'wallet')}
                                    className="mt-3 flex items-center gap-2 text-primary hover:text-accent"
                                >
                                    {copied === 'wallet' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                    {copied === 'wallet' ? 'Copied!' : 'Copy Address'}
                                </button>
                            </div>
                            <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                                <p className="text-yellow-400 text-sm">⚠️ Only send {selectedMethod.split('_')[1].toUpperCase()} to this address. Sending other tokens may result in permanent loss.</p>
                            </div>
                        </div>
                    )}

                    {selectedMethod === 'mobile_money' && (
                        <div className="p-4 bg-white/5 rounded-xl">
                            <p className="text-white/50 text-sm mb-2">Instructions</p>
                            <p className="text-white">{details.instructions}</p>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
};

export default DepositPage;
