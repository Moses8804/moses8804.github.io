import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Star, ChevronRight, AlertCircle } from 'lucide-react';
import { plansAPI, investmentsAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from './DashboardPage';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';

const PlansPage = () => {
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [investAmount, setInvestAmount] = useState('');
    const [investing, setInvesting] = useState(false);
    const { user, refreshUser } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchPlans();
    }, []);

    const fetchPlans = async () => {
        try {
            const response = await plansAPI.getAll();
            setPlans(response.data);
        } catch (error) {
            console.error('Failed to fetch plans:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleInvest = async () => {
        if (!investAmount || parseFloat(investAmount) < selectedPlan.min_amount) {
            toast.error(`Minimum investment is ${selectedPlan.currency === 'ZAR' ? 'R' : ''}${selectedPlan.min_amount}`);
            return;
        }
        if (parseFloat(investAmount) > selectedPlan.max_amount) {
            toast.error(`Maximum investment is ${selectedPlan.currency === 'ZAR' ? 'R' : ''}${selectedPlan.max_amount}`);
            return;
        }

        setInvesting(true);
        try {
            await investmentsAPI.create({
                plan_id: selectedPlan.id,
                amount: parseFloat(investAmount),
                currency: selectedPlan.currency,
            });
            toast.success('Investment successful!');
            await refreshUser();
            setSelectedPlan(null);
            setInvestAmount('');
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Investment failed');
        } finally {
            setInvesting(false);
        }
    };

    const zarPlans = plans.filter(p => p.currency === 'ZAR');
    const usdtPlans = plans.filter(p => p.currency === 'USDT');

    return (
        <DashboardLayout title="Investment Plans">
            {user?.kyc_status !== 'approved' && (
                <div className="glass-card rounded-xl p-4 mb-8 border-yellow-500/30 bg-yellow-500/10">
                    <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-400" />
                        <div>
                            <p className="text-white font-medium">KYC Verification Required</p>
                            <p className="text-white/60 text-sm">Complete your KYC to start investing</p>
                        </div>
                        <Button onClick={() => navigate('/kyc')} className="ml-auto btn-gold" size="sm">
                            Verify Now
                        </Button>
                    </div>
                </div>
            )}

            {/* ZAR Plans */}
            <div className="mb-12">
                <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                    <span className="text-primary">R</span> ZAR Investment Plans
                </h2>
                {loading ? (
                    <div className="plans-grid">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-80 bg-white/5 rounded-2xl animate-pulse" />
                        ))}
                    </div>
                ) : (
                    <div className="plans-grid">
                        {zarPlans.map((plan) => (
                            <div key={plan.id} className={`plan-card ${plan.featured ? 'featured' : ''}`}>
                                {plan.featured && (
                                    <div className="absolute top-4 right-4 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                                        <Star className="w-3 h-3" /> Popular
                                    </div>
                                )}
                                <p className="text-white/50 text-sm uppercase tracking-wider mb-2">{plan.name}</p>
                                <div className="flex items-baseline gap-1 mb-6">
                                    <span className="text-3xl font-bold text-white">R{plan.min_amount.toLocaleString()}</span>
                                    <span className="text-white/50"> - R{plan.max_amount.toLocaleString()}</span>
                                </div>
                                <div className="gold-line mb-6" />
                                <ul className="space-y-3 mb-8">
                                    <li className="flex items-center gap-3 text-white/70">
                                        <ChevronRight className="w-4 h-4 text-primary" />
                                        <span><strong className="text-primary">{plan.roi_percentage}%</strong> ROI</span>
                                    </li>
                                    <li className="flex items-center gap-3 text-white/70">
                                        <ChevronRight className="w-4 h-4 text-primary" />
                                        <span>{plan.duration_days} Days Duration</span>
                                    </li>
                                    <li className="flex items-center gap-3 text-white/70">
                                        <ChevronRight className="w-4 h-4 text-primary" />
                                        <span>{plan.return_frequency} Returns</span>
                                    </li>
                                    <li className="flex items-center gap-3 text-white/70">
                                        <ChevronRight className="w-4 h-4 text-primary" />
                                        <span>{plan.capital_back ? 'Capital Back' : 'No Capital Back'}</span>
                                    </li>
                                </ul>
                                <Button
                                    onClick={() => setSelectedPlan(plan)}
                                    disabled={user?.kyc_status !== 'approved'}
                                    className={`w-full ${plan.featured ? 'btn-gold' : 'btn-outline-gold'}`}
                                    data-testid={`invest-${plan.id}`}
                                >
                                    Invest Now
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* USDT Plans */}
            <div>
                <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                    <span className="text-blue-400">$</span> USDT Investment Plans
                </h2>
                {loading ? (
                    <div className="plans-grid">
                        {[1, 2].map((i) => (
                            <div key={i} className="h-80 bg-white/5 rounded-2xl animate-pulse" />
                        ))}
                    </div>
                ) : (
                    <div className="plans-grid">
                        {usdtPlans.map((plan) => (
                            <div key={plan.id} className={`plan-card ${plan.featured ? 'featured' : ''}`}>
                                {plan.featured && (
                                    <div className="absolute top-4 right-4 bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                                        <Star className="w-3 h-3" /> Popular
                                    </div>
                                )}
                                <p className="text-white/50 text-sm uppercase tracking-wider mb-2">{plan.name}</p>
                                <div className="flex items-baseline gap-1 mb-6">
                                    <span className="text-3xl font-bold text-white">{plan.min_amount.toLocaleString()}</span>
                                    <span className="text-white/50"> - {plan.max_amount.toLocaleString()} USDT</span>
                                </div>
                                <div className="h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent mb-6" />
                                <ul className="space-y-3 mb-8">
                                    <li className="flex items-center gap-3 text-white/70">
                                        <ChevronRight className="w-4 h-4 text-blue-400" />
                                        <span><strong className="text-blue-400">{plan.roi_percentage}%</strong> ROI</span>
                                    </li>
                                    <li className="flex items-center gap-3 text-white/70">
                                        <ChevronRight className="w-4 h-4 text-blue-400" />
                                        <span>{plan.duration_days} Days Duration</span>
                                    </li>
                                    <li className="flex items-center gap-3 text-white/70">
                                        <ChevronRight className="w-4 h-4 text-blue-400" />
                                        <span>{plan.return_frequency} Returns</span>
                                    </li>
                                    <li className="flex items-center gap-3 text-white/70">
                                        <ChevronRight className="w-4 h-4 text-blue-400" />
                                        <span>{plan.capital_back ? 'Capital Back' : 'No Capital Back'}</span>
                                    </li>
                                </ul>
                                <Button
                                    onClick={() => setSelectedPlan(plan)}
                                    disabled={user?.kyc_status !== 'approved'}
                                    className="w-full border-blue-500 text-blue-400 hover:bg-blue-500/10"
                                    variant="outline"
                                    data-testid={`invest-${plan.id}`}
                                >
                                    Invest Now
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Investment Modal */}
            <Dialog open={!!selectedPlan} onOpenChange={() => { setSelectedPlan(null); setInvestAmount(''); }}>
                <DialogContent className="bg-card border-border text-white max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-xl">Invest in {selectedPlan?.name}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6 mt-4">
                        <div className="glass-card rounded-xl p-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-white/50">ROI</p>
                                    <p className="text-primary font-bold text-lg">{selectedPlan?.roi_percentage}%</p>
                                </div>
                                <div>
                                    <p className="text-white/50">Duration</p>
                                    <p className="text-white font-medium">{selectedPlan?.duration_days} Days</p>
                                </div>
                                <div>
                                    <p className="text-white/50">Min</p>
                                    <p className="text-white font-medium">{selectedPlan?.currency === 'ZAR' ? 'R' : ''}{selectedPlan?.min_amount?.toLocaleString()}{selectedPlan?.currency === 'USDT' ? ' USDT' : ''}</p>
                                </div>
                                <div>
                                    <p className="text-white/50">Max</p>
                                    <p className="text-white font-medium">{selectedPlan?.currency === 'ZAR' ? 'R' : ''}{selectedPlan?.max_amount?.toLocaleString()}{selectedPlan?.currency === 'USDT' ? ' USDT' : ''}</p>
                                </div>
                            </div>
                        </div>

                        <div>
                            <p className="text-white/50 text-sm mb-2">Your Balance: {selectedPlan?.currency === 'ZAR' ? `R${user?.balance_zar?.toLocaleString()}` : `${user?.balance_usdt?.toLocaleString()} USDT`}</p>
                            <label className="form-label">Investment Amount ({selectedPlan?.currency})</label>
                            <input
                                type="number"
                                value={investAmount}
                                onChange={(e) => setInvestAmount(e.target.value)}
                                placeholder={`Min: ${selectedPlan?.min_amount}`}
                                className="form-input"
                                data-testid="invest-amount"
                            />
                        </div>

                        {investAmount && (
                            <div className="glass-card rounded-xl p-4">
                                <p className="text-white/50 text-sm">Expected Return</p>
                                <p className="text-2xl font-bold text-primary">
                                    {selectedPlan?.currency === 'ZAR' ? 'R' : ''}{(parseFloat(investAmount || 0) * (selectedPlan?.roi_percentage / 100)).toLocaleString()}{selectedPlan?.currency === 'USDT' ? ' USDT' : ''}
                                </p>
                            </div>
                        )}

                        <Button onClick={handleInvest} disabled={investing} className="btn-gold w-full" data-testid="confirm-invest">
                            {investing ? 'Processing...' : 'Confirm Investment'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </DashboardLayout>
    );
};

export default PlansPage;
