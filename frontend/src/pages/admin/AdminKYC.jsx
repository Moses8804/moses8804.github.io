import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Eye, Clock } from 'lucide-react';
import { adminAPI } from '../../lib/api';
import { AdminLayout } from './AdminDashboard';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';

const AdminKYC = () => {
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending');
    const [viewModal, setViewModal] = useState(null);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        fetchSubmissions();
    }, [filter]);

    const fetchSubmissions = async () => {
        try {
            setLoading(true);
            const response = await adminAPI.getKYC(filter === 'all' ? null : filter);
            setSubmissions(response.data);
        } catch (error) {
            console.error('Failed to fetch KYC:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleReview = async (kycId, status) => {
        setProcessing(true);
        try {
            await adminAPI.reviewKYC(kycId, status);
            toast.success(`KYC ${status}`);
            fetchSubmissions();
            setViewModal(null);
        } catch (error) {
            toast.error('Failed to process KYC');
        } finally {
            setProcessing(false);
        }
    };

    return (
        <AdminLayout title="KYC Verification">
            <div className="mb-6 flex flex-wrap gap-2">
                {['pending', 'approved', 'rejected', 'all'].map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-colors ${
                            filter === f
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-white/5 text-white/70 hover:bg-white/10'
                        }`}
                    >
                        {f}
                    </button>
                ))}
            </div>

            <div className="glass-card rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-20 bg-white/5 rounded-lg animate-pulse" />
                        ))}
                    </div>
                ) : submissions.length === 0 ? (
                    <div className="p-16 text-center">
                        <Clock className="w-16 h-16 text-white/20 mx-auto mb-4" />
                        <p className="text-white/50">No {filter} KYC submissions</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-dark">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>ID Type</th>
                                    <th>ID Number</th>
                                    <th>Submitted</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {submissions.map((kyc) => (
                                    <tr key={kyc.id}>
                                        <td>
                                            <div>
                                                <p className="text-white font-medium">{kyc.user?.full_name}</p>
                                                <p className="text-white/50 text-sm">{kyc.user?.email}</p>
                                            </div>
                                        </td>
                                        <td className="text-white capitalize">{kyc.id_type?.replace('_', ' ')}</td>
                                        <td className="text-white font-mono">{kyc.id_number}</td>
                                        <td className="text-white/50">{new Date(kyc.submitted_at).toLocaleDateString()}</td>
                                        <td>
                                            <span className={`badge badge-${kyc.status}`}>{kyc.status}</span>
                                        </td>
                                        <td>
                                            <Button
                                                onClick={() => setViewModal(kyc)}
                                                size="sm"
                                                variant="outline"
                                                className="border-white/20 text-white hover:bg-white/10"
                                            >
                                                <Eye className="w-4 h-4 mr-2" /> View
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* View KYC Modal */}
            <Dialog open={!!viewModal} onOpenChange={() => setViewModal(null)}>
                <DialogContent className="bg-card border-border text-white max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>KYC Details - {viewModal?.user?.full_name}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6 mt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-white/50 text-sm">ID Type</p>
                                <p className="text-white capitalize">{viewModal?.id_type?.replace('_', ' ')}</p>
                            </div>
                            <div>
                                <p className="text-white/50 text-sm">ID Number</p>
                                <p className="text-white font-mono">{viewModal?.id_number}</p>
                            </div>
                        </div>

                        <div>
                            <p className="text-white/50 text-sm mb-2">ID Front</p>
                            {viewModal?.id_front_image && (
                                <img src={viewModal.id_front_image} alt="ID Front" className="max-w-full rounded-lg" />
                            )}
                        </div>

                        {viewModal?.id_back_image && (
                            <div>
                                <p className="text-white/50 text-sm mb-2">ID Back</p>
                                <img src={viewModal.id_back_image} alt="ID Back" className="max-w-full rounded-lg" />
                            </div>
                        )}

                        <div>
                            <p className="text-white/50 text-sm mb-2">Selfie with ID</p>
                            {viewModal?.selfie_image && (
                                <img src={viewModal.selfie_image} alt="Selfie" className="max-w-full rounded-lg" />
                            )}
                        </div>

                        {viewModal?.status === 'pending' && (
                            <div className="flex gap-4 pt-4 border-t border-white/10">
                                <Button
                                    onClick={() => handleReview(viewModal.id, 'approved')}
                                    disabled={processing}
                                    className="flex-1 bg-green-600 hover:bg-green-700"
                                >
                                    <CheckCircle className="w-4 h-4 mr-2" /> Approve
                                </Button>
                                <Button
                                    onClick={() => handleReview(viewModal.id, 'rejected')}
                                    disabled={processing}
                                    variant="destructive"
                                    className="flex-1"
                                >
                                    <XCircle className="w-4 h-4 mr-2" /> Reject
                                </Button>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
};

export default AdminKYC;
