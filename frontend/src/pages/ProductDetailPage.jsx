import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, Minus, Plus, ArrowLeft, Check, Truck, Shield, Leaf } from 'lucide-react';
import { productsAPI } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { ProductCard } from '../components/ProductCard';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const ProductDetailPage = () => {
    const { id } = useParams();
    const [product, setProduct] = useState(null);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const [isAdding, setIsAdding] = useState(false);

    const { addToCart, openCart } = useCart();
    const { user } = useAuth();

    useEffect(() => {
        fetchProduct();
    }, [id]);

    const fetchProduct = async () => {
        try {
            setLoading(true);
            const response = await productsAPI.getById(id);
            setProduct(response.data);

            // Fetch related products
            const relatedResponse = await productsAPI.getAll({ category: response.data.category });
            setRelatedProducts(relatedResponse.data.filter(p => p.id !== id).slice(0, 4));
        } catch (error) {
            console.error('Failed to fetch product:', error);
            toast.error('Product not found');
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCart = async () => {
        if (!user) {
            toast.error('Please login to add items to cart');
            return;
        }

        if (product.stock < quantity) {
            toast.error('Not enough stock available');
            return;
        }

        try {
            setIsAdding(true);
            await addToCart(product.id, quantity);
            toast.success(`${product.name} added to cart`);
            openCart();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to add to cart');
        } finally {
            setIsAdding(false);
        }
    };

    const categoryColors = {
        cleaning: 'bg-blue-100 text-blue-800',
        skincare: 'bg-pink-100 text-pink-800',
        lifecare: 'bg-green-100 text-green-800',
    };

    if (loading) {
        return (
            <Layout>
                <div className="py-8 md:py-12">
                    <div className="container-main">
                        <div className="grid lg:grid-cols-2 gap-12">
                            <div className="aspect-square bg-muted rounded-2xl animate-pulse" />
                            <div className="space-y-4">
                                <div className="h-6 bg-muted rounded w-1/4" />
                                <div className="h-10 bg-muted rounded w-3/4" />
                                <div className="h-24 bg-muted rounded" />
                                <div className="h-12 bg-muted rounded w-1/3" />
                            </div>
                        </div>
                    </div>
                </div>
            </Layout>
        );
    }

    if (!product) {
        return (
            <Layout>
                <div className="py-16 text-center">
                    <h1 className="text-2xl font-bold text-foreground">Product not found</h1>
                    <Link to="/products" className="text-primary hover:underline mt-4 inline-block">
                        Back to Products
                    </Link>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="py-8 md:py-12">
                <div className="container-main">
                    {/* Breadcrumb */}
                    <Link
                        to="/products"
                        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
                        data-testid="back-to-products"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Products
                    </Link>

                    <div className="grid lg:grid-cols-2 gap-12">
                        {/* Product Image */}
                        <div className="animate-fade-in">
                            <div className="aspect-square rounded-2xl overflow-hidden bg-secondary">
                                <img
                                    src={product.image_url}
                                    alt={product.name}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        </div>

                        {/* Product Info */}
                        <div className="animate-fade-in stagger-2">
                            <span className={`category-label px-3 py-1 rounded-full ${categoryColors[product.category] || 'bg-secondary text-secondary-foreground'}`}>
                                {product.category}
                            </span>

                            <h1 className="text-3xl md:text-4xl font-bold text-foreground mt-4" data-testid="product-name">
                                {product.name}
                            </h1>

                            <p className="text-muted-foreground mt-4 text-lg leading-relaxed">
                                {product.description}
                            </p>

                            <div className="mt-6">
                                <span className="text-4xl font-bold text-primary" data-testid="product-price">
                                    ${product.price.toFixed(2)}
                                </span>
                            </div>

                            {/* Stock Status */}
                            <div className="mt-4">
                                {product.stock > 0 ? (
                                    <span className="inline-flex items-center gap-2 text-green-600">
                                        <Check className="w-4 h-4" />
                                        In Stock ({product.stock} available)
                                    </span>
                                ) : (
                                    <span className="stock-out">Out of Stock</span>
                                )}
                            </div>

                            {/* Quantity Selector */}
                            {product.stock > 0 && (
                                <div className="mt-6">
                                    <label className="form-label">Quantity</label>
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-2 bg-secondary rounded-xl p-1">
                                            <button
                                                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                                className="quantity-btn"
                                                disabled={quantity <= 1}
                                                data-testid="decrease-quantity"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <span className="w-12 text-center font-medium" data-testid="quantity-value">{quantity}</span>
                                            <button
                                                onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                                                className="quantity-btn"
                                                disabled={quantity >= product.stock}
                                                data-testid="increase-quantity"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                        <span className="text-muted-foreground text-sm">
                                            Max: {product.stock}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Add to Cart Button */}
                            <Button
                                onClick={handleAddToCart}
                                disabled={isAdding || product.stock <= 0}
                                className="w-full mt-8 rounded-full bg-accent hover:bg-accent/90 text-accent-foreground py-6 text-lg"
                                data-testid="add-to-cart-btn"
                            >
                                <ShoppingCart className="w-5 h-5 mr-2" />
                                {isAdding ? 'Adding...' : 'Add to Cart'}
                            </Button>

                            {/* Features */}
                            <div className="mt-8 grid grid-cols-3 gap-4">
                                <div className="flex flex-col items-center text-center p-4 bg-secondary/50 rounded-xl">
                                    <Truck className="w-6 h-6 text-primary mb-2" />
                                    <span className="text-xs text-muted-foreground">Free Delivery Over $50</span>
                                </div>
                                <div className="flex flex-col items-center text-center p-4 bg-secondary/50 rounded-xl">
                                    <Shield className="w-6 h-6 text-primary mb-2" />
                                    <span className="text-xs text-muted-foreground">Secure Payment</span>
                                </div>
                                <div className="flex flex-col items-center text-center p-4 bg-secondary/50 rounded-xl">
                                    <Leaf className="w-6 h-6 text-primary mb-2" />
                                    <span className="text-xs text-muted-foreground">Eco-Friendly</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Related Products */}
                    {relatedProducts.length > 0 && (
                        <section className="mt-16 md:mt-24">
                            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-8">
                                Related Products
                            </h2>
                            <div className="product-grid">
                                {relatedProducts.map((product, index) => (
                                    <div key={product.id} className="animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                                        <ProductCard product={product} />
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </Layout>
    );
};

export default ProductDetailPage;
