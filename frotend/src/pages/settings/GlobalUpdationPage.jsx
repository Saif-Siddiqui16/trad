import React, { useState, useEffect } from 'react';
import {
    Users, LayoutGrid, Settings2, ShieldCheck, AlertTriangle, ArrowRight,
    CheckCircle2, Search, Activity, RotateCcw, ShieldAlert, Cpu, Lock, UserCheck,
    Database, MapPin, X, Info, Layers, Loader2
} from 'lucide-react';
import { globalBatchUpdate, getClients, getSegmentValues, resetSegmentValues } from '../../services/api';

const GlobalUpdationPage = () => {
    const [step, setStep] = useState(1);
    const [isSimulating, setIsSimulating] = useState(false);
    const [isExecuting, setIsExecuting] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [execResult, setExecResult] = useState(null);

    // Sidebar state
    const [activeSegment, setActiveSegment] = useState('MCX');
    const [segmentValues, setSegmentValues] = useState([]);
    const [isSegmentLoading, setIsSegmentLoading] = useState(false);
    const [isResetting, setIsResetting]     = useState(false);
    const [resetParameter, setResetParametereter] = useState('Brokerage');
    
    // User/Broker Data
    const [usersList, setUsersList] = useState([]);
    const [brokersList, setBrokersList] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');

    const [selection, setSelection] = useState({
        target: 'All Users',
        selectedUsers: [], // IDs for single/multiple
        selectedBrokerId: '', // For broker-wise
        segment: 'MCX',
        parameter: 'Brokerage',
        marginType: 'Exposure', // 'Exposure' or 'Lot'
        newValue: '',
        intradayExposure: '',
        holdingExposure: '',
        lotConfigs: {} // Will be populated dynamically
    });

    // Scripts for Lot-wise matching
    const mcxScripts = [
        'BULLDEX', 'GOLD', 'SILVER', 'CRUDEOIL', 'CRUDEOIL MINI', 'COPPER', 'NICKEL', 'ZINC',
        'ZINCMINI', 'LEADMINI', 'ALUMINIUM', 'ALUMINI', 'NATURALGAS', 'NATURALGAS MINI',
        'MENTHAOIL', 'COTTON', 'GOLDM', 'SILVER MIC'
    ];

    React.useEffect(() => {
        const loadInitialData = async () => {
            try {
                const [tradersRes, brokersRes] = await Promise.allSettled([
                    getClients({ role: 'TRADER' }),
                    getClients({ role: 'BROKER' }),
                ]);
                if (tradersRes.status === 'fulfilled') setUsersList(tradersRes.value || []);
                if (brokersRes.status === 'fulfilled') setBrokersList(brokersRes.value || []);
                
                // Initialize lot configs
                const initialLotConfigs = {};
                mcxScripts.forEach(s => {
                    initialLotConfigs[s] = { INTRADAY: '', HOLDING: '', LOT: '' };
                });
                setSelection(prev => ({ ...prev, lotConfigs: initialLotConfigs }));
            } catch (err) {
                console.error('Failed to load batch data:', err);
            }
        };
        loadInitialData();
    }, []);

    // Load segment values when activeSegment changes
    useEffect(() => {
        setIsSegmentLoading(true);
        getSegmentValues(activeSegment)
            .then(data => setSegmentValues(data || []))
            .catch(() => {})
            .finally(() => setIsSegmentLoading(false));
    }, [activeSegment]);

    const handleResetParameter = async () => {
        if (!window.confirm(`Reset "${resetParameter}" to default for ALL traders in ${activeSegment}?`)) return;
        setIsResetting(true);
        try {
            const res = await resetSegmentValues({ segment: activeSegment, parameter: resetParameter, target: 'All Users' });
            alert(res.message);
            // Refresh values
            const data = await getSegmentValues(activeSegment);
            setSegmentValues(data || []);
            const log = await getAuditLog();
            setAuditLog(log || []);
        } catch (e) {
            alert('Reset failed');
        } finally { setIsResetting(false); }
    };

    const handleExecuteUpdate = async () => {
        setIsExecuting(true);
        try {
            const data = {
                target: selection.target,
                targetIds: selection.target === 'Single user' || selection.target === 'Multiple users' ? selection.selectedUsers : [],
                brokerId: selection.target === 'Broker-wise users' ? selection.selectedBrokerId : null,
                segment: selection.segment,
                parameter: selection.parameter,
                marginType: selection.marginType,
                value: (selection.parameter === 'Margin' || selection.parameter === 'Leverage') && selection.marginType === 'Exposure' 
                    ? { intraday: selection.intradayExposure, holding: selection.holdingExposure }
                    : (selection.parameter === 'Margin' || selection.parameter === 'Leverage') && selection.marginType === 'Lot'
                    ? selection.lotConfigs
                    : selection.newValue,
            };
            const result = await globalBatchUpdate(data);
            setExecResult({ success: true, message: result?.message || 'Update applied successfully' });
            setShowConfirmModal(false);
            // Refresh sidebar
            getSegmentValues(selection.segment).then(d => setSegmentValues(d || [])).catch(() => {});
            setTimeout(() => {
                setStep(1);
                setExecResult(null);
            }, 3000);
        } catch (err) {
            setExecResult({ success: false, message: err.message || 'Execution failed' });
        } finally {
            setIsExecuting(false);
        }
    };

    const steps = [
        { id: 1, title: 'Select Target', icon: Users, desc: 'Choose users' },
        { id: 2, title: 'Choose Segment', icon: LayoutGrid, desc: 'Select market' },
        { id: 3, title: 'Set Value', icon: Settings2, desc: 'Enter value' },
        { id: 4, title: 'Review & Execute', icon: Activity, desc: 'Confirm changes' }
    ];

    const targets = ['All Users', 'Single user', 'Multiple users', 'Broker-wise users'];
    const segments = ['MCX', 'Equity', 'Options', 'Comex', 'Forex', 'Crypto'];
    const parameters = ['Brokerage', 'Leverage', 'Margin', 'Exposure Multiplier'];

    // Simulation Data Logic
    const handleSimulation = () => {
        if (selection.target === 'Single user' && selection.selectedUsers.length === 0) return alert('Select a user');
        if (selection.target === 'Multiple users' && selection.selectedUsers.length === 0) return alert('Select users');
        if (selection.target === 'Broker-wise users' && !selection.selectedBrokerId) return alert('Select a broker');

        setIsSimulating(true);
        setTimeout(() => {
            setIsSimulating(false);
            setStep(4);
        }, 1500);
    };

    return (
        <div className="space-y-6 animate-fade-in custom-scrollbar bg-[#1a2035] min-h-screen px-3 sm:px-4 md:px-6 py-4">
            {/* Header */}
            <div className="bg-[#202940] rounded-xl border border-slate-700/50 shadow-lg overflow-hidden">
                <div className="relative p-6 md:p-8">
                    <div className="flex items-start gap-4 md:gap-6">
                        <div className="p-3 bg-[#4CAF50]/10 rounded-lg border border-[#4CAF50]/20 flex-shrink-0">
                            <ShieldCheck className="w-6 h-6 text-[#4CAF50]" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Global Parameters Update</h2>
                            <p className="text-slate-400 text-sm leading-relaxed max-w-3xl">
                                Apply configuration changes across multiple users and market segments. All updates are applied universally. Review your changes in the preview before executing.
                            </p>
                        </div>
                    </div>
                </div>
            </div>


            {/* Progress Stepper */}
            <div className="relative flex items-center justify-between gap-2 md:gap-8 px-2 md:px-6">
                {/* connecting line */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-slate-700/30 z-0 rounded-full" />
                <div
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-gradient-to-r from-[#4CAF50] to-[#01B4EA] z-0 transition-all duration-500 rounded-full"
                    style={{ width: `calc(${((step - 1) / 3) * 100}% + 2%)` }}
                />

                {steps.map((s, i) => {
                    const isDone    = step > s.id;
                    const isActive  = step === s.id;
                    const hints = [
                        'Which users will be updated?',
                        'Which market segment?',
                        'What value to set?',
                        'Preview & Execute',
                        'Choose users',
                        'Select market',
                        'Enter value',
                        'Confirm changes'
                    ];
                    return (
                        <div
                            key={s.id}
                            onClick={() => isDone && setStep(s.id)}
                            className={`relative z-10 flex flex-col items-center gap-2 transition-all duration-500 ${isDone ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                            {/* Circle */}
                            <div className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all duration-300 border-2 flex-shrink-0
                                ${isActive  ? 'bg-[#01B4EA] border-[#01B4EA] shadow-lg scale-105'
                                : isDone    ? 'bg-[#4CAF50] border-[#4CAF50]'
                                :             'bg-slate-700 border-slate-600'}`}>
                                {isDone
                                    ? <CheckCircle2 className="w-6 h-6 text-white" />
                                    : <s.icon className={`w-6 h-6 ${isActive ? 'text-white' : 'text-white/30'}`} />
                                }
                            </div>

                            {/* Step number badge */}
                            <div className={`absolute -top-2 -right-2 w-5 h-5 rounded-full text-[9px] font-black flex items-center justify-center border
                                ${isActive ? 'bg-[#01B4EA] border-[#01B4EA] text-white' : isDone ? 'bg-[#4CAF50] border-[#4CAF50] text-white' : 'bg-[#202940] border-white/10 text-slate-600'}`}>
                                {s.id}
                            </div>

                            {/* Label */}
                            <div className="text-center">
                                <p className={`text-xs md:text-sm font-semibold transition-colors
                                    ${isActive ? 'text-[#01B4EA]' : isDone ? 'text-[#4CAF50]' : 'text-slate-500'}`}>
                                    {s.title}
                                </p>
                                <p className={`text-[10px] md:text-xs mt-1 font-normal hidden md:block
                                    ${isActive ? 'text-slate-300' : isDone ? 'text-slate-400' : 'text-slate-600'}`}>
                                    {s.desc}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Execution Core */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 card-panel relative" style={{ overflow: 'hidden', borderRadius: '16px' }}>
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#01B4EA] to-transparent opacity-30"></div>

                    <div className="p-4 sm:p-6 md:p-12">
                        {step === 1 && (
                            <div className="space-y-10 animate-fade-in">
                                <div className="space-y-2 mb-8">
                                    <h3 className="text-xl md:text-2xl font-bold text-white flex items-center gap-3">
                                        <Users className="w-5 h-5 text-[#4CAF50]" /> Select Target Users
                                    </h3>
                                    <p className="text-slate-400 text-sm">Choose which users will receive this update</p>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {targets.map(t => (
                                        <button
                                            key={t}
                                            onClick={() => { setSelection({ ...selection, target: t, selectedUsers: [], selectedBrokerId: '' }); }}
                                            className={`p-6 rounded-2xl text-left border transition-all flex flex-col gap-3 group relative overflow-hidden ${selection.target === t ? 'bg-[#01B4EA]/10 border-[#01B4EA] shadow-xl' : 'bg-[#151c2c] border-white/5 hover:border-white/20 hover:bg-[#1a2333]'}`}
                                        >
                                            <div className="flex justify-between items-center w-full relative z-10">
                                                <span className="text-white font-black text-lg tracking-tight">{t}</span>
                                                <div className={`w-3 h-3 rounded-full ${selection.target === t ? 'bg-[#01B4EA] animate-pulse' : 'bg-white/5'}`}></div>
                                            </div>
                                            <p className="text-slate-500 text-[10px] font-bold italic opacity-70 relative z-10">Batch injection focused on {t.toLowerCase()} cluster.</p>
                                        </button>
                                    ))}
                                </div>

                                {selection.target === 'Single user' && (
                                    <div className="p-6 bg-[#151c2c] rounded-2xl border border-white/5 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Client</label>
                                            <span className="text-[10px] text-slate-600">{usersList.length} clients available</span>
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Search by username or name..."
                                            value={searchQuery}
                                            onChange={e => setSearchQuery(e.target.value)}
                                            className="w-full bg-[#202940] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#01B4EA]/50 placeholder:text-slate-600"
                                        />
                                        <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                                            {usersList.length === 0 ? (
                                                <p className="text-center text-slate-600 text-xs py-6">No clients found</p>
                                            ) : usersList.filter(u =>
                                                !searchQuery ||
                                                u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                u.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
                                            ).map(u => (
                                                <div
                                                    key={u.id}
                                                    onClick={() => setSelection({ ...selection, selectedUsers: [u.id] })}
                                                    className={`flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all
                                                        ${selection.selectedUsers[0] === u.id
                                                            ? 'bg-[#01B4EA]/10 border-[#01B4EA]/50 text-white'
                                                            : 'bg-[#202940] border-white/5 text-slate-300 hover:border-white/20'}`}
                                                >
                                                    <div>
                                                        <p className="text-sm font-black">{u.username}</p>
                                                        <p className="text-[10px] text-slate-500">{u.full_name}</p>
                                                    </div>
                                                    {selection.selectedUsers[0] === u.id && (
                                                        <CheckCircle2 className="w-4 h-4 text-[#01B4EA]" />
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {selection.target === 'Multiple users' && (
                                    <div className="p-6 bg-[#151c2c] rounded-2xl border border-white/5 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Clients</label>
                                            <div className="flex items-center gap-3">
                                                <span className="text-[10px] text-[#01B4EA] font-black">{selection.selectedUsers.length} selected</span>
                                                <button
                                                    onClick={() => setSelection(prev => ({
                                                        ...prev,
                                                        selectedUsers: prev.selectedUsers.length === usersList.length ? [] : usersList.map(u => u.id)
                                                    }))}
                                                    className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors border border-white/10 px-2 py-1 rounded-lg"
                                                >
                                                    {selection.selectedUsers.length === usersList.length ? 'Deselect All' : 'Select All'}
                                                </button>
                                            </div>
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Search by username or name..."
                                            value={searchQuery}
                                            onChange={e => setSearchQuery(e.target.value)}
                                            className="w-full bg-[#202940] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#01B4EA]/50 placeholder:text-slate-600"
                                        />
                                        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                                            {usersList.length === 0 ? (
                                                <p className="text-center text-slate-600 text-xs py-6">No clients found</p>
                                            ) : usersList.filter(u =>
                                                !searchQuery ||
                                                u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                u.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
                                            ).map(u => (
                                                <label key={u.id} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer border transition-all
                                                    ${selection.selectedUsers.includes(u.id)
                                                        ? 'bg-[#01B4EA]/10 border-[#01B4EA]/40'
                                                        : 'bg-[#202940] border-white/5 hover:border-white/20'}`}>
                                                    <input
                                                        type="checkbox"
                                                        checked={selection.selectedUsers.includes(u.id)}
                                                        onChange={(e) => {
                                                            const newId = u.id;
                                                            setSelection(prev => ({
                                                                ...prev,
                                                                selectedUsers: e.target.checked
                                                                    ? [...prev.selectedUsers, newId]
                                                                    : prev.selectedUsers.filter(id => id !== newId)
                                                            }));
                                                        }}
                                                        className="w-4 h-4 accent-[#01B4EA]"
                                                    />
                                                    <div>
                                                        <p className="text-sm font-black text-white">{u.username}</p>
                                                        <p className="text-[10px] text-slate-500">{u.full_name}</p>
                                                    </div>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {selection.target === 'Broker-wise users' && (
                                    <div className="p-6 bg-[#151c2c] rounded-2xl border border-white/5 space-y-4 animate-in fade-in slide-in-from-top-4">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Broker</label>
                                        <select 
                                            className="w-full bg-[#202940] border border-white/10 rounded-xl p-3 text-white font-bold outline-none"
                                            value={selection.selectedBrokerId}
                                            onChange={(e) => setSelection({ ...selection, selectedBrokerId: e.target.value })}
                                        >
                                            <option value="">Choose a broker...</option>
                                            {brokersList.map(b => <option key={b.id} value={b.id}>{b.username} - {b.full_name}</option>)}
                                        </select>
                                    </div>
                                )}

                                <div className="flex justify-end pt-4">
                                    <button 
                                        onClick={() => setStep(2)}
                                        className="bg-[#01B4EA] text-white px-10 py-4 rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-[#01B4EA]/20 hover:scale-[1.02] transition-all"
                                    >
                                        Next Component
                                    </button>
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="space-y-10 animate-fade-in">
                                <div className="space-y-2">
                                    <h3 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                                        <Layers className="w-6 h-6 text-[#4CAF50]" /> Asset Class Mapping
                                    </h3>
                                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Select the segment for parameter override</p>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-center">
                                    {segments.map(s => (
                                        <button
                                            key={s}
                                            onClick={() => { setSelection({ ...selection, segment: s }); }}
                                            className={`p-10 rounded-2xl border transition-all flex flex-col items-center gap-6 group hover:scale-[1.05] relative overflow-hidden ${selection.segment === s ? 'bg-[#4CAF50]/10 border-[#4CAF50] shadow-2xl shadow-[#4CAF50]/10' : 'bg-[#151c2c] border-white/5 hover:border-white/10'}`}
                                        >
                                            <div className={`p-6 rounded-2xl transition-all duration-500 ${selection.segment === s ? 'bg-[#4CAF50] text-white shadow-xl shadow-[#4CAF50]/30' : 'bg-[#202940] text-slate-600 group-hover:text-slate-300 shadow-inner'}`}>
                                                <LayoutGrid className="w-8 h-8" />
                                            </div>
                                            <span className="text-white font-black text-xs uppercase tracking-[0.3em] font-mono">{s}</span>
                                        </button>
                                    ))}
                                </div>
                                {selection.segment && (
                                    <div className="pt-10 border-t border-white/10 animate-in slide-in-from-top-4 duration-500">
                                        <button
                                            onClick={() => setStep(3)}
                                            className="w-full bg-[#4CAF50] hover:bg-green-600 text-white font-bold py-4 rounded-lg transition-all shadow-lg hover:shadow-xl"
                                        >
                                            Continue to Set Value →
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {step === 3 && (
                            <div className="space-y-10 animate-fade-in text-slate-300">
                                <div className="space-y-2">
                                    <h3 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                                        <Settings2 className="w-6 h-6 text-[#01B4EA]" /> Configuration Logic
                                    </h3>
                                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Select field and define the universal value</p>
                                </div>
                                <div className="space-y-8">
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                        {parameters.map(p => (
                                            <button
                                                key={p}
                                                onClick={() => setSelection({ ...selection, parameter: p })}
                                                className={`p-6 rounded-xl text-center border transition-all text-[10px] font-black uppercase tracking-widest ${selection.parameter === p ? 'bg-[#01B4EA]/10 border-[#01B4EA] text-white shadow-lg' : 'bg-[#151c2c] border-white/5 text-slate-500 hover:text-slate-300'}`}
                                            >
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                    {(selection.parameter === 'Margin' || selection.parameter === 'Leverage') ? (
                                        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                                            <div className="flex justify-center gap-4">
                                                {['Exposure', 'Lot'].map(mType => (
                                                    <button
                                                        key={mType}
                                                        onClick={() => setSelection({ ...selection, marginType: mType })}
                                                        className={`px-8 py-4 rounded-xl border text-[11px] font-black uppercase tracking-widest transition-all ${selection.marginType === mType ? 'bg-[#01B4EA] border-[#01B4EA] text-white' : 'bg-[#1a2333] border-white/5 text-slate-500 hover:text-white'}`}
                                                    >
                                                        {mType === 'Exposure' ? '[Exposure-wise]' : '[Lot-wise]'}
                                                    </button>
                                                ))}
                                            </div>

                                            {selection.marginType === 'Exposure' ? (
                                                <div className="grid grid-cols-2 gap-6 p-10 bg-[#151c2c] rounded-2xl border border-white/5 animate-in fade-in zoom-in duration-300">
                                                    <div className="space-y-3">
                                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Intraday Exposure</label>
                                                        <input 
                                                            type="text" 
                                                            className="w-full bg-[#202940] border border-white/5 rounded-xl p-4 text-white text-xl font-bold focus:outline-none focus:border-[#4CAF50]" 
                                                            placeholder="e.g. 500" 
                                                            value={selection.intradayExposure}
                                                            onChange={(e) => setSelection({...selection, intradayExposure: e.target.value})}
                                                        />
                                                    </div>
                                                    <div className="space-y-3">
                                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Holding Exposure</label>
                                                        <input 
                                                            type="text" 
                                                            className="w-full bg-[#202940] border border-white/5 rounded-xl p-4 text-white text-xl font-bold focus:outline-none focus:border-[#4CAF50]" 
                                                            placeholder="e.g. 100" 
                                                            value={selection.holdingExposure}
                                                            onChange={(e) => setSelection({...selection, holdingExposure: e.target.value})}
                                                        />
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="p-8 bg-[#151c2c] rounded-2xl border border-white/5 animate-in fade-in zoom-in duration-300">
                                                    <h4 className="text-[15px] font-black text-white uppercase tracking-widest mb-6 border-l-4 border-[#01B4EA] pl-4">Lot-wise Configuration for {selection.segment}</h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                                                        {mcxScripts.map(scrip => (
                                                            <div key={scrip} className="bg-[#202940]/30 p-4 rounded-xl border border-white/5 group hover:border-[#01B4EA]/30 transition-all">
                                                                <label className="text-[11px] font-black text-[#01B4EA] uppercase tracking-widest block mb-4 border-b border-white/10 pb-2">{scrip}</label>
                                                                <div className="grid grid-cols-3 gap-3">
                                                                    <div className="space-y-1">
                                                                        <span className="text-[8px] font-black text-slate-500 uppercase">Intraday</span>
                                                                        <input
                                                                            type="text"
                                                                            className="w-full bg-[#151c2c] border border-white/5 rounded-lg p-2 text-white text-sm font-bold focus:outline-none focus:border-[#4CAF50]"
                                                                            placeholder="0"
                                                                            value={selection.lotConfigs[scrip]?.INTRADAY || ''}
                                                                            onChange={(e) => setSelection({
                                                                                ...selection,
                                                                                lotConfigs: {
                                                                                    ...selection.lotConfigs,
                                                                                    [scrip]: { ...selection.lotConfigs[scrip], INTRADAY: e.target.value }
                                                                                }
                                                                            })}
                                                                        />
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <span className="text-[8px] font-black text-slate-500 uppercase">Holding</span>
                                                                        <input
                                                                            type="text"
                                                                            className="w-full bg-[#151c2c] border border-white/5 rounded-lg p-2 text-white text-sm font-bold focus:outline-none focus:border-[#4CAF50]"
                                                                            placeholder="0"
                                                                            value={selection.lotConfigs[scrip]?.HOLDING || ''}
                                                                            onChange={(e) => setSelection({
                                                                                ...selection,
                                                                                lotConfigs: {
                                                                                    ...selection.lotConfigs,
                                                                                    [scrip]: { ...selection.lotConfigs[scrip], HOLDING: e.target.value }
                                                                                }
                                                                            })}
                                                                        />
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <span className="text-[8px] font-black text-slate-500 uppercase">Lot</span>
                                                                        <input
                                                                            type="text"
                                                                            className="w-full bg-[#151c2c] border border-white/5 rounded-lg p-2 text-white text-sm font-bold focus:outline-none focus:border-[#4CAF50]"
                                                                            placeholder="0"
                                                                            value={selection.lotConfigs[scrip]?.LOT || ''}
                                                                            onChange={(e) => setSelection({
                                                                                ...selection,
                                                                                lotConfigs: {
                                                                                    ...selection.lotConfigs,
                                                                                    [scrip]: { ...selection.lotConfigs[scrip], LOT: e.target.value }
                                                                                }
                                                                            })}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            <button
                                                disabled={isSimulating}
                                                onClick={handleSimulation}
                                                className="w-full bg-[#4CAF50] hover:bg-green-600 disabled:opacity-30 text-white font-black py-6 rounded-2xl uppercase tracking-[0.2em] text-sm shadow-2xl transition-all flex items-center justify-center gap-4"
                                            >
                                                {isSimulating ? <><Activity className="w-5 h-5 animate-spin" /> Analyzing...</> : <><ShieldCheck className="w-6 h-6" /> Preview Changes</>}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="pt-10 border-t border-white/5 space-y-6">
                                            <div className="flex items-center justify-between">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                                                    <Activity className="w-4 h-4 text-[#4CAF50]" /> Injected Field Value
                                                </label>
                                                <span className="text-red-500 text-[10px] font-bold uppercase italic">* Surveillance Rule: 50% limit change max</span>
                                            </div>
                                            <input
                                                type="text"
                                                autoFocus
                                                placeholder="NODE VALUE: [0.00]"
                                                className="w-full bg-[#151c2c] border-2 border-white/5 text-white rounded-2xl p-8 text-4xl font-black tracking-tighter focus:outline-none focus:border-[#4CAF50] transition-all placeholder:text-slate-900 shadow-inner text-center"
                                                value={selection.newValue}
                                                onChange={(e) => setSelection({ ...selection, newValue: e.target.value })}
                                            />
                                            <button
                                                disabled={!selection.newValue || isSimulating}
                                                onClick={handleSimulation}
                                                className="w-full bg-[#4CAF50] hover:bg-green-600 disabled:opacity-30 disabled:cursor-wait text-white font-black py-6 rounded-2xl uppercase tracking-[0.2em] text-sm shadow-2xl shadow-[#4CAF50]/20 transition-all flex items-center justify-center gap-4 active:scale-[0.98]"
                                            >
                                                {isSimulating ? (
                                                    <> <Activity className="w-5 h-5 animate-spin" /> Analyzing Impact Nodes...</>
                                                ) : (
                                                    <> <ShieldCheck className="w-6 h-6" /> Preview Changes</>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {step === 4 && (
                            <div className="space-y-10 animate-fade-in">
                                <div className="space-y-6 py-8 border-y border-white/5">
                                    <div className="flex items-center justify-between px-2">
                                        <h4 className="text-[11px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                                            <Settings2 className="w-4 text-[#01B4EA]" /> Execution Summary Table
                                        </h4>
                                        <p className="text-[9px] text-[#4CAF50] font-black italic">Bypass Mode: Active</p>
                                    </div>
                                    
                                    <div className="card-panel" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                                        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                                            <table className="table-standard custom-table">
                                                <thead className="bg-white/5 border-b border-white/10">
                                                    <tr>
                                                        <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Mapping Node</th>
                                                        <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Update Path</th>
                                                        <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Delta Value</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y-8 divide-[#1a2035]">
                                                    {(selection.parameter === 'Margin' || selection.parameter === 'Leverage') && selection.marginType === 'Lot' ? (
                                                        Object.entries(selection.lotConfigs)
                                                            .filter(([_, val]) => val.INTRADAY !== '' || val.HOLDING !== '' || val.LOT !== '')
                                                            .map(([scrip, val]) => (
                                                                <tr key={scrip} className="bg-white/[0.03] border-t-2 border-[#01B4EA]/30">
                                                                    <td className="px-6 py-6 text-sm font-bold text-white uppercase tracking-tight">{scrip}</td>
                                                                    <td className="px-6 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">{selection.parameter} [Lot-wise]</td>
                                                                    <td className="px-6 py-6 text-[#4CAF50] font-black text-[15px]">
                                                                        <div className="flex gap-4">
                                                                            <span className="text-white/40 text-[9px] mr-1">ID:</span> {val.INTRADAY || '0'}
                                                                            <span className="text-white/40 text-[9px] mr-1">HLD:</span> {val.HOLDING || '0'}
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            ))
                                                    ) : (
                                                        <tr className="bg-white/[0.03] border-t-2 border-[#01B4EA]/30">
                                                            <td className="px-6 py-8 text-sm font-bold text-white uppercase tracking-tight">{selection.segment}</td>
                                                            <td className="px-6 py-8 text-[11px] font-black text-slate-400 uppercase tracking-widest">{selection.parameter} {(selection.parameter === 'Margin' || selection.parameter === 'Leverage') && `[${selection.marginType}]`}</td>
                                                            <td className="px-6 py-8 text-white">
                                                                {(selection.parameter === 'Margin' || selection.parameter === 'Leverage') ? (
                                                                    <div className="flex gap-4 text-[11px] font-black uppercase">
                                                                        <div className="flex flex-col">
                                                                            <span className="text-slate-500 text-[9px]">Intraday</span>
                                                                            <span className="text-[#4CAF50] text-lg">{selection.intradayExposure || '0'}</span>
                                                                        </div>
                                                                        <div className="flex flex-col">
                                                                            <span className="text-slate-500 text-[9px]">Holding</span>
                                                                            <span className="text-yellow-500 text-lg">{selection.holdingExposure || '0'}</span>
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-[#4CAF50] font-black text-2xl tracking-tighter">{selection.newValue}</span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    )}
                                                    <tr className="bg-white/[0.01]">
                                                        <td className="px-6 py-5 text-[10px] font-bold text-slate-600 uppercase tracking-widest">Target Scope</td>
                                                        <td className="px-6 py-5 text-sm text-slate-400 font-black uppercase" colSpan={2}>
                                                            <div className="flex items-center gap-3">
                                                                <span className="text-white">{selection.target}</span>
                                                                <div className="h-4 w-[1px] bg-white/10"></div>
                                                                <span className="text-[#01B4EA] text-[10px]">
                                                                    {selection.target === 'Single user' || selection.target === 'Multiple users' 
                                                                        ? `${selection.selectedUsers.length} Users Selected`
                                                                        : selection.target === 'Broker-wise users'
                                                                        ? `Broker ID: ${selection.selectedBrokerId || 'None'}`
                                                                        : 'Global Cluster Affected'
                                                                    }
                                                                </span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-6">
                                    <button onClick={() => setStep(1)} className="flex-1 bg-[#2d3748] hover:bg-slate-700 text-white font-black py-6 rounded-2xl uppercase tracking-widest text-xs transition-all border border-white/5">Cancel</button>
                                    <button
                                        onClick={handleExecuteUpdate}
                                        disabled={isExecuting}
                                        className="btn-primary btn-success-gradient flex-[2] group disabled:opacity-50 disabled:cursor-wait"
                                        style={{ borderRadius: '16px', padding: '20px', fontSize: '14px', letterSpacing: '0.2em' }}
                                    >
                                        {isExecuting ? (
                                            <><Activity className="w-5 h-5 animate-spin" /> Executing...</>
                                        ) : (
                                            <><Lock className="w-6 h-6 group-hover:rotate-12 transition-transform" /> Commit Phase 01: Finalize</>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Surveillance Side Panel */}
                <div className="space-y-4">


                    {/* ── Current Applied Settings ── */}
                    {(() => {
                        const PARAMS = [
                            { key: 'Brokerage',           field: 'brokerage_value',     default: 0,  label: 'Brokerage' },
                            { key: 'Leverage',            field: 'leverage',            default: 1,  label: 'Leverage' },
                            { key: 'Max Lot',             field: 'max_lot_per_scrip',   default: 10, label: 'Max Lot' },
                            { key: 'Exposure Multiplier', field: 'exposure_multiplier', default: 1,  label: 'Exposure' },
                        ];
                        const activeParam = PARAMS.find(p => p.key === resetParameter) || PARAMS[0];

                        return (
                            <div className="card-panel" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                                {/* Header */}
                                <div className="px-4 pt-4 pb-3 border-b border-white/5 space-y-3">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Applied Settings Viewer</p>

                                    {/* Segment tabs */}
                                    <div className="flex gap-1 flex-wrap">
                                        {['MCX','Equity','Options','Comex','Forex','Crypto'].map(s => (
                                            <button key={s} onClick={() => setActiveSegment(s)}
                                                className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase transition-all
                                                    ${activeSegment === s ? 'bg-[#4CAF50] text-white' : 'bg-[#151c2c] text-slate-500 hover:text-white border border-white/5'}`}>
                                                {s}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Parameter tabs */}
                                    <div className="grid grid-cols-2 gap-1">
                                        {PARAMS.map(p => (
                                            <button key={p.key} onClick={() => setResetParameter(p.key)}
                                                className={`py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border
                                                    ${resetParameter === p.key
                                                        ? 'bg-[#01B4EA]/20 border-[#01B4EA]/50 text-[#01B4EA]'
                                                        : 'bg-[#151c2c] border-white/5 text-slate-500 hover:text-white'}`}>
                                                {p.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Info strip */}
                                <div className="px-4 py-2 bg-[#01B4EA]/5 border-b border-white/5 flex items-center justify-between">
                                    <span className="text-[9px] text-[#01B4EA] font-black uppercase">
                                        {activeSegment} → {activeParam.label} (default: {activeParam.default})
                                    </span>
                                    <button onClick={async () => {
                                        if (!window.confirm(`Reset ALL "${activeParam.label}" values to default (${activeParam.default}) for ${activeSegment}?`)) return;
                                        setIsResetting(true);
                                        try {
                                            await resetSegmentValues({
                                                segment: activeSegment,
                                                parameter: activeParam.key,
                                                target: 'All Users'
                                            });
                                            const data = await getSegmentValues(activeSegment);
                                            setSegmentValues(data || []);
                                            alert(`Reset complete`);
                                        } catch (e) {
                                            alert('Reset failed');
                                        } finally {
                                            setIsResetting(false);
                                        }
                                    }} disabled={isResetting}
                                        className="flex items-center gap-1 px-2.5 py-1 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 rounded-lg text-[9px] font-black uppercase transition-all disabled:opacity-50">
                                        {isResetting ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <RotateCcw className="w-2.5 h-2.5" />}
                                        Reset All
                                    </button>
                                </div>

                                {/* User list */}
                                <div className="max-h-72 overflow-y-auto custom-scrollbar">
                                    {isSegmentLoading ? (
                                        <div className="flex items-center justify-center py-10">
                                            <Loader2 className="w-5 h-5 animate-spin text-[#01B4EA]" />
                                        </div>
                                    ) : segmentValues.length === 0 ? (
                                        <p className="text-center text-slate-600 text-xs py-8">No users found</p>
                                    ) : (
                                        <div className="divide-y divide-white/5">
                                            {segmentValues
                                                .filter(u => {
                                                    const v = u[activeParam.field];
                                                    return v !== null && v !== undefined && Number(v) !== activeParam.default;
                                                })
                                                .map(u => {
                                                    const val = u[activeParam.field];
                                                    return (
                                                        <div key={u.id} className="flex items-center justify-between px-4 py-2.5 hover:bg-white/[0.02] group">
                                                            <div className="flex-1">
                                                                <p className="text-xs font-black text-white">{u.username}</p>
                                                                <p className="text-[9px] text-slate-600">{u.full_name}</p>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-sm font-black text-[#4CAF50]">
                                                                    {val}
                                                                </span>
                                                                <button
                                                                    onClick={async () => {
                                                                        try {
                                                                            await resetSegmentValues({
                                                                                segment: activeSegment,
                                                                                parameter: activeParam.key,
                                                                                target: 'Single user',
                                                                                targetIds: [u.id]
                                                                            });
                                                                            const data = await getSegmentValues(activeSegment);
                                                                            setSegmentValues(data || []);
                                                                            alert(`Reset ${activeParam.label} for ${u.username}`);
                                                                        } catch (e) {
                                                                            alert('Reset failed');
                                                                        }
                                                                    }}
                                                                    className="text-[8px] font-black uppercase px-2 py-1 rounded bg-red-500/20 hover:bg-red-500/40 text-red-400 border border-red-500/30 transition-all opacity-0 group-hover:opacity-100"
                                                                >
                                                                    Reset
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                        </div>
                                    )}
                                </div>

                                {/* Summary footer */}
                                {segmentValues.length > 0 && (() => {
                                    const customUsers = segmentValues.filter(u => {
                                        const v = u[activeParam.field];
                                        return v !== null && v !== undefined && Number(v) !== activeParam.default;
                                    });
                                    return customUsers.length > 0 ? (
                                        <div className="px-4 py-2.5 border-t border-white/5 flex justify-between items-center bg-[#151c2c]">
                                            <span className="text-[9px] text-[#4CAF50] uppercase font-black">
                                                {customUsers.length} custom value{customUsers.length !== 1 ? 's' : ''}
                                            </span>
                                            <span className="text-[9px] text-slate-600 font-black uppercase">
                                                Hover for reset
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="px-4 py-2.5 border-t border-white/5 flex items-center justify-center bg-[#151c2c]">
                                            <span className="text-[9px] text-slate-600 uppercase font-black">
                                                All users have default values
                                            </span>
                                        </div>
                                    );
                                })()}
                            </div>
                        );
                    })()}

                </div>
            </div>

            {/* Final Confirmation Modal - Safe Execution Mode */}
            {showConfirmModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/95 backdrop-blur-xl animate-fade-in">
                    <div className="bg-[#151c2c] w-full max-w-xl rounded-3xl border border-red-500/30 shadow-[0_0_100px_rgba(239,68,68,0.2)] overflow-hidden relative animate-slide-up">
                        <div className="p-12 space-y-10">
                            <div className="text-center space-y-4">
                                <div className="w-20 h-20 bg-red-500/10 border-2 border-red-500/20 rounded-full flex items-center justify-center mx-auto shadow-inner">
                                    <ShieldAlert className="w-10 h-10 text-red-500 animate-pulse" />
                                </div>
                                <h3 className="text-3xl font-black text-white tracking-tighter">Commit Production Batch?</h3>
                                <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Surveillance Checkpoint: Signature Required</p>
                            </div>

                            <div className="bg-[#202940] p-8 rounded-2xl border border-white/5 space-y-6 shadow-inner">
                                <div className="grid grid-cols-2 gap-y-6 gap-x-12">
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Configuration Field</p>
                                        <p className="text-white font-black text-sm uppercase">{selection.parameter}</p>
                                    </div>
                                    <div className="space-y-1 text-right">
                                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Live Reach</p>
                                        <p className="text-[#4CAF50] font-black text-sm">8,421 Users</p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Old Value (AVG)</p>
                                        <p className="text-slate-400 font-black text-sm italic">Mixed Nodes</p>
                                    </div>
                                    <div className="space-y-1 text-right">
                                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">New Node Value</p>
                                        <p className="text-[#01B4EA] font-black text-2xl tracking-tighter">{selection.newValue}</p>
                                    </div>   
                                </div>
                                <div className="pt-6 border-t border-white/5 space-y-4">
                                    <div className="flex justify-between text-[10px] font-black">
                                        <span className="text-slate-600 uppercase">Admin Node:</span>
                                        <span className="text-white uppercase tracking-widest">Ad-Master [Super-Audit]</span>
                                    </div>
                                    <div className="flex justify-between text-[10px] font-black">
                                        <span className="text-slate-600 uppercase">Origin IP:</span>
                                        <span className="text-white tracking-tighter">11.45.281.09 (Mumbai Node)</span>
                                    </div>
                                </div>
                            </div>

                            {execResult && (
                                <div className={`p-4 rounded-xl text-sm font-bold text-center ${execResult.success ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                                    {execResult.message}
                                </div>
                            )}
                            <div className="flex flex-col gap-4">
                                <button
                                    onClick={handleExecuteUpdate}
                                    disabled={isExecuting}
                                    className="btn-danger w-full"
                                    style={{ borderRadius: '16px', padding: '20px', letterSpacing: '0.3em' }}
                                >
                                    {isExecuting ? <><Activity className="w-4 h-4 animate-spin" /> Executing...</> : 'Execute Update'}
                                </button>
                                <button onClick={() => setShowConfirmModal(false)} className="btn-secondary w-full" style={{ borderRadius: '16px', padding: '20px', letterSpacing: '0.3em' }}>
                                    Cancel & Return
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default GlobalUpdationPage;
