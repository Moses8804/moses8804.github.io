import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Eye } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export const ProductCard = ({ product }) => {
    const [isAdding, setIsAdding] = useState(false);
    const { addToCart, openCart } = useCart();
    const { user } = useAuth();

    const handleAddToCart = async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!user) {
            toast.error('Please login to add items to cart');
            return;
        }

        if (product.stock <= 0) {
            toast.error('Product is out of stock');
            return;
        }

        try {
            setIsAdding(true);
            await addToCart(product.id, 1);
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

    return (
        <div className="product-card bg-card rounded-2xl border border-border overflow-hidden group" data-testid={`product-card-${product.id}`}>
            <Link to={`/products/${product.id}`} className="block">
                <div className="relative aspect-square overflow-hidden bg-secondary">
                    <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {product.featured && (
                        <span className="absolute top-3 left-3 bg-accent text-accent-foreground text-xs font-medium px-3 py-1 rounded-full">
                            Featured
                        </span>
                    )}
                    {product.stock <= 0 && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <span className="bg-white text-foreground text-sm font-medium px-4 py-2 rounded-full">
                                Out of Stock
                            </span>
                        </div>
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <div className="flex items-center gap-2">
                            <span className="bg-white text-foreground p-3 rounded-full shadow-lg">
                                <Eye className="w-5 h-5" />
                            </span>
                        </div>
                    </div>
                </div>
            </Link>

            <div className="p-4">
                <span className={`category-label px-2 py-1 rounded-full ${categoryColors[product.category] || 'bg-secondary text-secondary-foreground'}`}>
                    {product.category}
                </span>

                <Link to={`/products/${product.id}`}>
                    <h3 className="font-semibold text-foreground mt-3 hover:text-primary transition-colors line-clamp-1" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                        {product.name}
                    </h3>
                </Link>

                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                    {product.description}
                </p>

                <div className="flex items-center justify-between mt-4">
                    <span className="price-tag">${product.price.toFixed(2)}</span>
                    <button
                        onClick={handleAddToCart}
                        disabled={isAdding || product.stock <= 0}
                        className="p-3 bg-primary text-primary-foreground rounded-full hover:bg-primary/90 transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                        data-testid={`add-to-cart-${product.id}`}
                    >
                        <ShoppingCart className="w-5 h-5" />
                    </button>
                </div>

                {product.stock > 0 && product.stock <= 10 && (
                    <p className="stock-low mt-2">Only {product.stock} left in stock</p>
                )}
            </div>
        </div>
    );
};
