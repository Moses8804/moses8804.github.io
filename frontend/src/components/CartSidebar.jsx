import { X, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';

export const CartSidebar = () => {
    const { cart, isOpen, closeCart, updateQuantity, removeFromCart, loading } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();

    const handleCheckout = () => {
        closeCart();
        navigate('/checkout');
    };

    const handleLogin = () => {
        closeCart();
        navigate('/login');
    };

    return (
        <>
            {/* Overlay */}
            <div
                className={`modal-overlay ${isOpen ? 'open' : ''}`}
                onClick={closeCart}
            />

            {/* Sidebar */}
            <div className={`cart-sidebar ${isOpen ? 'open' : ''}`} data-testid="cart-sidebar">
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-border">
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            <ShoppingBag className="w-5 h-5" />
                            Your Cart
                        </h2>
                        <button
                            onClick={closeCart}
                            className="p-2 hover:bg-secondary rounded-full transition-colors"
                            data-testid="close-cart"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Cart Items */}
                    <div className="flex-1 overflow-y-auto p-4">
                        {!user ? (
                            <div className="flex flex-col items-center justify-center h-full text-center">
                                <ShoppingBag className="w-16 h-16 text-muted-foreground mb-4" />
                                <p className="text-muted-foreground mb-4">Please login to view your cart</p>
                                <Button onClick={handleLogin} className="rounded-full" data-testid="cart-login-btn">
                                    Login
                                </Button>
                            </div>
                        ) : cart.items.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-center">
                                <ShoppingBag className="w-16 h-16 text-muted-foreground mb-4" />
                                <p className="text-muted-foreground">Your cart is empty</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {cart.items.map((item, index) => (
                                    <div
                                        key={item.product_id}
                                        className="flex gap-4 p-3 bg-white rounded-xl border border-border animate-fade-in"
                                        style={{ animationDelay: `${index * 0.1}s` }}
                                        data-testid={`cart-item-${item.product_id}`}
                                    >
                                        <img
                                            src={item.product?.image_url}
                                            alt={item.product?.name}
                                            className="w-20 h-20 object-cover rounded-lg"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-medium text-sm truncate">{item.product?.name}</h3>
                                            <p className="text-primary font-semibold mt-1">
                                                ${item.product?.price?.toFixed(2)}
                                            </p>
                                            <div className="flex items-center gap-2 mt-2">
                                                <button
                                                    onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                                                    className="quantity-btn"
                                                    disabled={loading}
                                                    data-testid={`decrease-qty-${item.product_id}`}
                                                >
                                                    <Minus className="w-4 h-4" />
                                                </button>
                                                <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                                                <button
                                                    onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                                                    className="quantity-btn"
                                                    disabled={loading}
                                                    data-testid={`increase-qty-${item.product_id}`}
                                                >
                                                    <Plus className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => removeFromCart(item.product_id)}
                                                    className="ml-auto p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                                                    disabled={loading}
                                                    data-testid={`remove-item-${item.product_id}`}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    {user && cart.items.length > 0 && (
                        <div className="p-4 border-t border-border bg-white">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="text-xl font-bold text-primary">${cart.total?.toFixed(2)}</span>
                            </div>
                            <p className="text-xs text-muted-foreground mb-4">
                                Shipping and delivery fee calculated at checkout
                            </p>
                            <Button
                                onClick={handleCheckout}
                                className="w-full rounded-full bg-accent hover:bg-accent/90 text-accent-foreground"
                                data-testid="checkout-btn"
                            >
                                Proceed to Checkout
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};
