import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Copy, Check, MapPin, Clock, Package, Truck, CheckCircle, CreditCard } from 'lucide-react';
import { ordersAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { toast } from 'sonner';

const OrderDetailPage = () => {
    const { id } = useParams();
    const location = useLocation();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const { user } = useAuth();
    const isNewOrder = location.state?.newOrder;

    useEffect(() => {
        fetchOrder();
    }, [id]);

    const fetchOrder = async () => {
        try {
            const response = await ordersAPI.getById(id);
            setOrder(response.data);
        } catch (error) {
            console.error('Failed to fetch order:', error);
            toast.error('Order not found');
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success('Copied to clipboard');
        setTimeout(() => setCopied(false), 2000);
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const statusSteps = [
        { key: 'pending', label: 'Order Placed', icon: Clock },
        { key: 'processing', label: 'Processing', icon: Package },
        { key: 'shipped', label: 'Shipped', icon: Truck },
        { key: 'delivered', label: 'Delivered', icon: CheckCircle },
    ];

    const getStatusIndex = (status) => {
        const index = statusSteps.findIndex(s => s.key === status);
        return index === -1 ? 0 : index;
    };

    if (loading) {
        return (
            <Layout>
                <div className="py-8 md:py-12">
                    <div className="container-main max-w-4xl">
                        <div className="animate-pulse space-y-6">
                            <div className="h-8 bg-muted rounded w-1/4" />
                            <div className="bg-card rounded-2xl border border-border p-6">
                                <div className="h-20 bg-muted rounded" />
                            </div>
                        </div>
                    </div>
                </div>
            </Layout>
        );
    }

    if (!order) {
        return (
            <Layout>
                <div className="py-16 text-center">
                    <h1 className="text-2xl font-bold text-foreground">Order not found</h1>
                    <Link to="/orders" className="text-primary hover:underline mt-4 inline-block">
                        Back to Orders
                    </Link>
                </div>
            </Layout>
        );
    }

    const currentStatusIndex = getStatusIndex(order.status);

    return (
        <Layout>
            <div className="py-8 md:py-12">
                <div className="container-main max-w-4xl">
                    <Link
                        to="/orders"
                        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6"
                        data-testid="back-to-orders"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Orders
                    </Link>

                    {/* Success Banner for New Orders */}
                    {isNewOrder && (
                        <div className="bg-green-50 border border-green-200 rounded-2xl p-6 mb-6 animate-fade-in">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                                    <CheckCircle className="w-6 h-6 text-green-600" />
                                </div>
                                <div>
                                    <h2 className="font-semibold text-green-800">Order Confirmed!</h2>
                                    <p className="text-green-700 text-sm">
                                        Thank you for your order. Please complete the bank transfer to process your order.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 className="text-2xl md:text-3xl font-bold text-foreground" data-testid="order-id">
                                Order #{order.id}
                            </h1>
                            <p className="text-muted-foreground">{formatDate(order.created_at)}</p>
                        </div>
                        <div className="flex gap-2">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                                order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                                order.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                                order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                'bg-yellow-100 text-yellow-800'
                            }`}>
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                                order.payment_status === 'paid' ? 'bg-green-100 text-green-800' :
                                order.payment_status === 'failed' ? 'bg-red-100 text-red-800' :
                                'bg-yellow-100 text-yellow-800'
                            }`}>
                                {order.payment_status === 'awaiting_payment' ? 'Awaiting Payment' : 
                                 order.payment_status.charAt(0).toUpperCase() + order.payment_status.slice(1)}
                            </span>
                        </div>
                    </div>

                    {/* Status Timeline */}
                    {order.status !== 'cancelled' && (
                        <div className="bg-card rounded-2xl border border-border p-6 mb-6 animate-fade-in">
                            <h2 className="font-semibold text-foreground mb-6">Order Status</h2>
                            <div className="flex justify-between relative">
                                {/* Progress Line */}
                                <div className="absolute top-5 left-0 right-0 h-0.5 bg-muted">
                                    <div 
                                        className="h-full bg-primary transition-all duration-500"
                                        style={{ width: `${(currentStatusIndex / (statusSteps.length - 1)) * 100}%` }}
                                    />
                                </div>
                                
                                {statusSteps.map((step, index) => {
                                    const isCompleted = index <= currentStatusIndex;
                                    const isCurrent = index === currentStatusIndex;
                                    const Icon = step.icon;
                                    
                                    return (
                                        <div key={step.key} className="flex flex-col items-center relative z-10">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                                                isCompleted ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                                            } ${isCurrent ? 'ring-4 ring-primary/20' : ''}`}>
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <span className={`text-xs mt-2 text-center ${
                                                isCompleted ? 'text-foreground font-medium' : 'text-muted-foreground'
                                            }`}>
                                                {step.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Bank Transfer Details */}
                    {order.payment_status === 'awaiting_payment' && (
                        <div className="bg-accent/10 border border-accent/30 rounded-2xl p-6 mb-6 animate-fade-in stagger-2">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-accent/20 rounded-full flex items-center justify-center">
                                    <CreditCard className="w-5 h-5 text-accent" />
                                </div>
                                <h2 className="font-semibold text-foreground">Bank Transfer Details</h2>
                            </div>
                            <p className="text-sm text-muted-foreground mb-4">
                                Please transfer the total amount to the following bank account:
                            </p>
                            <div className="space-y-3 bg-white rounded-xl p-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">Bank Name</span>
                                    <span className="font-medium">{order.bank_details?.bank_name}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">Account Name</span>
                                    <span className="font-medium">{order.bank_details?.account_name}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">Account Number</span>
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium">{order.bank_details?.account_number}</span>
                                        <button
                                            onClick={() => copyToClipboard(order.bank_details?.account_number)}
                                            className="p-1 hover:bg-secondary rounded"
                                            data-testid="copy-account"
                                        >
                                            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                                        </button>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">Reference</span>
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium text-accent">{order.bank_details?.reference}</span>
                                        <button
                                            onClick={() => copyToClipboard(order.bank_details?.reference)}
                                            className="p-1 hover:bg-secondary rounded"
                                            data-testid="copy-reference"
                                        >
                                            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                                        </button>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center pt-3 border-t border-border">
                                    <span className="text-sm font-medium">Amount to Pay</span>
                                    <span className="text-xl font-bold text-primary">${order.total.toFixed(2)}</span>
                                </div>
                            </div>
                            <p className="text-xs text-muted-foreground mt-4">
                                * Please include the reference number in your transfer. Your order will be processed after payment confirmation.
                            </p>
                        </div>
                    )}

                    <div className="grid md:grid-cols-2 gap-6">
                        {/* Order Items */}
                        <div className="bg-card rounded-2xl border border-border p-6 animate-fade-in stagger-3">
                            <h2 className="font-semibold text-foreground mb-4">Order Items</h2>
                            <div className="space-y-4">
                                {order.items.map((item, index) => (
                                    <div key={index} className="flex gap-3">
                                        <img
                                            src={item.image_url}
                                            alt={item.name}
                                            className="w-16 h-16 rounded-lg object-cover"
                                        />
                                        <div className="flex-1">
                                            <h4 className="font-medium text-sm">{item.name}</h4>
                                            <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                                            <p className="text-sm font-semibold text-primary">${item.item_total.toFixed(2)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="border-t border-border mt-4 pt-4 space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>${order.subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Delivery</span>
                                    <span>{order.delivery_fee === 0 ? 'FREE' : `$${order.delivery_fee.toFixed(2)}`}</span>
                                </div>
                                <div className="flex justify-between font-bold text-lg border-t border-border pt-2">
                                    <span>Total</span>
                                    <span className="text-primary">${order.total.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Delivery Info */}
                        <div className="bg-card rounded-2xl border border-border p-6 animate-fade-in stagger-4">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                    <MapPin className="w-5 h-5 text-primary" />
                                </div>
                                <h2 className="font-semibold text-foreground">Delivery Address</h2>
                            </div>
                            <div className="space-y-2 text-sm">
                                <p className="font-medium">{order.delivery_info.full_name}</p>
                                <p className="text-muted-foreground">{order.delivery_info.phone}</p>
                                <p className="text-muted-foreground">{order.delivery_info.address}</p>
                                <p className="text-muted-foreground">
                                    {order.delivery_info.city}, {order.delivery_info.postal_code}
                                </p>
                                {order.delivery_info.notes && (
                                    <div className="mt-4 p-3 bg-secondary/50 rounded-lg">
                                        <p className="text-xs text-muted-foreground mb-1">Delivery Notes:</p>
                                        <p className="text-sm">{order.delivery_info.notes}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default OrderDetailPage;
