import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, TrendingUp, Users, Zap, ChevronRight, Star, Menu, X } from 'lucide-react';
import { plansAPI, adminAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';

const LandingPage = () => {
    const [plans, setPlans] = useState([]);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { user } = useAuth();

    useEffect(() => {
        const init = async () => {
            try {
                await adminAPI.seed();
                const response = await plansAPI.getAll();
                setPlans(response.data.filter(p => p.featured).slice(0, 3));
            } catch (error) {
                console.error('Failed to load plans:', error);
            }
        };
        init();
    }, []);

    const features = [
        { icon: Shield, title: 'Secure Investment', desc: 'Your investments are protected with bank-grade security and insurance.' },
        { icon: TrendingUp, title: 'High Returns', desc: 'Earn up to 60% ROI on your gold and crypto investments.' },
        { icon: Users, title: 'Referral Bonus', desc: 'Earn R50 for every friend you refer to our platform.' },
        { icon: Zap, title: 'Fast Withdrawals', desc: 'Quick and hassle-free withdrawal process within 24 hours.' },
    ];

    const steps = [
        { num: '01', title: 'Create Account', desc: 'Register and verify your identity with our simple KYC process.' },
        { num: '02', title: 'Fund Your Wallet', desc: 'Deposit using bank transfer, crypto, or mobile money.' },
        { num: '03', title: 'Choose a Plan', desc: 'Select from our range of gold and crypto investment plans.' },
        { num: '04', title: 'Earn Returns', desc: 'Watch your investment grow and withdraw profits anytime.' },
    ];

    return (
        <div className="min-h-screen bg-background">
            <div className="noise-overlay" />
            
            {/* Header */}
            <header className="fixed top-0 left-0 right-0 z-50 glass">
                <div className="container-main">
                    <div className="flex items-center justify-between h-20">
                        <Link to="/" className="flex items-center gap-3" data-testid="logo">
                            <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                                <span className="text-primary-foreground font-bold text-xl">G</span>
                            </div>
                            <span className="text-xl font-bold text-white hidden sm:block" style={{ fontFamily: 'Playfair Display, serif' }}>
                                Golden Ladies
                            </span>
                        </Link>

                        <nav className="hidden lg:flex items-center gap-8">
                            <a href="#features" className="nav-link">Features</a>
                            <a href="#plans" className="nav-link">Plans</a>
                            <a href="#how-it-works" className="nav-link">How It Works</a>
                            <Link to="/shop" className="nav-link">Gold Shop</Link>
                        </nav>

                        <div className="flex items-center gap-4">
                            {user ? (
                                <Link to={user.is_admin ? '/admin' : '/dashboard'}>
                                    <Button className="btn-gold" data-testid="dashboard-btn">
                                        {user.is_admin ? 'Admin Panel' : 'Dashboard'}
                                    </Button>
                                </Link>
                            ) : (
                                <>
                                    <Link to="/login" className="hidden sm:block">
                                        <Button variant="ghost" className="text-white hover:text-primary" data-testid="login-btn">
                                            Login
                                        </Button>
                                    </Link>
                                    <Link to="/register">
                                        <Button className="btn-gold" data-testid="register-btn">
                                            Get Started
                                        </Button>
                                    </Link>
                                </>
                            )}
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="lg:hidden p-2 text-white"
                                data-testid="mobile-menu-toggle"
                            >
                                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Mobile Menu */}
            <div className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
                <div className="container-main pt-24">
                    <nav className="flex flex-col gap-4">
                        <a href="#features" onClick={() => setMobileMenuOpen(false)} className="text-2xl text-white py-3 border-b border-white/10">Features</a>
                        <a href="#plans" onClick={() => setMobileMenuOpen(false)} className="text-2xl text-white py-3 border-b border-white/10">Plans</a>
                        <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="text-2xl text-white py-3 border-b border-white/10">How It Works</a>
                        <Link to="/shop" onClick={() => setMobileMenuOpen(false)} className="text-2xl text-white py-3 border-b border-white/10">Gold Shop</Link>
                        {!user && (
                            <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="text-2xl text-primary py-3">Login</Link>
                        )}
                    </nav>
                </div>
            </div>

            {/* Hero Section */}
            <section className="hero-section pt-20">
                <div className="hero-bg" />
                <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent z-[1]" />
                
                <div className="container-main relative z-10">
                    <div className="max-w-3xl">
                        <p className="text-primary font-medium tracking-widest uppercase mb-4 animate-fade-in">
                            Premium Gold & Crypto Investments
                        </p>
                        <h1 className="text-5xl md:text-7xl font-bold text-white leading-tight mb-6 animate-fade-in stagger-1" style={{ fontFamily: 'Playfair Display, serif' }}>
                            Invest in <span className="text-gold-gradient">Gold</span> for Long-Term Growth
                        </h1>
                        <p className="text-xl text-white/70 mb-8 max-w-xl animate-fade-in stagger-2">
                            Securely invest in precious metals and cryptocurrency with flexible plans tailored to your goals. Start building your wealth today.
                        </p>
                        <div className="flex flex-wrap gap-4 animate-fade-in stagger-3">
                            <Link to="/register">
                                <Button className="btn-gold text-lg px-10 py-6" data-testid="hero-cta">
                                    Start Investing
                                    <ArrowRight className="ml-2 w-5 h-5" />
                                </Button>
                            </Link>
                            <a href="#plans">
                                <Button className="btn-outline-gold text-lg px-10 py-6">
                                    View Plans
                                </Button>
                            </a>
                        </div>
                        
                        <div className="flex items-center gap-8 mt-12 animate-fade-in stagger-4">
                            <div>
                                <p className="text-3xl font-bold text-primary">R10M+</p>
                                <p className="text-white/50 text-sm">Total Invested</p>
                            </div>
                            <div className="w-px h-12 bg-white/20" />
                            <div>
                                <p className="text-3xl font-bold text-primary">5000+</p>
                                <p className="text-white/50 text-sm">Active Investors</p>
                            </div>
                            <div className="w-px h-12 bg-white/20" />
                            <div>
                                <p className="text-3xl font-bold text-primary">60%</p>
                                <p className="text-white/50 text-sm">Max ROI</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="py-24 bg-background">
                <div className="container-main">
                    <div className="text-center mb-16">
                        <p className="text-primary font-medium tracking-widest uppercase mb-4">Why Choose Us</p>
                        <h2 className="text-4xl md:text-5xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                            Your Trusted Partner in <span className="text-gold-gradient">Gold Investment</span>
                        </h2>
                    </div>
                    
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {features.map((feature, index) => (
                            <div key={index} className="feature-card animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="w-14 h-14 bg-primary/20 rounded-xl flex items-center justify-center mb-6">
                                    <feature.icon className="w-7 h-7 text-primary" />
                                </div>
                                <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                                <p className="text-white/60">{feature.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Plans Section */}
            <section id="plans" className="py-24 bg-secondary/30">
                <div className="container-main">
                    <div className="text-center mb-16">
                        <p className="text-primary font-medium tracking-widest uppercase mb-4">Investment Plans</p>
                        <h2 className="text-4xl md:text-5xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                            Choose Your <span className="text-gold-gradient">Investment Plan</span>
                        </h2>
                    </div>
                    
                    <div className="plans-grid">
                        {plans.map((plan, index) => (
                            <div key={plan.id} className={`plan-card ${plan.featured ? 'featured' : ''} animate-fade-in`} style={{ animationDelay: `${index * 0.1}s` }}>
                                {plan.featured && (
                                    <div className="absolute top-4 right-4 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                                        <Star className="w-3 h-3" /> Popular
                                    </div>
                                )}
                                <p className="text-white/50 text-sm uppercase tracking-wider mb-2">{plan.name}</p>
                                <div className="flex items-baseline gap-1 mb-6">
                                    <span className="text-4xl font-bold text-white">{plan.currency === 'ZAR' ? 'R' : ''}{plan.min_amount.toLocaleString()}</span>
                                    <span className="text-white/50">{plan.currency === 'USDT' ? 'USDT' : ''} - {plan.currency === 'ZAR' ? 'R' : ''}{plan.max_amount.toLocaleString()}{plan.currency === 'USDT' ? ' USDT' : ''}</span>
                                </div>
                                <div className="gold-line mb-6" />
                                <ul className="space-y-4 mb-8">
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
                                <Link to="/register">
                                    <Button className={`w-full ${plan.featured ? 'btn-gold' : 'btn-outline-gold'}`}>
                                        Get Started
                                    </Button>
                                </Link>
                            </div>
                        ))}
                    </div>
                    
                    <div className="text-center mt-12">
                        <Link to="/plans" className="text-primary hover:text-accent transition-colors inline-flex items-center gap-2">
                            View All Plans <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section id="how-it-works" className="py-24 bg-background">
                <div className="container-main">
                    <div className="text-center mb-16">
                        <p className="text-primary font-medium tracking-widest uppercase mb-4">Simple Process</p>
                        <h2 className="text-4xl md:text-5xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                            How to <span className="text-gold-gradient">Invest</span> With Us
                        </h2>
                    </div>
                    
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {steps.map((step, index) => (
                            <div key={index} className="step-card glass-card rounded-2xl animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="step-number">{step.num}</div>
                                <h3 className="text-xl font-semibold text-white mb-3">{step.title}</h3>
                                <p className="text-white/60">{step.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-24 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/10" />
                <div className="container-main relative z-10">
                    <div className="text-center max-w-3xl mx-auto">
                        <h2 className="text-4xl md:text-5xl font-bold text-white mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
                            Ready to Start Your <span className="text-gold-gradient">Investment Journey</span>?
                        </h2>
                        <p className="text-xl text-white/70 mb-8">
                            Join thousands of investors who trust Golden Ladies Jewellery for their gold and crypto investments.
                        </p>
                        <Link to="/register">
                            <Button className="btn-gold text-lg px-12 py-6 animate-pulse-gold" data-testid="final-cta">
                                Create Free Account
                                <ArrowRight className="ml-2 w-5 h-5" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-12 bg-black border-t border-white/10">
                <div className="container-main">
                    <div className="grid md:grid-cols-4 gap-8 mb-8">
                        <div className="md:col-span-2">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                                    <span className="text-primary-foreground font-bold text-xl">G</span>
                                </div>
                                <span className="text-xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                                    Golden Ladies Jewellery
                                </span>
                            </div>
                            <p className="text-white/50 max-w-md">
                                Your trusted platform for gold and cryptocurrency investments. Secure, profitable, and transparent.
                            </p>
                        </div>
                        <div>
                            <h4 className="text-white font-semibold mb-4">Quick Links</h4>
                            <ul className="space-y-2 text-white/50">
                                <li><Link to="/plans" className="hover:text-primary transition-colors">Investment Plans</Link></li>
                                <li><Link to="/shop" className="hover:text-primary transition-colors">Gold Shop</Link></li>
                                <li><Link to="/register" className="hover:text-primary transition-colors">Create Account</Link></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-white font-semibold mb-4">Contact</h4>
                            <ul className="space-y-2 text-white/50">
                                <li>support@goldenladies.com</li>
                                <li>Mon - Fri: 9am - 6pm</li>
                            </ul>
                        </div>
                    </div>
                    <div className="border-t border-white/10 pt-8 text-center text-white/40 text-sm">
                        <p>&copy; {new Date().getFullYear()} Golden Ladies Jewellery. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;
