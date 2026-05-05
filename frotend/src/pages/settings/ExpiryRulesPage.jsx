import React, { useState, useEffect } from 'react';
import * as api from '../../services/api';

const SelectField = ({ label, name, value, onChange, options }) => (
    <div className="form-group" style={{ marginBottom: '24px' }}>
        <label className="block text-[13px] font-semibold mb-2" style={{ color: '#5b8dd9' }}>
            {label}
        </label>
        <div className="relative">
            <select
                name={name}
                value={value}
                onChange={onChange}
                className="w-full bg-transparent border-b border-white/10 py-2 pr-8 text-white text-[14px] focus:outline-none focus:border-[#5cb85c] appearance-none transition-colors cursor-pointer"
            >
                {options.map(o => (
                    <option key={o.value} value={o.value} style={{ background: '#1a2035' }}>
                        {o.label}
                    </option>
                ))}
            </select>
            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">▼</span>
        </div>
    </div>
);

const InputField = ({ label, name, value, onChange, placeholder = '0', hint }) => (
    <div className="form-group" style={{ marginBottom: '24px' }}>
        <label className="block text-[13px] font-semibold mb-2" style={{ color: '#5b8dd9' }}>
            {label}
        </label>
        <input
            type="text"
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full bg-transparent border-b border-white/10 py-2 text-white text-[14px] focus:outline-none focus:border-[#5cb85c] transition-colors"
        />
        {hint && <p className="text-[11px] mt-1.5 text-slate-500">{hint}</p>}
    </div>
);

const ScripField = ({ label, name, value, onChange }) => (
    <div className="form-group" style={{ marginBottom: '12px' }}>
        <label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: '#64748b' }}>
            {label}
        </label>
        <input
            type="text"
            name={name}
            value={value}
            onChange={onChange}
            className="w-full bg-transparent border-b border-white/10 py-1.5 text-white text-[13px] focus:outline-none focus:border-[#5cb85c] transition-colors"
        />
    </div>
);

const DEFAULT_AWAY_POINTS = {
    MCXBULLDEX: '0', GOLD: '0', SILVER: '0', CRUDEOIL: '0',
    COPPER: '0', NICKEL: '0', ZINC: '0', LEAD: '0',
    NATURALGAS: '0', MENTHAOIL: '0', COTTON: '0', GOLDM: '0',
    SILVERM: '0', 'SILVER MIC': '0',
};

const ExpiryRulesPage = () => {
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const [formData, setFormData] = useState({
        autoSquareOff: 'No',
        expirySquareOffTime: '11:30',
        allowExpiringScrip: 'No',
        daysBeforeExpiry: '0',
        mcxOptionsAwayPoints: { ...DEFAULT_AWAY_POINTS },
    });

    useEffect(() => {
        const fetchRules = async () => {
            try {
                const data = await api.getExpiryRules();
                if (data && Object.keys(data).length) {
                    setFormData({
                        autoSquareOff: data.autoSquareOff || 'No',
                        expirySquareOffTime: data.expirySquareOffTime || '11:30',
                        allowExpiringScrip: data.allowExpiringScrip || 'No',
                        daysBeforeExpiry: String(data.daysBeforeExpiry || '0'),
                        mcxOptionsAwayPoints: { ...DEFAULT_AWAY_POINTS, ...(data.mcxOptionsAwayPoints || {}) },
                    });
                }
            } catch (err) {
                console.error('Failed to load expiry rules:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchRules();
    }, []);

    const handleChange = (e) => {
        let { name, value } = e.target;
        
        // Auto-format time: if it's 4 digits (e.g. 1212), convert to 12:12
        if (name === 'expirySquareOffTime') {
            const digits = value.replace(/\D/g, '');
            if (digits.length === 4 && !value.includes(':')) {
                value = `${digits.slice(0, 2)}:${digits.slice(2)}`;
            }
        }
        
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAwayPointChange = (scrip, value) => {
        setFormData(prev => ({
            ...prev,
            mcxOptionsAwayPoints: { ...prev.mcxOptionsAwayPoints, [scrip]: value },
        }));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await api.updateExpiryRules(formData);
            setToast({ show: true, message: 'Expiry rules saved successfully!', type: 'success' });
        } catch (err) {
            setToast({ show: true, message: err?.response?.data?.message || err?.message || 'Failed to save expiry rules.', type: 'error' });
        } finally {
            setSaving(false);
            setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
        }
    };

    return (
        <div className="main-content custom-scrollbar" style={{ overflowY: 'auto', height: '100%', paddingBottom: '80px' }}>

            {toast.show && (
                <div className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-lg shadow-xl text-sm font-bold transition-all ${
                    toast.type === 'success'
                        ? 'bg-green-500/20 border border-green-500/30 text-green-400'
                        : 'bg-red-500/20 border border-red-500/30 text-red-400'
                }`}>
                    {toast.message}
                </div>
            )}

            <div className="max-w-5xl mx-auto">

                {loading && (
                    <div className="loading-overlay">
                        <div className="spinner"></div>
                    </div>
                )}

                {!loading && (
                <>
                <div className="page-header-responsive" style={{ marginBottom: '24px' }}>
                    <div>
                        <h1 className="text-2xl font-black text-white tracking-tight">Expiry Rules</h1>
                        <p className="text-slate-500 text-sm mt-1">Configure global expiry and square-off settings for all trading clients.</p>
                    </div>
                </div>

                <div className="card-panel">
                    <div className="card-panel-body">

                        <div style={{ marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <h2 className="text-[18px] font-bold text-white">Expiry Rules:</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16">
                            <SelectField
                                label="Auto Square-off on Expiry Day"
                                name="autoSquareOff"
                                value={formData.autoSquareOff}
                                onChange={handleChange}
                                options={[{ value: 'No', label: 'NO' }, { value: 'Yes', label: 'YES' }]}
                            />
                            <InputField
                                label="Square-off Time"
                                name="expirySquareOffTime"
                                value={formData.expirySquareOffTime}
                                onChange={handleChange}
                                placeholder="11:30"
                                hint="Time in HH:MM format (e.g. 11:30)"
                            />
                            <SelectField
                                label="Allow buying of expiring scrip"
                                name="allowExpiringScrip"
                                value={formData.allowExpiringScrip}
                                onChange={handleChange}
                                options={[{ value: 'No', label: 'NO' }, { value: 'Yes', label: 'YES' }]}
                            />
                            <InputField
                                label="Days before expiry to stop buying"
                                name="daysBeforeExpiry"
                                value={formData.daysBeforeExpiry}
                                onChange={handleChange}
                                placeholder="0"
                            />
                        </div>

                        <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                            <h4 className="text-[13px] text-slate-400 uppercase font-bold tracking-widest mb-6">
                                MCX Options Away Points:
                            </h4>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-8 gap-y-2">
                                {Object.entries(formData.mcxOptionsAwayPoints).map(([scrip, val]) => (
                                    <ScripField
                                        key={scrip}
                                        label={`${scrip}:`}
                                        name={scrip}
                                        value={val}
                                        onChange={(e) => handleAwayPointChange(scrip, e.target.value)}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="action-row" style={{ justifyContent: 'flex-end', marginTop: '40px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="btn-primary btn-success-gradient"
                            >
                                {saving ? 'Saving…' : 'Save Expiry Rules'}
                            </button>
                        </div>

                    </div>
                </div>
                </>
                )}

            </div>
        </div>
    );
};

export default ExpiryRulesPage;
