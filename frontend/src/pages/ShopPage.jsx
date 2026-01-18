import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Store, ShoppingCart, Star, ArrowLeft, Menu, X } from 'lucide-react';
import { productsAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';

const ShopPage = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { user } = useAuth();

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const response = await productsAPI.getAll();
            setProducts(response.data);
        } catch (error) {
            console.error('Failed to fetch products:', error);
        } finally {
            setLoading(false);
        }
    };

    const categories = ['all', 'rings', 'necklaces', 'earrings', 'bracelets', 'bars'];
    const filteredProducts = filter === 'all' ? products : products.filter(p => p.category === filter);

    return (
        <div className="min-h-screen bg-background">
            <div className="noise-overlay" />
            
            {/* Header */}
            <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/10">
                <div className="container-main">
                    <div className="flex items-center justify-between h-20">
                        <Link to="/" className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                                <span className="text-primary-foreground font-bold text-xl">G</span>
                            </div>
                            <span className="text-xl font-bold text-white hidden sm:block" style={{ fontFamily: 'Playfair Display, serif' }}>
                                Gold Shop
                            </span>
                        </Link>

                        <nav className="hidden lg:flex items-center gap-8">
                            {categories.map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => setFilter(cat)}
                                    className={`nav-link capitalize ${filter === cat ? 'text-primary' : ''}`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </nav>

                        <div className="flex items-center gap-4">
                            {user ? (
                                <Link to="/dashboard">
                                    <Button className="btn-gold">Dashboard</Button>
                                </Link>
                            ) : (
                                <Link to="/login">
                                    <Button className="btn-gold">Login</Button>
                                </Link>
                            )}
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="lg:hidden p-2 text-white"
                            >
                                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Mobile Menu */}
            {mobileMenuOpen && (
                <div className="lg:hidden fixed inset-0 z-40 bg-background/95 backdrop-blur-xl pt-24">
                    <div className="container-main">
                        <nav className="flex flex-col gap-2">
                            {categories.map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => { setFilter(cat); setMobileMenuOpen(false); }}
                                    className={`text-xl text-white py-3 border-b border-white/10 capitalize text-left ${filter === cat ? 'text-primary' : ''}`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </nav>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className="pt-28 pb-16">
                <div className="container-main">
                    {/* Header */}
                    <div className="mb-12">
                        <Link to="/" className="inline-flex items-center gap-2 text-white/60 hover:text-white mb-4 transition-colors">
                            <ArrowLeft className="w-4 h-4" />
                            Back to Home
                        </Link>
                        <h1 className="text-4xl md:text-5xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                            Gold <span className="text-gold-gradient">Jewellery</span> Collection
                        </h1>
                        <p className="text-white/60 mt-4 max-w-2xl">
                            Discover our exquisite collection of handcrafted gold jewellery and investment-grade gold bars.
                        </p>
                    </div>

                    {/* Filters - Desktop */}
                    <div className="hidden lg:flex flex-wrap gap-2 mb-8">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setFilter(cat)}
                                className={`px-5 py-2 rounded-full text-sm font-medium transition-all capitalize ${
                                    filter === cat
                                        ? 'bg-primary text-primary-foreground gold-glow'
                                        : 'bg-white/5 text-white/70 hover:bg-white/10'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* Products Grid */}
                    {loading ? (
                        <div className="products-grid">
                            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                                <div key={i} className="aspect-square bg-white/5 rounded-2xl animate-pulse" />
                            ))}
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="text-center py-16">
                            <Store className="w-16 h-16 text-white/20 mx-auto mb-4" />
                            <p className="text-white/50 text-lg">No products in this category</p>
                        </div>
                    ) : (
                        <div className="products-grid">
                            {filteredProducts.map((product, index) => (
                                <div
                                    key={product.id}
                                    className="glass-card rounded-2xl overflow-hidden group animate-fade-in"
                                    style={{ animationDelay: `${index * 0.05}s` }}
                                >
                                    <div className="aspect-square relative overflow-hidden">
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                        />
                                        {product.featured && (
                                            <span className="absolute top-3 left-3 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                                                <Star className="w-3 h-3" /> Featured
                                            </span>
                                        )}
                                        {product.purity && (
                                            <span className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-medium">
                                                {product.purity}
                                            </span>
                                        )}
                                    </div>
                                    <div className="p-5">
                                        <p className="text-white/50 text-xs uppercase tracking-wider mb-1">{product.category}</p>
                                        <h3 className="text-white font-semibold mb-2 line-clamp-1">{product.name}</h3>
                                        <p className="text-white/50 text-sm mb-4 line-clamp-2">{product.description}</p>
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-2xl font-bold text-primary">R{product.price.toLocaleString()}</p>
                                                {product.weight_grams && (
                                                    <p className="text-white/40 text-xs">{product.weight_grams}g</p>
                                                )}
                                            </div>
                                            <Button className="btn-outline-gold px-4 py-2 text-sm">
                                                <ShoppingCart className="w-4 h-4 mr-2" />
                                                Buy
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer className="py-8 border-t border-white/10">
                <div className="container-main text-center text-white/40 text-sm">
                    <p>&copy; {new Date().getFullYear()} Golden Ladies Jewellery. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
};

export default ShopPage;
