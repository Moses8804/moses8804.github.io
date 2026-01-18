import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Shield, Leaf, Sparkles } from 'lucide-react';
import { productsAPI, adminAPI } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';

const HomePage = () => {
    const [featuredProducts, setFeaturedProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initData = async () => {
            try {
                // Seed database first
                await adminAPI.seed();
                // Fetch featured products
                const response = await productsAPI.getAll({ featured: true });
                setFeaturedProducts(response.data.slice(0, 8));
            } catch (error) {
                console.error('Failed to load products:', error);
            } finally {
                setLoading(false);
            }
        };
        initData();
    }, []);

    const categories = [
        {
            name: 'Cleaning',
            slug: 'cleaning',
            description: 'Eco-friendly cleaning solutions',
            image: 'https://images.unsplash.com/photo-1576834976341-53b1b975c6f9?w=600',
            color: 'from-blue-500/20 to-blue-600/30',
        },
        {
            name: 'Skincare',
            slug: 'skincare',
            description: 'Natural beauty products',
            image: 'https://images.unsplash.com/photo-1677735476292-0fc57ab097b2?w=600',
            color: 'from-pink-500/20 to-pink-600/30',
        },
        {
            name: 'Life Care',
            slug: 'lifecare',
            description: 'Sustainable daily essentials',
            image: 'https://images.unsplash.com/photo-1601546101711-958d96b336bc?w=600',
            color: 'from-green-500/20 to-green-600/30',
        },
    ];

    const features = [
        {
            icon: Truck,
            title: 'Free Delivery',
            description: 'On orders over $50',
        },
        {
            icon: Shield,
            title: 'Secure Payment',
            description: 'Safe bank transfers',
        },
        {
            icon: Leaf,
            title: 'Eco-Friendly',
            description: 'Sustainable products',
        },
        {
            icon: Sparkles,
            title: 'Premium Quality',
            description: 'Carefully curated',
        },
    ];

    return (
        <Layout>
            {/* Hero Section */}
            <section className="hero-gradient py-16 md:py-24 lg:py-32">
                <div className="container-main">
                    <div className="grid lg:grid-cols-2 gap-12 items-center">
                        <div className="animate-fade-in">
                            <span className="category-label text-accent mb-4 inline-block">Octavia's Collection</span>
                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground tracking-tight leading-tight">
                                Beauty & Clean
                                <br />
                                <span className="text-primary">Living Starts Here</span>
                            </h1>
                            <p className="text-lg text-muted-foreground mt-6 max-w-lg">
                                Discover Octavia's curated collection of eco-friendly cleaning detergents, premium skincare, and sustainable life care essentials.
                            </p>
                            <div className="flex flex-wrap gap-4 mt-8">
                                <Link to="/products">
                                    <Button className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-base" data-testid="shop-now-btn">
                                        Shop Now
                                        <ArrowRight className="ml-2 w-5 h-5" />
                                    </Button>
                                </Link>
                                <Link to="/products?category=skincare">
                                    <Button variant="outline" className="rounded-full border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground px-8 py-6 text-base" data-testid="explore-skincare-btn">
                                        Explore Skincare
                                    </Button>
                                </Link>
                            </div>
                        </div>
                        <div className="relative animate-fade-in stagger-2">
                            <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl">
                                <img
                                    src="https://images.unsplash.com/photo-1601066330689-b1e20ab89810?w=800"
                                    alt="Natural products"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-2xl shadow-xl animate-slide-in stagger-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center">
                                        <Leaf className="w-6 h-6 text-accent" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-foreground">100% Natural</p>
                                        <p className="text-sm text-muted-foreground">Eco-friendly products</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="py-12 border-b border-border">
                <div className="container-main">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                        {features.map((feature, index) => (
                            <div
                                key={feature.title}
                                className="flex flex-col items-center text-center p-4 animate-fade-in"
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center mb-3">
                                    <feature.icon className="w-6 h-6 text-primary" />
                                </div>
                                <h3 className="font-semibold text-foreground" style={{ fontFamily: 'DM Sans, sans-serif' }}>{feature.title}</h3>
                                <p className="text-sm text-muted-foreground">{feature.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Categories */}
            <section className="py-16 md:py-24">
                <div className="container-main">
                    <div className="text-center mb-12">
                        <span className="category-label text-accent">Browse</span>
                        <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">Shop by Category</h2>
                    </div>
                    <div className="category-grid">
                        {categories.map((category, index) => (
                            <Link
                                key={category.slug}
                                to={`/products?category=${category.slug}`}
                                className={`group relative overflow-hidden rounded-2xl ${index === 0 ? 'aspect-square md:aspect-auto' : 'aspect-video md:aspect-auto'}`}
                                data-testid={`category-${category.slug}`}
                            >
                                <img
                                    src={category.image}
                                    alt={category.name}
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                                <div className={`absolute inset-0 bg-gradient-to-t ${category.color} to-black/50`} />
                                <div className="absolute inset-0 flex flex-col justify-end p-6">
                                    <h3 className="text-2xl font-bold text-white">{category.name}</h3>
                                    <p className="text-white/80 text-sm mt-1">{category.description}</p>
                                    <span className="inline-flex items-center text-white font-medium mt-3 group-hover:gap-3 gap-2 transition-all">
                                        Shop Now <ArrowRight className="w-4 h-4" />
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Featured Products */}
            <section className="py-16 md:py-24 bg-secondary/30">
                <div className="container-main">
                    <div className="flex items-end justify-between mb-12">
                        <div>
                            <span className="category-label text-accent">Popular</span>
                            <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">Featured Products</h2>
                        </div>
                        <Link
                            to="/products"
                            className="hidden sm:flex items-center gap-2 text-primary font-medium hover:gap-3 transition-all"
                            data-testid="view-all-products"
                        >
                            View All <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>

                    {loading ? (
                        <div className="product-grid">
                            {[...Array(4)].map((_, i) => (
                                <div key={i} className="bg-card rounded-2xl border border-border overflow-hidden animate-pulse">
                                    <div className="aspect-square bg-muted" />
                                    <div className="p-4 space-y-3">
                                        <div className="h-4 bg-muted rounded w-1/4" />
                                        <div className="h-5 bg-muted rounded w-3/4" />
                                        <div className="h-4 bg-muted rounded w-full" />
                                        <div className="h-8 bg-muted rounded w-1/3" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="product-grid">
                            {featuredProducts.map((product, index) => (
                                <div key={product.id} className="animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                                    <ProductCard product={product} />
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="sm:hidden mt-8 text-center">
                        <Link to="/products">
                            <Button variant="outline" className="rounded-full" data-testid="mobile-view-all">
                                View All Products
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-16 md:py-24">
                <div className="container-main">
                    <div className="bg-primary rounded-3xl p-8 md:p-16 text-center">
                        <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground">
                            Ready to Start Your Beauty & Clean Living Journey?
                        </h2>
                        <p className="text-primary-foreground/80 mt-4 max-w-2xl mx-auto">
                            Join thousands of satisfied customers who have made the switch to Octavia's natural, eco-friendly products for their homes and beauty routines.
                        </p>
                        <Link to="/products">
                            <Button className="mt-8 rounded-full bg-white text-primary hover:bg-white/90 px-8 py-6 text-base" data-testid="cta-shop-btn">
                                Start Shopping
                                <ArrowRight className="ml-2 w-5 h-5" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>
        </Layout>
    );
};

export default HomePage;
