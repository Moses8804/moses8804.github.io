import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, ChevronRight, Clock, CheckCircle, Truck, XCircle } from 'lucide-react';
import { ordersAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';

const OrdersPage = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user, loading: authLoading } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/login', { state: { from: { pathname: '/orders' } } });
            return;
        }
        if (!authLoading && user) {
            fetchOrders();
        }
    }, [user, navigate, authLoading]);

    const fetchOrders = async () => {
        try {
            const response = await ordersAPI.getAll();
            setOrders(response.data);
        } catch (error) {
            console.error('Failed to fetch orders:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'pending':
                return <Clock className="w-5 h-5 text-yellow-600" />;
            case 'processing':
                return <Package className="w-5 h-5 text-blue-600" />;
            case 'shipped':
                return <Truck className="w-5 h-5 text-purple-600" />;
            case 'delivered':
                return <CheckCircle className="w-5 h-5 text-green-600" />;
            case 'cancelled':
                return <XCircle className="w-5 h-5 text-red-600" />;
            default:
                return <Clock className="w-5 h-5 text-muted-foreground" />;
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            pending: 'badge-pending',
            processing: 'bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium',
            shipped: 'badge-shipped',
            delivered: 'badge-delivered',
            cancelled: 'bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium',
        };
        return badges[status] || 'badge-pending';
    };

    const getPaymentBadge = (status) => {
        const badges = {
            awaiting_payment: 'badge-pending',
            paid: 'badge-paid',
            failed: 'bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium',
        };
        return badges[status] || 'badge-pending';
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    if (authLoading) {
        return (
            <Layout>
                <div className="min-h-[50vh] flex items-center justify-center">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
            </Layout>
        );
    }

    if (!user) return null;

    return (
        <Layout>
            <div className="py-8 md:py-12">
                <div className="container-main max-w-4xl">
                    <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-8">My Orders</h1>

                    {loading ? (
                        <div className="space-y-4">
                            {[...Array(3)].map((_, i) => (
                                <div key={i} className="bg-card rounded-2xl border border-border p-6 animate-pulse">
                                    <div className="flex justify-between mb-4">
                                        <div className="h-5 bg-muted rounded w-1/4" />
                                        <div className="h-5 bg-muted rounded w-1/6" />
                                    </div>
                                    <div className="h-4 bg-muted rounded w-1/3 mb-4" />
                                    <div className="flex gap-4">
                                        <div className="w-16 h-16 bg-muted rounded-lg" />
                                        <div className="w-16 h-16 bg-muted rounded-lg" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="text-center py-16 bg-card rounded-2xl border border-border">
                            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                            <h2 className="text-xl font-semibold text-foreground mb-2">No orders yet</h2>
                            <p className="text-muted-foreground mb-6">Start shopping to see your orders here</p>
                            <Link to="/products">
                                <button className="btn-primary" data-testid="start-shopping">Start Shopping</button>
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {orders.map((order, index) => (
                                <Link
                                    key={order.id}
                                    to={`/orders/${order.id}`}
                                    className="block bg-card rounded-2xl border border-border p-6 hover:border-primary/50 transition-colors animate-fade-in"
                                    style={{ animationDelay: `${index * 0.1}s` }}
                                    data-testid={`order-${order.id}`}
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                {getStatusIcon(order.status)}
                                                <span className="font-semibold text-foreground">Order #{order.id}</span>
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-1">
                                                {formatDate(order.created_at)}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={getStatusBadge(order.status)}>
                                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                            </span>
                                            <span className={getPaymentBadge(order.payment_status)}>
                                                {order.payment_status === 'awaiting_payment' ? 'Awaiting Payment' : order.payment_status.charAt(0).toUpperCase() + order.payment_status.slice(1)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="flex -space-x-2">
                                                {order.items.slice(0, 3).map((item, i) => (
                                                    <img
                                                        key={i}
                                                        src={item.image_url}
                                                        alt={item.name}
                                                        className="w-12 h-12 rounded-lg border-2 border-white object-cover"
                                                    />
                                                ))}
                                                {order.items.length > 3 && (
                                                    <div className="w-12 h-12 rounded-lg border-2 border-white bg-secondary flex items-center justify-center text-sm font-medium">
                                                        +{order.items.length - 3}
                                                    </div>
                                                )}
                                            </div>
                                            <span className="text-sm text-muted-foreground ml-2">
                                                {order.items.length} item{order.items.length > 1 ? 's' : ''}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-primary">${order.total.toFixed(2)}</span>
                                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
};

export default OrdersPage;
