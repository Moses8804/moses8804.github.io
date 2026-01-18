import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
    LayoutDashboard, Package, ShoppingCart, Users, Settings, LogOut, 
    Plus, Search, Edit2, Trash2, Eye, DollarSign, TrendingUp 
} from 'lucide-react';
import { adminAPI, productsAPI, ordersAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '../components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '../components/ui/dialog';
import { toast } from 'sonner';
import { Toaster } from '../components/ui/sonner';

const AdminPage = () => {
    const { user, logout, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [stats, setStats] = useState(null);
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [productModal, setProductModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [orderFilter, setOrderFilter] = useState('all');

    useEffect(() => {
        if (!authLoading && !user?.is_admin) {
            navigate('/login');
            return;
        }
        if (!authLoading && user?.is_admin) {
            fetchData();
        }
    }, [user, navigate, authLoading]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [statsRes, productsRes, ordersRes] = await Promise.all([
                adminAPI.getStats(),
                productsAPI.getAll(),
                ordersAPI.getAllAdmin(),
            ]);
            setStats(statsRes.data);
            setProducts(productsRes.data);
            setOrders(ordersRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteProduct = async (productId) => {
        if (!window.confirm('Are you sure you want to delete this product?')) return;
        try {
            await productsAPI.delete(productId);
            setProducts(products.filter(p => p.id !== productId));
            toast.success('Product deleted');
        } catch (error) {
            toast.error('Failed to delete product');
        }
    };

    const handleUpdateOrderStatus = async (orderId, status, paymentStatus) => {
        try {
            const params = {};
            if (status) params.status = status;
            if (paymentStatus) params.payment_status = paymentStatus;
            
            await ordersAPI.updateStatus(orderId, params);
            setOrders(orders.map(o => 
                o.id === orderId ? { ...o, ...params } : o
            ));
            toast.success('Order updated');
        } catch (error) {
            toast.error('Failed to update order');
        }
    };

    const filteredProducts = products.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredOrders = orderFilter === 'all' 
        ? orders 
        : orders.filter(o => o.status === orderFilter || o.payment_status === orderFilter);

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (!user?.is_admin) return null;

    const navItems = [
        { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { key: 'products', label: 'Products', icon: Package },
        { key: 'orders', label: 'Orders', icon: ShoppingCart },
    ];

    return (
        <div className="min-h-screen flex bg-background">
            <Toaster position="top-right" />
            
            {/* Sidebar */}
            <aside className="admin-sidebar hidden md:block">
                <div className="p-6">
                    <Link to="/" className="flex items-center gap-2">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                            <span className="text-primary font-bold text-lg">O</span>
                        </div>
                        <span className="text-xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                            Admin
                        </span>
                    </Link>
                </div>

                <nav className="mt-6 px-2">
                    {navItems.map((item) => (
                        <button
                            key={item.key}
                            onClick={() => setActiveTab(item.key)}
                            className={`admin-nav-item w-full ${activeTab === item.key ? 'active' : ''}`}
                            data-testid={`nav-${item.key}`}
                        >
                            <item.icon className="w-5 h-5" />
                            {item.label}
                        </button>
                    ))}
                </nav>

                <div className="absolute bottom-0 left-0 right-0 p-4">
                    <button
                        onClick={() => { logout(); navigate('/'); }}
                        className="admin-nav-item w-full text-white/60 hover:text-white"
                        data-testid="admin-logout"
                    >
                        <LogOut className="w-5 h-5" />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Mobile Header */}
            <div className="md:hidden fixed top-0 left-0 right-0 bg-primary text-white p-4 z-50">
                <div className="flex items-center justify-between">
                    <span className="font-bold">Admin Panel</span>
                    <div className="flex gap-2">
                        {navItems.map((item) => (
                            <button
                                key={item.key}
                                onClick={() => setActiveTab(item.key)}
                                className={`p-2 rounded-lg ${activeTab === item.key ? 'bg-white/20' : ''}`}
                            >
                                <item.icon className="w-5 h-5" />
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <main className="flex-1 p-6 md:p-8 mt-16 md:mt-0 overflow-auto">
                {/* Dashboard */}
                {activeTab === 'dashboard' && (
                    <div className="animate-fade-in">
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-8">Dashboard</h1>
                        
                        {loading ? (
                            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                {[...Array(4)].map((_, i) => (
                                    <div key={i} className="bg-card rounded-2xl border border-border p-6 animate-pulse">
                                        <div className="h-10 bg-muted rounded w-1/2 mb-4" />
                                        <div className="h-8 bg-muted rounded w-1/3" />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <>
                                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                                    <div className="bg-card rounded-2xl border border-border p-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                                                <ShoppingCart className="w-6 h-6 text-blue-600" />
                                            </div>
                                            <div>
                                                <p className="text-sm text-muted-foreground">Total Orders</p>
                                                <p className="text-2xl font-bold" data-testid="total-orders">{stats?.total_orders || 0}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-card rounded-2xl border border-border p-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                                                <Package className="w-6 h-6 text-yellow-600" />
                                            </div>
                                            <div>
                                                <p className="text-sm text-muted-foreground">Pending Orders</p>
                                                <p className="text-2xl font-bold" data-testid="pending-orders">{stats?.pending_orders || 0}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-card rounded-2xl border border-border p-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                                                <DollarSign className="w-6 h-6 text-green-600" />
                                            </div>
                                            <div>
                                                <p className="text-sm text-muted-foreground">Revenue</p>
                                                <p className="text-2xl font-bold" data-testid="total-revenue">${stats?.total_revenue?.toFixed(2) || '0.00'}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-card rounded-2xl border border-border p-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                                                <Users className="w-6 h-6 text-purple-600" />
                                            </div>
                                            <div>
                                                <p className="text-sm text-muted-foreground">Customers</p>
                                                <p className="text-2xl font-bold" data-testid="total-users">{stats?.total_users || 0}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Recent Orders */}
                                <div className="bg-card rounded-2xl border border-border p-6">
                                    <h2 className="text-lg font-semibold mb-4">Recent Orders</h2>
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="border-b border-border">
                                                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Order ID</th>
                                                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                                                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Payment</th>
                                                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {orders.slice(0, 5).map((order) => (
                                                    <tr key={order.id} className="border-b border-border last:border-0">
                                                        <td className="py-3 px-4 font-medium">#{order.id}</td>
                                                        <td className="py-3 px-4">
                                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                                order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                                                                order.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                                                                'bg-yellow-100 text-yellow-800'
                                                            }`}>
                                                                {order.status}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 px-4">
                                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                                order.payment_status === 'paid' ? 'bg-green-100 text-green-800' :
                                                                'bg-yellow-100 text-yellow-800'
                                                            }`}>
                                                                {order.payment_status === 'awaiting_payment' ? 'Awaiting' : order.payment_status}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 px-4 text-right font-semibold">${order.total.toFixed(2)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Products */}
                {activeTab === 'products' && (
                    <div className="animate-fade-in">
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Products</h1>
                            <ProductModal 
                                open={productModal} 
                                onOpenChange={setProductModal}
                                product={editingProduct}
                                onSuccess={() => {
                                    fetchData();
                                    setEditingProduct(null);
                                }}
                            />
                        </div>

                        <div className="mb-6">
                            <div className="relative max-w-md">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input
                                    placeholder="Search products..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-12 rounded-full"
                                    data-testid="product-search"
                                />
                            </div>
                        </div>

                        <div className="bg-card rounded-2xl border border-border overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-border bg-secondary/30">
                                            <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">Product</th>
                                            <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">Category</th>
                                            <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">Price</th>
                                            <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">Stock</th>
                                            <th className="text-right py-4 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredProducts.map((product) => (
                                            <tr key={product.id} className="border-b border-border last:border-0 hover:bg-secondary/20">
                                                <td className="py-4 px-4">
                                                    <div className="flex items-center gap-3">
                                                        <img src={product.image_url} alt={product.name} className="w-12 h-12 rounded-lg object-cover" />
                                                        <div>
                                                            <p className="font-medium">{product.name}</p>
                                                            {product.featured && <span className="text-xs text-accent">Featured</span>}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4 capitalize">{product.category}</td>
                                                <td className="py-4 px-4 font-semibold">${product.price.toFixed(2)}</td>
                                                <td className="py-4 px-4">
                                                    <span className={product.stock <= 10 ? 'text-orange-600' : product.stock <= 0 ? 'text-red-600' : ''}>
                                                        {product.stock}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => { setEditingProduct(product); setProductModal(true); }}
                                                            className="p-2 hover:bg-secondary rounded-lg transition-colors"
                                                            data-testid={`edit-${product.id}`}
                                                        >
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteProduct(product.id)}
                                                            className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition-colors"
                                                            data-testid={`delete-${product.id}`}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* Orders */}
                {activeTab === 'orders' && (
                    <div className="animate-fade-in">
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-8">Orders</h1>

                        <div className="mb-6">
                            <Select value={orderFilter} onValueChange={setOrderFilter}>
                                <SelectTrigger className="w-[200px] rounded-full" data-testid="order-filter">
                                    <SelectValue placeholder="Filter orders" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Orders</SelectItem>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="processing">Processing</SelectItem>
                                    <SelectItem value="shipped">Shipped</SelectItem>
                                    <SelectItem value="delivered">Delivered</SelectItem>
                                    <SelectItem value="awaiting_payment">Awaiting Payment</SelectItem>
                                    <SelectItem value="paid">Paid</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-4">
                            {filteredOrders.map((order) => (
                                <div key={order.id} className="bg-card rounded-2xl border border-border p-6" data-testid={`admin-order-${order.id}`}>
                                    <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                                        <div>
                                            <h3 className="font-semibold">Order #{order.id}</h3>
                                            <p className="text-sm text-muted-foreground">
                                                {new Date(order.created_at).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <Select
                                                value={order.status}
                                                onValueChange={(value) => handleUpdateOrderStatus(order.id, value, null)}
                                            >
                                                <SelectTrigger className="w-[140px] h-8 text-xs rounded-full" data-testid={`status-${order.id}`}>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="pending">Pending</SelectItem>
                                                    <SelectItem value="processing">Processing</SelectItem>
                                                    <SelectItem value="shipped">Shipped</SelectItem>
                                                    <SelectItem value="delivered">Delivered</SelectItem>
                                                    <SelectItem value="cancelled">Cancelled</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <Select
                                                value={order.payment_status}
                                                onValueChange={(value) => handleUpdateOrderStatus(order.id, null, value)}
                                            >
                                                <SelectTrigger className="w-[160px] h-8 text-xs rounded-full" data-testid={`payment-${order.id}`}>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="awaiting_payment">Awaiting Payment</SelectItem>
                                                    <SelectItem value="paid">Paid</SelectItem>
                                                    <SelectItem value="failed">Failed</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-4">
                                        <div className="flex items-center gap-2">
                                            {order.items.slice(0, 3).map((item, i) => (
                                                <img
                                                    key={i}
                                                    src={item.image_url}
                                                    alt={item.name}
                                                    className="w-10 h-10 rounded-lg object-cover"
                                                />
                                            ))}
                                            <span className="text-sm text-muted-foreground">
                                                {order.items.length} item{order.items.length > 1 ? 's' : ''}
                                            </span>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-muted-foreground">{order.delivery_info.full_name}</p>
                                            <p className="font-bold text-primary">${order.total.toFixed(2)}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

// Product Modal Component
const ProductModal = ({ open, onOpenChange, product, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        category: 'cleaning',
        image_url: '',
        stock: '100',
        featured: false,
    });

    useEffect(() => {
        if (product) {
            setFormData({
                name: product.name,
                description: product.description,
                price: product.price.toString(),
                category: product.category,
                image_url: product.image_url,
                stock: product.stock.toString(),
                featured: product.featured,
            });
        } else {
            setFormData({
                name: '',
                description: '',
                price: '',
                category: 'cleaning',
                image_url: '',
                stock: '100',
                featured: false,
            });
        }
    }, [product, open]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const data = {
                ...formData,
                price: parseFloat(formData.price),
                stock: parseInt(formData.stock),
            };

            if (product) {
                await productsAPI.update(product.id, data);
                toast.success('Product updated');
            } else {
                await productsAPI.create(data);
                toast.success('Product created');
            }
            onOpenChange(false);
            onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to save product');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button className="rounded-full" data-testid="add-product-btn">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Product
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{product ? 'Edit Product' : 'Add New Product'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    <div>
                        <label className="form-label">Product Name</label>
                        <Input
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                            data-testid="product-name-input"
                        />
                    </div>
                    <div>
                        <label className="form-label">Description</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="form-input resize-none"
                            rows={3}
                            required
                            data-testid="product-desc-input"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="form-label">Price ($)</label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.price}
                                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                required
                                data-testid="product-price-input"
                            />
                        </div>
                        <div>
                            <label className="form-label">Stock</label>
                            <Input
                                type="number"
                                min="0"
                                value={formData.stock}
                                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                                required
                                data-testid="product-stock-input"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="form-label">Category</label>
                        <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                            <SelectTrigger data-testid="product-category-select">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="cleaning">Cleaning</SelectItem>
                                <SelectItem value="skincare">Skincare</SelectItem>
                                <SelectItem value="lifecare">Life Care</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <label className="form-label">Image URL</label>
                        <Input
                            type="url"
                            value={formData.image_url}
                            onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                            required
                            data-testid="product-image-input"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="featured"
                            checked={formData.featured}
                            onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                            className="w-4 h-4"
                            data-testid="product-featured-check"
                        />
                        <label htmlFor="featured" className="text-sm">Featured Product</label>
                    </div>
                    <div className="flex gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="flex-1" data-testid="save-product-btn">
                            {loading ? 'Saving...' : 'Save Product'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default AdminPage;
