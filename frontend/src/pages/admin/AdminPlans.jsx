import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Star } from 'lucide-react';
import { plansAPI } from '../../lib/api';
import { AdminLayout } from './AdminDashboard';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { toast } from 'sonner';

const AdminPlans = () => {
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        min_amount: '',
        max_amount: '',
        roi_percentage: '',
        duration_days: '',
        return_frequency: 'monthly',
        capital_back: true,
        currency: 'ZAR',
        featured: false,
        active: true,
    });

    useEffect(() => {
        fetchPlans();
    }, []);

    const fetchPlans = async () => {
        try {
            const response = await plansAPI.getAll(false);
            setPlans(response.data);
        } catch (error) {
            console.error('Failed to fetch plans:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = {
                ...formData,
                min_amount: parseFloat(formData.min_amount),
                max_amount: parseFloat(formData.max_amount),
                roi_percentage: parseFloat(formData.roi_percentage),
                duration_days: parseInt(formData.duration_days),
            };

            if (editingPlan) {
                await plansAPI.update(editingPlan.id, data);
                toast.success('Plan updated');
            } else {
                await plansAPI.create(data);
                toast.success('Plan created');
            }
            setModalOpen(false);
            resetForm();
            fetchPlans();
        } catch (error) {
            toast.error('Failed to save plan');
        }
    };

    const handleEdit = (plan) => {
        setEditingPlan(plan);
        setFormData({
            name: plan.name,
            min_amount: plan.min_amount.toString(),
            max_amount: plan.max_amount.toString(),
            roi_percentage: plan.roi_percentage.toString(),
            duration_days: plan.duration_days.toString(),
            return_frequency: plan.return_frequency,
            capital_back: plan.capital_back,
            currency: plan.currency,
            featured: plan.featured,
            active: plan.active,
        });
        setModalOpen(true);
    };

    const handleDelete = async (planId) => {
        if (!window.confirm('Delete this plan?')) return;
        try {
            await plansAPI.delete(planId);
            toast.success('Plan deleted');
            fetchPlans();
        } catch (error) {
            toast.error('Failed to delete plan');
        }
    };

    const resetForm = () => {
        setEditingPlan(null);
        setFormData({
            name: '',
            min_amount: '',
            max_amount: '',
            roi_percentage: '',
            duration_days: '',
            return_frequency: 'monthly',
            capital_back: true,
            currency: 'ZAR',
            featured: false,
            active: true,
        });
    };

    return (
        <AdminLayout title="Investment Plans">
            <div className="mb-6 flex justify-between items-center">
                <p className="text-white/50">{plans.length} plans total</p>
                <Dialog open={modalOpen} onOpenChange={(open) => { setModalOpen(open); if (!open) resetForm(); }}>
                    <DialogTrigger asChild>
                        <Button className="btn-gold">
                            <Plus className="w-4 h-4 mr-2" /> Add Plan
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-card border-border text-white max-w-lg max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{editingPlan ? 'Edit Plan' : 'Create New Plan'}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                            <div>
                                <label className="form-label">Plan Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="form-input"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="form-label">Min Amount</label>
                                    <input
                                        type="number"
                                        value={formData.min_amount}
                                        onChange={(e) => setFormData({ ...formData, min_amount: e.target.value })}
                                        className="form-input"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="form-label">Max Amount</label>
                                    <input
                                        type="number"
                                        value={formData.max_amount}
                                        onChange={(e) => setFormData({ ...formData, max_amount: e.target.value })}
                                        className="form-input"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="form-label">ROI Percentage (%)</label>
                                    <input
                                        type="number"
                                        value={formData.roi_percentage}
                                        onChange={(e) => setFormData({ ...formData, roi_percentage: e.target.value })}
                                        className="form-input"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="form-label">Duration (Days)</label>
                                    <input
                                        type="number"
                                        value={formData.duration_days}
                                        onChange={(e) => setFormData({ ...formData, duration_days: e.target.value })}
                                        className="form-input"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="form-label">Return Frequency</label>
                                    <select
                                        value={formData.return_frequency}
                                        onChange={(e) => setFormData({ ...formData, return_frequency: e.target.value })}
                                        className="form-input form-select"
                                    >
                                        <option value="daily">Daily</option>
                                        <option value="weekly">Weekly</option>
                                        <option value="monthly">Monthly</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="form-label">Currency</label>
                                    <select
                                        value={formData.currency}
                                        onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                        className="form-input form-select"
                                    >
                                        <option value="ZAR">ZAR (R)</option>
                                        <option value="USDT">USDT</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-6">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={formData.capital_back}
                                        onChange={(e) => setFormData({ ...formData, capital_back: e.target.checked })}
                                        className="w-4 h-4"
                                    />
                                    <span className="text-white/70">Capital Back</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={formData.featured}
                                        onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                                        className="w-4 h-4"
                                    />
                                    <span className="text-white/70">Featured</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={formData.active}
                                        onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                                        className="w-4 h-4"
                                    />
                                    <span className="text-white/70">Active</span>
                                </label>
                            </div>
                            <div className="flex gap-3 pt-4">
                                <Button type="button" variant="outline" onClick={() => setModalOpen(false)} className="flex-1 border-white/20">
                                    Cancel
                                </Button>
                                <Button type="submit" className="btn-gold flex-1">
                                    {editingPlan ? 'Update' : 'Create'} Plan
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="glass-card rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-20 bg-white/5 rounded-lg animate-pulse" />
                        ))}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-dark">
                            <thead>
                                <tr>
                                    <th>Plan Name</th>
                                    <th>Amount Range</th>
                                    <th>ROI</th>
                                    <th>Duration</th>
                                    <th>Currency</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {plans.map((plan) => (
                                    <tr key={plan.id}>
                                        <td>
                                            <div className="flex items-center gap-2">
                                                <span className="text-white font-medium">{plan.name}</span>
                                                {plan.featured && <Star className="w-4 h-4 text-primary" />}
                                            </div>
                                        </td>
                                        <td className="text-white">
                                            {plan.currency === 'ZAR' ? 'R' : ''}{plan.min_amount.toLocaleString()} - {plan.currency === 'ZAR' ? 'R' : ''}{plan.max_amount.toLocaleString()}{plan.currency === 'USDT' ? ' USDT' : ''}
                                        </td>
                                        <td className="text-primary font-bold">{plan.roi_percentage}%</td>
                                        <td className="text-white">{plan.duration_days} days</td>
                                        <td className="text-white">{plan.currency}</td>
                                        <td>
                                            <span className={`badge ${plan.active ? 'badge-approved' : 'badge-rejected'}`}>
                                                {plan.active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleEdit(plan)}
                                                    className="p-2 hover:bg-white/10 rounded-lg text-white/50 hover:text-white"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(plan.id)}
                                                    className="p-2 hover:bg-red-500/10 rounded-lg text-white/50 hover:text-red-400"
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
                )}
            </div>
        </AdminLayout>
    );
};

export default AdminPlans;
