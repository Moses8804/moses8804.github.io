import { useState, useEffect } from 'react';
import { Shield, Upload, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { kycAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from './DashboardPage';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const KYCPage = () => {
    const { user, refreshUser } = useAuth();
    const [kycStatus, setKycStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        id_type: 'national_id',
        id_number: '',
        id_front_image: '',
        id_back_image: '',
        selfie_image: '',
    });

    useEffect(() => {
        fetchKYCStatus();
    }, []);

    const fetchKYCStatus = async () => {
        try {
            const response = await kycAPI.getStatus();
            setKycStatus(response.data);
        } catch (error) {
            console.error('Failed to fetch KYC status:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (field, e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData({ ...formData, [field]: reader.result });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.id_number || !formData.id_front_image || !formData.selfie_image) {
            toast.error('Please fill all required fields');
            return;
        }

        setSubmitting(true);
        try {
            await kycAPI.submit(formData);
            toast.success('KYC submitted successfully!');
            await refreshUser();
            await fetchKYCStatus();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'KYC submission failed');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusIcon = () => {
        switch (user?.kyc_status) {
            case 'approved': return <CheckCircle className="w-8 h-8 text-green-400" />;
            case 'rejected': return <XCircle className="w-8 h-8 text-red-400" />;
            case 'submitted': return <Clock className="w-8 h-8 text-blue-400" />;
            default: return <AlertCircle className="w-8 h-8 text-yellow-400" />;
        }
    };

    const getStatusMessage = () => {
        switch (user?.kyc_status) {
            case 'approved': return { title: 'KYC Verified', desc: 'Your identity has been verified. You can now invest and withdraw.' };
            case 'rejected': return { title: 'KYC Rejected', desc: 'Your verification was rejected. Please resubmit with valid documents.' };
            case 'submitted': return { title: 'Under Review', desc: 'Your documents are being reviewed. This usually takes 24-48 hours.' };
            default: return { title: 'Verification Required', desc: 'Complete KYC to unlock all features including investments and withdrawals.' };
        }
    };

    const status = getStatusMessage();

    return (
        <DashboardLayout title="KYC Verification">
            {/* Status Banner */}
            <div className={`glass-card rounded-xl p-6 mb-8 ${
                user?.kyc_status === 'approved' ? 'border-green-500/30 bg-green-500/10' :
                user?.kyc_status === 'rejected' ? 'border-red-500/30 bg-red-500/10' :
                user?.kyc_status === 'submitted' ? 'border-blue-500/30 bg-blue-500/10' :
                'border-yellow-500/30 bg-yellow-500/10'
            }`}>
                <div className="flex items-center gap-4">
                    {getStatusIcon()}
                    <div>
                        <h2 className="text-xl font-semibold text-white">{status.title}</h2>
                        <p className="text-white/60">{status.desc}</p>
                    </div>
                </div>
            </div>

            {(user?.kyc_status === 'pending' || user?.kyc_status === 'rejected') && (
                <div className="grid lg:grid-cols-2 gap-8">
                    {/* KYC Form */}
                    <div className="glass-card rounded-xl p-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                                <Shield className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-white">Identity Verification</h2>
                                <p className="text-white/50 text-sm">Submit your documents below</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="form-label">ID Type</label>
                                <select
                                    value={formData.id_type}
                                    onChange={(e) => setFormData({ ...formData, id_type: e.target.value })}
                                    className="form-input form-select"
                                    data-testid="id-type"
                                >
                                    <option value="national_id">National ID</option>
                                    <option value="passport">Passport</option>
                                    <option value="drivers_license">Driver's License</option>
                                </select>
                            </div>

                            <div>
                                <label className="form-label">ID Number *</label>
                                <input
                                    type="text"
                                    value={formData.id_number}
                                    onChange={(e) => setFormData({ ...formData, id_number: e.target.value })}
                                    placeholder="Enter your ID number"
                                    className="form-input"
                                    required
                                    data-testid="id-number"
                                />
                            </div>

                            <div>
                                <label className="form-label">ID Front Image *</label>
                                <div className="relative">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleFileChange('id_front_image', e)}
                                        className="hidden"
                                        id="id-front"
                                        data-testid="id-front"
                                    />
                                    <label
                                        htmlFor="id-front"
                                        className="flex items-center justify-center gap-3 p-6 border-2 border-dashed border-white/20 rounded-xl cursor-pointer hover:border-primary/50 transition-colors"
                                    >
                                        {formData.id_front_image ? (
                                            <img src={formData.id_front_image} alt="ID Front" className="max-h-32 rounded-lg" />
                                        ) : (
                                            <>
                                                <Upload className="w-6 h-6 text-white/50" />
                                                <span className="text-white/50">Click to upload front of ID</span>
                                            </>
                                        )}
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="form-label">ID Back Image (Optional)</label>
                                <div className="relative">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleFileChange('id_back_image', e)}
                                        className="hidden"
                                        id="id-back"
                                    />
                                    <label
                                        htmlFor="id-back"
                                        className="flex items-center justify-center gap-3 p-6 border-2 border-dashed border-white/20 rounded-xl cursor-pointer hover:border-primary/50 transition-colors"
                                    >
                                        {formData.id_back_image ? (
                                            <img src={formData.id_back_image} alt="ID Back" className="max-h-32 rounded-lg" />
                                        ) : (
                                            <>
                                                <Upload className="w-6 h-6 text-white/50" />
                                                <span className="text-white/50">Click to upload back of ID</span>
                                            </>
                                        )}
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="form-label">Selfie with ID *</label>
                                <div className="relative">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleFileChange('selfie_image', e)}
                                        className="hidden"
                                        id="selfie"
                                        data-testid="selfie"
                                    />
                                    <label
                                        htmlFor="selfie"
                                        className="flex items-center justify-center gap-3 p-6 border-2 border-dashed border-white/20 rounded-xl cursor-pointer hover:border-primary/50 transition-colors"
                                    >
                                        {formData.selfie_image ? (
                                            <img src={formData.selfie_image} alt="Selfie" className="max-h-32 rounded-lg" />
                                        ) : (
                                            <>
                                                <Upload className="w-6 h-6 text-white/50" />
                                                <span className="text-white/50">Take a selfie holding your ID</span>
                                            </>
                                        )}
                                    </label>
                                </div>
                            </div>

                            <Button type="submit" disabled={submitting} className="btn-gold w-full" data-testid="submit-kyc">
                                {submitting ? 'Submitting...' : 'Submit for Verification'}
                            </Button>
                        </form>
                    </div>

                    {/* Requirements */}
                    <div className="glass-card rounded-xl p-6 h-fit">
                        <h2 className="text-lg font-semibold text-white mb-6">Requirements</h2>
                        <ul className="space-y-4">
                            <li className="flex gap-3">
                                <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Valid Government ID</p>
                                    <p className="text-white/50 text-sm">National ID, Passport, or Driver's License</p>
                                </div>
                            </li>
                            <li className="flex gap-3">
                                <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Clear Photos</p>
                                    <p className="text-white/50 text-sm">All text and photos must be clearly visible</p>
                                </div>
                            </li>
                            <li className="flex gap-3">
                                <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Selfie with ID</p>
                                    <p className="text-white/50 text-sm">Hold your ID next to your face in good lighting</p>
                                </div>
                            </li>
                            <li className="flex gap-3">
                                <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">No Expired Documents</p>
                                    <p className="text-white/50 text-sm">Your ID must be currently valid</p>
                                </div>
                            </li>
                        </ul>
                        <div className="mt-6 p-4 bg-primary/10 border border-primary/30 rounded-xl">
                            <p className="text-white/70 text-sm">
                                <strong className="text-primary">Processing Time:</strong> Usually 24-48 hours
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
};

export default KYCPage;
