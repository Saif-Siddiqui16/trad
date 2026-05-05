import React, { useState } from 'react';
import { X, Check, ChevronDown, User } from 'lucide-react';
import * as api from '../../services/api';

// Components synced with CreateClientPage
const FieldLegend = ({ title, rightControl }) => (
    <div className="inline-flex items-center gap-4 text-lg font-bold mb-8 bg-[#1a2035]/50 px-4 py-2 rounded tracking-wider" style={{ color: '#bcc0cf' }}>
        <span>{title}:</span>
        {rightControl && <div>{rightControl}</div>}
    </div>
);

const InputField = ({ label, name, value, onChange, type = "text", placeholder, hint }) => (
    <div className="mb-6 group px-2 text-left">
        <label 
            htmlFor={name} 
            className="block text-[14px] font-normal mb-[3.2px]" 
            style={{ color: '#BCC0CF', fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}
        >
            {label}
        </label>
        <input
            id={name}
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full bg-transparent border-b border-white/20 py-1 text-white focus:outline-none focus:border-[#4caf50] transition-colors text-[16px]"
        />
        {hint && <p className="text-[14px] mt-2 font-normal leading-normal" style={{ color: '#BCC0CF', fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}>{hint}</p>}
    </div>
);

const CheckboxField = ({ label, name, checked, onChange, disabled }) => (
    <label htmlFor={name} className={`flex items-center gap-3 cursor-pointer group mb-3 px-2 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
        <div className="relative flex items-center justify-center">
            <input
                id={name}
                type="checkbox"
                name={name}
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                className="appearance-none w-5 h-5 border border-slate-600 rounded-sm checked:bg-[#4caf50] checked:border-[#4caf50] transition-all cursor-pointer disabled:cursor-not-allowed"
            />
            {checked && <Check className="w-3.5 h-3.5 text-white absolute pointer-events-none" />}
        </div>
        <span 
            className="text-[14px] group-hover:text-white transition-colors" 
            style={{ color: '#BCC0CF', fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}
        >
            {label}
        </span>
    </label>
);

const SelectField = ({ label, name, options, value, onChange, hint }) => (
    <div className="mb-6 group px-2 text-left">
        <label 
            htmlFor={name} 
            className="block text-[14px] mb-[3.2px] font-normal" 
            style={{ color: '#BCC0CF', fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}
        >
            {label}
        </label>
        <div className="relative">
            <select
                id={name}
                name={name}
                value={value}
                onChange={onChange}
                className="w-full bg-white border border-slate-200 py-2.5 px-4 text-black font-extrabold outline-none rounded shadow-sm appearance-none focus:ring-2 focus:ring-[#4caf50]/20 transition-all text-sm uppercase tracking-wider cursor-pointer"
            >
                {options.map(opt => (
                    <option key={opt.value} value={opt.value} className="bg-white text-black font-bold">{opt.label}</option>
                ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-focus-within:text-[#4caf50] transition-colors">
                <ChevronDown className="w-4 h-4" />
            </div>
        </div>
        {hint && <p className="text-[12px] mt-2 font-light leading-snug" style={{ color: '#8b8f9a' }}>{hint}</p>}
    </div>
);

const CopyTradingClientForm = ({ client, onClose, onSave }) => {
    const [formData, setFormData] = useState({
        fullName: client?.full_name || client?.fullName || '',
        mobile: client?.mobile || '',
        username: '',
        password: '',
        city: client?.city || '',
        minTimeToBookProfit: client?.minTimeToBookProfit || '120',
        scalpingStopLoss: client?.scalpingStopLoss || 'Disabled',
        isDemoAccount: client?.isDemo || client?.is_demo || client?.demoAccount === 'Yes' || false,
        transactionPassword: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const result = await api.createClient({
                fullName: formData.fullName,
                username: formData.username,
                password: formData.password,
                mobile: formData.mobile,
                city: formData.city,
                creditLimit: client?.ledger_balance || client?.creditLimit || 0,
                role: 'TRADER'
            });

            const userId = result.id;
            await api.updateUser(userId, { isDemo: formData.isDemoAccount, status: 'Active' });
            await api.updateClientSettings(userId, {
                minProfitTime: formData.minTimeToBookProfit,
                scalpingSlEnabled: formData.scalpingStopLoss,
                ...(client?.settings || {})
            });

            if (formData.transactionPassword) {
                await api.updateUserPasswords(userId, { transactionPassword: formData.transactionPassword });
            }
            onSave(formData);
        } catch (err) {
            setError(err.message || 'Failed to copy client');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-[#1a2035] z-[60] flex flex-col overflow-hidden animate-in fade-in duration-300">
            {/* Top Bar - Matching CreateClientPage */}
            <div className="bg-[#4caf50] h-14 flex items-center justify-between px-4 shadow-md shrink-0">
                <div className="flex items-center gap-2">
                    <button
                        onClick={onClose}
                        className="flex items-center gap-2 text-white hover:bg-black/10 px-3 py-1.5 rounded transition-colors"
                    >
                        <i className="fa-solid fa-arrow-left text-[18px]"></i>
                        <span className="text-[14px] font-bold uppercase tracking-tight">Back</span>
                    </button>
                </div>
                <div className="flex items-center gap-4 text-white">
                    <div className="flex items-center gap-2 font-bold uppercase text-[12px] cursor-pointer hover:bg-black/10 px-3 py-1.5 rounded transition-colors tracking-tight select-none">
                        <User className="w-4 h-4 text-white/80" />
                        DEMO PANNEL
                        <ChevronDown className="w-3.5 h-3.5" />
                    </div>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Internal Sidebar */}
                <div className="w-64 bg-[#1a2035] border-r border-white/10 hidden lg:flex flex-col p-5 space-y-2 shrink-0 overflow-y-auto">
                    {[
                        { icon: 'fa-table-columns', label: 'DashBoard' },
                        { icon: 'fa-chart-line', label: 'Market Watch' },
                        { icon: 'fa-bell', label: 'Notifications' },
                        { icon: 'fa-list-ul', label: 'Action Ledger' },
                        { icon: 'fa-briefcase', label: 'Active Positions' },
                        { icon: 'fa-box-archive', label: 'Closed Positions' },
                        { icon: 'fa-user-tie', label: 'Trading Clients', active: true },
                        { icon: 'fa-arrow-right-arrow-left', label: 'Trades' },
                        { icon: 'fa-users-rectangle', label: 'Group Trades' },
                        { icon: 'fa-clock-rotate-left', label: 'Closed Trades' },
                        { icon: 'fa-wallet', label: 'Trader Funds' },
                        { icon: 'fa-users', label: 'Users' }
                    ].map((item) => (
                        <div
                            key={item.label}
                            className={`text-slate-400 text-sm flex items-center gap-3 py-2 px-3 rounded hover:bg-white/5 cursor-pointer transition-colors ${item.active ? 'bg-[#4caf50] text-white font-bold' : ''}`}
                        >
                            <div className="w-5 h-5 flex items-center justify-center opacity-70">
                                <span className={`fa-solid ${item.icon} text-xs`}></span>
                            </div>
                            <span className="truncate">{item.label}</span>
                        </div>
                    ))}
                    <div className="mt-auto px-4 py-4 mt-2 border-t border-white/10 bg-black/20 rounded-md">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Local Node IP</span>
                            <div className="flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                                <span className="text-[9px] font-black text-green-500 uppercase">Secure</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <i className="fa-solid fa-network-wired text-slate-500 text-[10px]"></i>
                            <span className="text-[13px] font-mono font-black text-[#01B4EA] tracking-tighter">152.58.28.60</span>
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto custom-scrollbar px-3 sm:px-4 md:px-10 py-3 bg-[#1a2035]">
                    <div className="max-w-6xl mx-auto">
                        <div className="flex justify-end mb-2">
                            <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Ribbon Header */}
                        <div className="relative z-20 -mb-8 ml-2 flex flex-col items-start translate-y-[-10px]">
                            <div
                                className="px-5 py-2.5 rounded shadow-xl relative z-10"
                                style={{ background: 'linear-gradient(60deg, #288c6c, #4ea752)' }}
                            >
                                <h2 className="text-white text-[15px] font-normal leading-none tracking-tight">
                                    Create Trading Client:
                                </h2>
                            </div>
                            <div className="absolute left-0 -bottom-2 w-3 h-3 bg-[#1e6149] rounded-bl-full shadow-lg z-0"></div>
                        </div>

                        {/* Card Content */}
                        <div className="bg-[#202940] rounded shadow-2xl p-4 sm:p-5 md:p-6 pt-12 border border-white/5">
                            <form onSubmit={handleSubmit}>
                                <div className="space-y-4">
                                    {/* PERSONAL DETAILS */}
                                    <fieldset className="border-none p-0 m-0">
                                        <div className="flex items-center justify-between mb-4 px-2">
                                            <FieldLegend title="Personal Details" />
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-1">
                                            {/* LEFT COLUMN */}
                                            <div className="space-y-1">
                                                <InputField
                                                    label="Name"
                                                    name="fullName"
                                                    value={formData.fullName}
                                                    onChange={handleChange}
                                                    hint="Insert Real name of the trader. Will be visible in trading App"
                                                />
                                                <InputField
                                                    label="Username"
                                                    name="username"
                                                    value={formData.username}
                                                    onChange={handleChange}
                                                    hint="username for loggin-in with, is not case sensitive. must be unique for every trader. should not contain symbols."
                                                />
                                                <InputField
                                                    label="City"
                                                    name="city"
                                                    value={formData.city}
                                                    onChange={handleChange}
                                                    hint="Optional"
                                                />
                                                <SelectField
                                                    label="Scalping Stop Loss"
                                                    name="scalpingStopLoss"
                                                    value={formData.scalpingStopLoss}
                                                    onChange={handleChange}
                                                    options={[
                                                        { value: 'Disabled', label: 'Disabled' },
                                                        { value: 'Enabled', label: 'Enabled' }
                                                    ]}
                                                    hint="If Disabled, Stop Loss or Booking Loss can be done after Min. time of profit booking."
                                                />
                                            </div>

                                            {/* RIGHT COLUMN */}
                                            <div className="space-y-1">
                                                <InputField
                                                    label="Mobile"
                                                    name="mobile"
                                                    value={formData.mobile}
                                                    onChange={handleChange}
                                                    hint="Optional"
                                                />
                                                <InputField
                                                    label="Password"
                                                    name="password"
                                                    type="password"
                                                    value={formData.password}
                                                    onChange={handleChange}
                                                    hint="password for loggin-in with, is case sensitive. Leave Blank if you want password remain unchanged."
                                                />
                                                <InputField
                                                    label="Min. Time to book profit (No. of Seconds)"
                                                    name="minTimeToBookProfit"
                                                    value={formData.minTimeToBookProfit}
                                                    onChange={handleChange}
                                                    hint="Example: 120, will hold the trade for 2 minutes before closing a trade in profit"
                                                />
                                            </div>

                                            {/* SHARED BOTTOM ROW */}
                                            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-x-12 mt-2 border-t border-white/5 pt-4">
                                                <div className="flex items-center pt-2">
                                                    <CheckboxField
                                                        label="demo account?"
                                                        name="isDemoAccount"
                                                        checked={formData.isDemoAccount}
                                                        onChange={handleChange}
                                                    />
                                                </div>
                                                <InputField
                                                    label="Transaction Password"
                                                    name="transactionPassword"
                                                    type="password"
                                                    value={formData.transactionPassword}
                                                    onChange={handleChange}
                                                />
                                            </div>
                                        </div>
                                    </fieldset>
                                </div>

                                {error && <p className="text-red-500 text-sm mt-4 bg-red-500/10 p-4 rounded border border-red-500/20">{error}</p>}

                                <div className="mt-4 pt-6 border-t border-white/5 flex gap-4">
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className={`px-10 py-2.5 text-white rounded font-bold text-sm uppercase transition-all shadow-md active:scale-95 ${loading ? 'bg-slate-600 cursor-not-allowed opacity-60' : 'bg-[#5cb85c] hover:bg-[#43a047]'}`}
                                    >
                                        {loading ? 'SAVING...' : 'SAVE CLIENT'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="px-10 py-2 bg-[#808080] hover:bg-[#707070] text-white rounded font-bold text-sm uppercase transition-all shadow-lg"
                                    >
                                        CANCEL
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CopyTradingClientForm;
