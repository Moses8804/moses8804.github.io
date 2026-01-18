import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingCart, User, Menu, X, Search, LogOut, Package, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { CartSidebar } from './CartSidebar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from './ui/dropdown-menu';

export const Header = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const { user, logout } = useAuth();
    const { itemCount, openCart } = useCart();
    const navigate = useNavigate();
    const location = useLocation();

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/products?search=${encodeURIComponent(searchQuery)}`);
            setSearchOpen(false);
            setSearchQuery('');
        }
    };

    const navLinks = [
        { href: '/', label: 'Home' },
        { href: '/products', label: 'Shop All' },
        { href: '/products?category=cleaning', label: 'Cleaning' },
        { href: '/products?category=skincare', label: 'Skincare' },
        { href: '/products?category=lifecare', label: 'Life Care' },
    ];

    return (
        <>
            <header className="glass-header sticky top-0 z-40 border-b border-border">
                <div className="container-main">
                    <div className="flex items-center justify-between h-16 md:h-20">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
                            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                                <span className="text-primary-foreground font-bold text-lg">O</span>
                            </div>
                            <span className="text-xl font-bold text-primary hidden sm:block" style={{ fontFamily: 'Playfair Display, serif' }}>
                                Octavia Beauty
                            </span>
                        </Link>

                        {/* Desktop Navigation */}
                        <nav className="hidden lg:flex items-center gap-8">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    to={link.href}
                                    className={`text-sm font-medium transition-colors hover:text-primary ${
                                        location.pathname === link.href ? 'text-primary' : 'text-muted-foreground'
                                    }`}
                                    data-testid={`nav-${link.label.toLowerCase().replace(' ', '-')}`}
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </nav>

                        {/* Right Actions */}
                        <div className="flex items-center gap-2 md:gap-4">
                            {/* Search */}
                            <button
                                onClick={() => setSearchOpen(!searchOpen)}
                                className="p-2 hover:bg-secondary rounded-full transition-colors"
                                data-testid="search-toggle"
                            >
                                <Search className="w-5 h-5 text-foreground" />
                            </button>

                            {/* Cart */}
                            <button
                                onClick={openCart}
                                className="p-2 hover:bg-secondary rounded-full transition-colors relative"
                                data-testid="cart-button"
                            >
                                <ShoppingCart className="w-5 h-5 text-foreground" />
                                {itemCount > 0 && (
                                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-accent-foreground text-xs font-bold rounded-full flex items-center justify-center">
                                        {itemCount}
                                    </span>
                                )}
                            </button>

                            {/* User Menu */}
                            {user ? (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button className="p-2 hover:bg-secondary rounded-full transition-colors" data-testid="user-menu">
                                            <User className="w-5 h-5 text-foreground" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-48">
                                        <div className="px-3 py-2">
                                            <p className="text-sm font-medium">{user.name}</p>
                                            <p className="text-xs text-muted-foreground">{user.email}</p>
                                        </div>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => navigate('/orders')} data-testid="my-orders-link">
                                            <Package className="w-4 h-4 mr-2" />
                                            My Orders
                                        </DropdownMenuItem>
                                        {user.is_admin && (
                                            <DropdownMenuItem onClick={() => navigate('/admin')} data-testid="admin-link">
                                                <Settings className="w-4 h-4 mr-2" />
                                                Admin Panel
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={logout} data-testid="logout-button">
                                            <LogOut className="w-4 h-4 mr-2" />
                                            Logout
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            ) : (
                                <Link
                                    to="/login"
                                    className="hidden sm:flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:bg-primary/90 transition-colors"
                                    data-testid="login-link"
                                >
                                    <User className="w-4 h-4" />
                                    Login
                                </Link>
                            )}

                            {/* Mobile Menu Toggle */}
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="lg:hidden p-2 hover:bg-secondary rounded-full transition-colors"
                                data-testid="mobile-menu-toggle"
                            >
                                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Search Bar */}
                    {searchOpen && (
                        <div className="py-4 border-t border-border animate-fade-in">
                            <form onSubmit={handleSearch} className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search products..."
                                    className="search-bar"
                                    autoFocus
                                    data-testid="search-input"
                                />
                            </form>
                        </div>
                    )}

                    {/* Mobile Menu */}
                    {mobileMenuOpen && (
                        <nav className="lg:hidden py-4 border-t border-border animate-fade-in">
                            <div className="flex flex-col gap-2">
                                {navLinks.map((link) => (
                                    <Link
                                        key={link.href}
                                        to={link.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="px-4 py-3 text-sm font-medium hover:bg-secondary rounded-lg transition-colors"
                                        data-testid={`mobile-nav-${link.label.toLowerCase().replace(' ', '-')}`}
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                                {!user && (
                                    <Link
                                        to="/login"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="px-4 py-3 text-sm font-medium text-primary hover:bg-secondary rounded-lg transition-colors"
                                        data-testid="mobile-login-link"
                                    >
                                        Login / Register
                                    </Link>
                                )}
                            </div>
                        </nav>
                    )}
                </div>
            </header>
            <CartSidebar />
        </>
    );
};

export const Footer = () => {
    return (
        <footer className="bg-primary text-primary-foreground mt-auto">
            <div className="container-main py-12 md:py-16">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div className="md:col-span-2">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                                <span className="text-primary font-bold text-lg">O</span>
                            </div>
                            <span className="text-xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
                                Octavia Beauty
                            </span>
                        </div>
                        <p className="text-primary-foreground/80 text-sm max-w-md">
                            Your trusted source for eco-friendly cleaning detergents, premium skincare, and sustainable life care essentials by Octavia. Quality you can trust, delivered to your door.
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h4 className="font-semibold mb-4">Quick Links</h4>
                        <ul className="space-y-2 text-sm text-primary-foreground/80">
                            <li><Link to="/products" className="hover:text-white transition-colors">Shop All</Link></li>
                            <li><Link to="/products?category=cleaning" className="hover:text-white transition-colors">Cleaning</Link></li>
                            <li><Link to="/products?category=skincare" className="hover:text-white transition-colors">Skincare</Link></li>
                            <li><Link to="/products?category=lifecare" className="hover:text-white transition-colors">Life Care</Link></li>
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h4 className="font-semibold mb-4">Contact</h4>
                        <ul className="space-y-2 text-sm text-primary-foreground/80">
                            <li>support@cleancare.com</li>
                            <li>+1 (555) 123-4567</li>
                            <li>Mon - Fri: 9am - 6pm</li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-primary-foreground/20 mt-8 pt-8 text-center text-sm text-primary-foreground/60">
                    <p>&copy; {new Date().getFullYear()} Octavia Skincare Beauty Products. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
};

export const Layout = ({ children }) => {
    return (
        <div className="min-h-screen flex flex-col">
            <div className="noise-overlay" />
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
        </div>
    );
};
