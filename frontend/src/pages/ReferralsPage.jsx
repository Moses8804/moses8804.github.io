import { useState, useEffect } from 'react';
import { Copy, Check, Users, Gift, Share2 } from 'lucide-react';
import { referralsAPI } from '../lib/api';
import { DashboardLayout } from './DashboardPage';
import { toast } from 'sonner';

const ReferralsPage = () => {
    const [referralData, setReferralData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        fetchReferrals();
    }, []);

    const fetchReferrals = async () => {
        try {
            const response = await referralsAPI.getInfo();
            setReferralData(response.data);
        } catch (error) {
            console.error('Failed to fetch referrals:', error);
        } finally {
            setLoading(false);
        }
    };

    const copyLink = () => {
        const link = `${window.location.origin}/register?ref=${referralData?.referral_code}`;
        navigator.clipboard.writeText(link);
        setCopied(true);
        toast.success('Referral link copied!');
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <DashboardLayout title="Referral Program">
            <div className="grid lg:grid-cols-3 gap-8">
                {/* Referral Stats */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="glass-card rounded-xl p-6">
                        <h2 className="text-lg font-semibold text-white mb-6">Your Referral Link</h2>
                        <div className="flex gap-4">
                            <div className="flex-1 p-4 bg-white/5 rounded-xl border border-white/10">
                                <p className="text-white font-mono text-sm break-all">
                                    {`${window.location.origin}/register?ref=${referralData?.referral_code || '...'}`}
                                </p>
                            </div>
                            <button
                                onClick={copyLink}
                                className="btn-gold flex items-center gap-2 px-6"
                                data-testid="copy-link"
                            >
                                {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                                {copied ? 'Copied!' : 'Copy'}
                            </button>
                        </div>
                        <div className="mt-4 p-4 bg-primary/10 border border-primary/30 rounded-xl">
                            <p className="text-white/70 text-sm">
                                <strong className="text-primary">Your Code:</strong> {referralData?.referral_code || '...'}
                            </p>
                        </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4">
                        <div className="stat-card">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                                    <Users className="w-5 h-5 text-primary" />
                                </div>
                                <p className="text-white/50 text-sm">Total Referrals</p>
                            </div>
                            <p className="text-3xl font-bold text-white">{referralData?.total_referrals || 0}</p>
                        </div>
                        <div className="stat-card">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                                    <Gift className="w-5 h-5 text-green-400" />
                                </div>
                                <p className="text-white/50 text-sm">Total Earnings</p>
                            </div>
                            <p className="text-3xl font-bold text-white">R{referralData?.referral_earnings || 0}</p>
                        </div>
                        <div className="stat-card">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                    <Share2 className="w-5 h-5 text-blue-400" />
                                </div>
                                <p className="text-white/50 text-sm">Bonus Per Referral</p>
                            </div>
                            <p className="text-3xl font-bold text-primary">R50</p>
                        </div>
                    </div>

                    {/* Referrals List */}
                    <div className="glass-card rounded-xl p-6">
                        <h2 className="text-lg font-semibold text-white mb-6">Your Referrals</h2>
                        {loading ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => (
                                    <div key={i} className="h-16 bg-white/5 rounded-lg animate-pulse" />
                                ))}
                            </div>
                        ) : referralData?.referrals?.length === 0 ? (
                            <div className="text-center py-12">
                                <Users className="w-16 h-16 text-white/20 mx-auto mb-4" />
                                <p className="text-white/50">No referrals yet</p>
                                <p className="text-white/30 text-sm mt-2">Share your link to start earning!</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {referralData?.referrals?.map((ref, index) => (
                                    <div key={ref.id} className="transaction-item">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                                                <span className="text-primary font-bold">{ref.name?.charAt(0)}</span>
                                            </div>
                                            <div>
                                                <p className="text-white font-medium">{ref.name}</p>
                                                <p className="text-white/50 text-sm">
                                                    Joined {new Date(ref.joined).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-green-400 font-medium">+R50</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* How It Works */}
                <div className="glass-card rounded-xl p-6 h-fit">
                    <h2 className="text-lg font-semibold text-white mb-6">How It Works</h2>
                    <div className="space-y-6">
                        <div className="flex gap-4">
                            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-primary-foreground font-bold text-sm">1</span>
                            </div>
                            <div>
                                <p className="text-white font-medium">Share Your Link</p>
                                <p className="text-white/50 text-sm">Copy and share your unique referral link with friends</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-primary-foreground font-bold text-sm">2</span>
                            </div>
                            <div>
                                <p className="text-white font-medium">Friend Signs Up</p>
                                <p className="text-white/50 text-sm">Your friend creates an account using your link</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-primary-foreground font-bold text-sm">3</span>
                            </div>
                            <div>
                                <p className="text-white font-medium">You Earn R50</p>
                                <p className="text-white/50 text-sm">Get instant R50 bonus added to your balance</p>
                            </div>
                        </div>
                    </div>
                    <div className="mt-8 p-4 bg-primary/10 border border-primary/30 rounded-xl">
                        <p className="text-primary font-medium text-center">Unlimited Referrals = Unlimited Earnings!</p>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default ReferralsPage;
