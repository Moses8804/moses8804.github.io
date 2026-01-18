import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Truck, CreditCard, MapPin, Check } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ordersAPI, deliveryAPI } from '../lib/api';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const CheckoutPage = () => {
    const { cart, fetchCart } = useCart();
    const { user, loading } = useAuth();
    const navigate = useNavigate();

    const [submitting, setSubmitting] = useState(false);
    const [deliveryFees, setDeliveryFees] = useState({ standard: 5, express: 15, free_threshold: 50 });
    const [deliveryType, setDeliveryType] = useState('standard');
    const [formData, setFormData] = useState({
        full_name: user?.name || '',
        phone: user?.phone || '',
        address: '',
        city: '',
        postal_code: '',
        notes: '',
    });

    useEffect(() => {
        if (!loading && !user) {
            navigate('/login', { state: { from: { pathname: '/checkout' } } });
            return;
        }
        if (!loading && cart.items.length === 0) {
            navigate('/products');
            return;
        }
        if (!loading) {
            fetchDeliveryFees();
        }
    }, [user, cart.items.length, navigate, loading]);

    const fetchDeliveryFees = async () => {
        try {
            const response = await deliveryAPI.getFees();
            setDeliveryFees(response.data);
        } catch (error) {
            console.error('Failed to fetch delivery fees:', error);
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const calculateDeliveryFee = () => {
        if (cart.total >= deliveryFees.free_threshold) return 0;
        return deliveryType === 'express' ? deliveryFees.express : deliveryFees.standard;
    };

    const deliveryFee = calculateDeliveryFee();
    const total = cart.total + deliveryFee;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            const orderData = {
                delivery_info: formData,
                delivery_fee: deliveryFee,
            };
            const response = await ordersAPI.create(orderData);
            await fetchCart();
            navigate(`/orders/${response.data.id}`, { state: { newOrder: true } });
            toast.success('Order placed successfully!');
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to place order');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading || !user || cart.items.length === 0) {
        return (
            <Layout>
                <div className="min-h-[50vh] flex items-center justify-center">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="py-8 md:py-12">
                <div className="container-main">
                    <Link
                        to="/products"
                        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
                        data-testid="continue-shopping"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Continue Shopping
                    </Link>

                    <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-8">Checkout</h1>

                    <div className="grid lg:grid-cols-3 gap-8">
                        {/* Form */}
                        <div className="lg:col-span-2">
                            <form onSubmit={handleSubmit} className="space-y-8">
                                {/* Delivery Information */}
                                <div className="bg-card rounded-2xl border border-border p-6 animate-fade-in">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                            <MapPin className="w-5 h-5 text-primary" />
                                        </div>
                                        <h2 className="text-xl font-semibold text-foreground">Delivery Information</h2>
                                    </div>

                                    <div className="grid sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="form-label">Full Name *</label>
                                            <input
                                                type="text"
                                                name="full_name"
                                                value={formData.full_name}
                                                onChange={handleChange}
                                                className="form-input"
                                                required
                                                data-testid="fullname-input"
                                            />
                                        </div>
                                        <div>
                                            <label className="form-label">Phone *</label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleChange}
                                                className="form-input"
                                                required
                                                data-testid="phone-input"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="form-label">Address *</label>
                                            <input
                                                type="text"
                                                name="address"
                                                value={formData.address}
                                                onChange={handleChange}
                                                placeholder="Street address, apartment, suite, etc."
                                                className="form-input"
                                                required
                                                data-testid="address-input"
                                            />
                                        </div>
                                        <div>
                                            <label className="form-label">City *</label>
                                            <input
                                                type="text"
                                                name="city"
                                                value={formData.city}
                                                onChange={handleChange}
                                                className="form-input"
                                                required
                                                data-testid="city-input"
                                            />
                                        </div>
                                        <div>
                                            <label className="form-label">Postal Code *</label>
                                            <input
                                                type="text"
                                                name="postal_code"
                                                value={formData.postal_code}
                                                onChange={handleChange}
                                                className="form-input"
                                                required
                                                data-testid="postal-input"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="form-label">Delivery Notes (Optional)</label>
                                            <textarea
                                                name="notes"
                                                value={formData.notes}
                                                onChange={handleChange}
                                                rows={3}
                                                placeholder="Any special instructions for delivery"
                                                className="form-input resize-none"
                                                data-testid="notes-input"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Delivery Options */}
                                <div className="bg-card rounded-2xl border border-border p-6 animate-fade-in stagger-2">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                            <Truck className="w-5 h-5 text-primary" />
                                        </div>
                                        <h2 className="text-xl font-semibold text-foreground">Delivery Options</h2>
                                    </div>

                                    <RadioGroup value={deliveryType} onValueChange={setDeliveryType} className="space-y-3">
                                        <div className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-colors ${deliveryType === 'standard' ? 'border-primary bg-primary/5' : 'border-border'}`}>
                                            <div className="flex items-center gap-3">
                                                <RadioGroupItem value="standard" id="standard" data-testid="standard-delivery" />
                                                <Label htmlFor="standard" className="cursor-pointer">
                                                    <span className="font-medium">Standard Delivery</span>
                                                    <span className="block text-sm text-muted-foreground">3-5 business days</span>
                                                </Label>
                                            </div>
                                            <span className="font-semibold text-primary">
                                                {cart.total >= deliveryFees.free_threshold ? 'FREE' : `$${deliveryFees.standard.toFixed(2)}`}
                                            </span>
                                        </div>
                                        <div className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-colors ${deliveryType === 'express' ? 'border-primary bg-primary/5' : 'border-border'}`}>
                                            <div className="flex items-center gap-3">
                                                <RadioGroupItem value="express" id="express" data-testid="express-delivery" />
                                                <Label htmlFor="express" className="cursor-pointer">
                                                    <span className="font-medium">Express Delivery</span>
                                                    <span className="block text-sm text-muted-foreground">1-2 business days</span>
                                                </Label>
                                            </div>
                                            <span className="font-semibold text-primary">
                                                {cart.total >= deliveryFees.free_threshold ? 'FREE' : `$${deliveryFees.express.toFixed(2)}`}
                                            </span>
                                        </div>
                                    </RadioGroup>

                                    {cart.total < deliveryFees.free_threshold && (
                                        <p className="text-sm text-muted-foreground mt-4 p-3 bg-secondary/50 rounded-lg">
                                            Add ${(deliveryFees.free_threshold - cart.total).toFixed(2)} more for free delivery!
                                        </p>
                                    )}
                                </div>

                                {/* Payment Method */}
                                <div className="bg-card rounded-2xl border border-border p-6 animate-fade-in stagger-3">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                            <CreditCard className="w-5 h-5 text-primary" />
                                        </div>
                                        <h2 className="text-xl font-semibold text-foreground">Payment Method</h2>
                                    </div>

                                    <div className="p-4 rounded-xl border-2 border-primary bg-primary/5">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                                                <Check className="w-4 h-4 text-primary-foreground" />
                                            </div>
                                            <div>
                                                <span className="font-medium">Bank Transfer</span>
                                                <span className="block text-sm text-muted-foreground">
                                                    Bank details will be provided after order confirmation
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full rounded-full bg-accent hover:bg-accent/90 text-accent-foreground py-6 text-lg lg:hidden"
                                    data-testid="place-order-btn-mobile"
                                >
                                    {submitting ? 'Processing...' : `Place Order - $${total.toFixed(2)}`}
                                </Button>
                            </form>
                        </div>

                        {/* Order Summary */}
                        <div className="lg:col-span-1">
                            <div className="bg-card rounded-2xl border border-border p-6 sticky top-24 animate-fade-in stagger-2">
                                <h2 className="text-xl font-semibold text-foreground mb-6">Order Summary</h2>

                                {/* Items */}
                                <div className="space-y-4 max-h-64 overflow-y-auto mb-6">
                                    {cart.items.map((item) => (
                                        <div key={item.product_id} className="flex gap-3">
                                            <img
                                                src={item.product?.image_url}
                                                alt={item.product?.name}
                                                className="w-16 h-16 object-cover rounded-lg"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-sm font-medium truncate">{item.product?.name}</h4>
                                                <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                                                <p className="text-sm font-semibold text-primary">${item.item_total?.toFixed(2)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Totals */}
                                <div className="border-t border-border pt-4 space-y-3">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span>${cart.total?.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Delivery</span>
                                        <span>{deliveryFee === 0 ? 'FREE' : `$${deliveryFee.toFixed(2)}`}</span>
                                    </div>
                                    <div className="flex justify-between text-lg font-bold border-t border-border pt-3">
                                        <span>Total</span>
                                        <span className="text-primary">${total.toFixed(2)}</span>
                                    </div>
                                </div>

                                <Button
                                    onClick={handleSubmit}
                                    disabled={submitting}
                                    className="w-full mt-6 rounded-full bg-accent hover:bg-accent/90 text-accent-foreground hidden lg:flex"
                                    data-testid="place-order-btn"
                                >
                                    {submitting ? 'Processing...' : 'Place Order'}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default CheckoutPage;
