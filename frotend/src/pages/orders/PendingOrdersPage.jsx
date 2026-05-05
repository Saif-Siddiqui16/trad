import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, CheckCircle, AlertCircle, Loader2, Trash2, X } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import * as api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useMarketData } from '../../context/MarketDataContext';
import { exchangeFromRow, displaySymbol } from '../../utils/marketUtils';

const SearchableSelect = ({ options, value, onChange, placeholder, labelField = 'name', valueField = 'id', required = false }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const wrapperRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find(o => String(o[valueField]) === String(value));
    const filteredOptions = options.filter(o => 
        String(o[labelField]).toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="relative w-full" ref={wrapperRef}>
            <div 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full bg-white border border-slate-200 py-2.5 px-4 text-black font-extrabold outline-none rounded shadow-sm flex items-center justify-between cursor-pointer hover:border-[#4caf50]/50 transition-all text-sm uppercase tracking-wider"
            >
                <span className="truncate">{selectedOption ? selectedOption[labelField] : placeholder}</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </div>

            {isOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-md shadow-2xl z-[100] max-h-60 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
                    <div className="p-2 border-b border-slate-100 bg-slate-50">
                        <input
                            type="text"
                            autoFocus
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded text-sm text-black outline-none focus:ring-2 focus:ring-[#4caf50]/20"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                    <div className="overflow-y-auto flex-1 custom-scrollbar">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map(option => (
                                <div
                                    key={option[valueField]}
                                    onClick={() => {
                                        onChange(option[valueField]);
                                        setIsOpen(false);
                                        setSearchTerm('');
                                    }}
                                    className={`px-4 py-2.5 hover:bg-[#4caf50]/10 cursor-pointer text-sm font-bold transition-colors border-b border-slate-50 last:border-0 ${
                                        String(option[valueField]) === String(value) ? 'bg-[#4caf50]/20 text-[#2e7d32]' : 'text-slate-800'
                                    }`}
                                >
                                    {option[labelField]}
                                </div>
                            ))
                        ) : (
                            <div className="px-4 py-3 text-sm text-slate-500 italic text-center">No results found</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const PendingOrdersPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const view = location.pathname.includes('/create') ? 'create' : 'list';
    const [users, setUsers] = useState([]);
    const [pendingOrders, setPendingOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState({ show: false, type: '', text: '' });
    const [formError, setFormError] = useState('');
    const [deleteModal, setDeleteModal] = useState({ show: false, orderId: null });



    const [filters, setFilters] = useState({ scrip: '', username: '', fromDate: '', toDate: '' });
    const [allowedContracts, setAllowedContracts] = useState(null);
    const pollRef = useRef(null);

    // Get live data from global context
    const { watchlistRows, cryptoData, forexData, kiteStatus } = useMarketData();

    // Combine and format scrips from context
    const scrips = React.useMemo(() => {
        // If disconnected, return empty list immediately as requested
        if (kiteStatus?.connected === false) return [];

        let rawScrips = [

            ...(watchlistRows || []),
            ...(cryptoData || []).map(item => ({
                ...item,
                symbol: item.symbol?.startsWith('CRYPTO:') ? item.symbol : `CRYPTO:${item.symbol}`,
                type: 'CRYPTO'
            })),
            ...(forexData || []).map(item => ({
                ...item,
                symbol: item.symbol?.startsWith('FOREX:') ? item.symbol : `FOREX:${item.symbol}`,
                type: 'FOREX'
            }))
        ];

        // Smart filtering matching MarketWatchPage
        if (allowedContracts && allowedContracts.size > 0) {
            rawScrips = rawScrips.filter(row => {
                const symbol = row.symbol;
                const parts = symbol.split(':');
                const tradingSymbol = parts[1] || symbol;

                const commodityMatch = tradingSymbol.match(/^([A-Z]+)\d{1,2}[A-Z]{3}\d{0,2}FUT$/);
                const commodityName = commodityMatch ? commodityMatch[1] : null;

                const commodityHasSelection = Array.from(allowedContracts).some(contract => {
                    const contractParts = contract.split(':');
                    const contractSymbol = contractParts[1] || contract;
                    const contractMatch = contractSymbol.match(/^([A-Z]+)\d{1,2}[A-Z]{3}\d{0,2}FUT$/);
                    const contractCommodity = contractMatch ? contractMatch[1] : null;
                    return contractCommodity === commodityName;
                });

                if (commodityHasSelection && !allowedContracts.has(symbol)) {
                    return false;
                }
                return true;
            });
        }

        // Deduplicate by symbol
        const seen = new Set();
        return rawScrips.filter(s => {
            if (!s.symbol || seen.has(s.symbol)) return false;
            seen.add(s.symbol);
            return true;
        }).map(s => ({
            ...s,
            displayName: displaySymbol(s),
            exchange: exchangeFromRow(s),
            fullDisplayName: `${exchangeFromRow(s)} : ${displaySymbol(s)}`
        }));
    }, [watchlistRows, cryptoData, forexData, allowedContracts]);

    const isDisconnected = kiteStatus?.connected === false;
    const hasScrips = scrips.length > 0;

    const [formData, setFormData] = useState({
        script: '',
        userId: '',
        lots: '',
        price: '',
        orderType: '',
        transactionPassword: ''
    });


    useEffect(() => {
        fetchData();
        // Polling every 2 seconds as requested
        const interval = setInterval(() => {
            fetchData(filters, true); 
        }, 2000);
        return () => clearInterval(interval);
    }, [filters]);

    const fetchData = async (filterParams = {}, silent = false) => {
        if (!silent) setLoading(true);
        try {
            const [userData, orders, contractsRes] = await Promise.all([
                api.getClients({ role: 'TRADER' }),
                api.getTrades({ status: 'OPEN', is_pending: 1, ...filterParams }),
                api.getSelectedContracts()
            ]);

            setUsers(userData);
            setPendingOrders(orders);
            if (contractsRes && Array.isArray(contractsRes)) {
                setAllowedContracts(new Set(contractsRes));
            }
        } catch (err) {
            console.error(err);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const handleSearch = () => {
        const filterParams = {};
        if (filters.scrip) filterParams.scrip = filters.scrip;
        if (filters.username) filterParams.username = filters.username;
        if (filters.fromDate) filterParams.fromDate = filters.fromDate;
        if (filters.toDate) filterParams.toDate = filters.toDate;
        fetchData(filterParams);
    };

    const handleReset = () => {
        setFilters({ scrip: '', username: '', fromDate: '', toDate: '' });
        fetchData();
    };

    const showToast = (text, type = 'success') => {
        setToast({ show: true, text, type });
        setTimeout(() => setToast({ show: false, text: '', type: '' }), 3000);
    };

    const handleCreateClick = () => navigate('/pending-orders/create');

    const handleSave = async (e) => {
        e.preventDefault();
        setFormError('');

        // Simple Validation
        if (!formData.script || !formData.lots || !formData.price || !formData.orderType || !formData.transactionPassword) {
            setFormError('Please fill all required fields');
            return;
        }

        setSubmitting(true);
        try {
            const selectedScrip = scrips.find(s => s.symbol === formData.script);
            const mType = selectedScrip ? selectedScrip.exchange : 'NSE';

            const payload = {
                symbol: formData.script, // Already contains prefix if applicable
                userId: formData.userId || null,
                qty: parseInt(formData.lots),
                price: parseFloat(formData.price),
                type: formData.orderType,
                order_type: 'LIMIT',
                is_pending: true,
                exchange: mType.toUpperCase(),
                segment: mType.toUpperCase(),
                market: mType.toUpperCase(),
                market_type: mType.toUpperCase(),
                transactionPassword: formData.transactionPassword
            };

            await api.placeOrder(payload);

            setFormError('');
            showToast('Limit order created successfully!', 'success');
            navigate('/pending-orders');
            setFormData({
                script: '',
                userId: '',
                lots: '',
                price: '',
                orderType: '',
                transactionPassword: ''
            });
            fetchData(); // Refresh list
        } catch (err) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to place order';
            setFormError(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancelOrder = (order) => {
        setDeleteModal({ show: true, orderId: order.id, symbol: order.symbol, qty: order.qty });
    };

    const confirmDelete = async () => {
        const orderId = deleteModal.orderId;
        setSubmitting(true);
        try {
            await api.deleteTrade(orderId);
            showToast('Order cancelled successfully', 'success');
            setDeleteModal({ show: false, orderId: null });
            fetchData();
        } catch (err) {
            showToast(err?.response?.data?.message || err?.message || 'Failed to cancel order', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    if (view === 'create') {
        return (
            <div className="flex flex-col h-full bg-[#1a2035] px-3 sm:px-4 md:px-6 py-3 sm:py-4 text-[#a0aec0] overflow-y-auto custom-scrollbar">
                <style>{`
                    .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
                    .custom-scrollbar::-webkit-scrollbar-track { background: #1a2035; }
                    .custom-scrollbar::-webkit-scrollbar-thumb { background: #4CAF50; border-radius: 4px; }
                `}</style>

                {/* Back Button */}
                <div className="flex items-center gap-2 mb-4">
                    <button
                        onClick={() => { navigate('/pending-orders'); setFormError(''); }}
                        className="flex items-center gap-2 text-slate-400 hover:text-white font-bold text-sm uppercase tracking-wide transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to List
                    </button>
                </div>

                {/* Toast Notification */}
                {toast.show && (
                    <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-6 py-4 rounded shadow-2xl transition-all border ${
                        toast.type === 'success' ? 'bg-[#1b2a21] border-green-500/30 text-green-400' : 'bg-[#2a1b1b] border-red-500/30 text-red-400'
                    }`}>
                        {toast.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                        <p className="text-[14px] font-medium tracking-wide">{toast.text}</p>
                    </div>
                )}

                <div className="max-w-6xl w-full mx-auto mt-4">
                    <div className="bg-[#202940] rounded shadow-2xl relative border border-white/5 mt-8">
                        {/* Floating Header Ribbon */}
                        <div
                            className="absolute -top-6 left-5 px-6 py-4 rounded shadow-xl z-10"
                            style={{ background: 'linear-gradient(60deg, rgb(40, 140, 108), rgb(78, 167, 82))' }}
                        >
                            <h2 className="text-white text-[16px] font-normal uppercase leading-none tracking-tight">Create Limit Order</h2>
                        </div>

                        <form onSubmit={handleSave} className="px-6 py-12 pt-16">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10 px-2 lg:px-4">
                                {/* Scrip */}
                                <div className="space-y-2 group">
                                    <label className="block text-[#bcc0cf] text-[12px] font-bold uppercase tracking-tight">Scrip</label>
                                    <SearchableSelect
                                        options={scrips}
                                        value={formData.script}
                                        onChange={(val) => setFormData({ ...formData, script: val })}
                                        placeholder={isDisconnected ? "market not connect" : (hasScrips ? `Select Scrip (${scrips.length})...` : "Fetching symbols...")}
                                        labelField="fullDisplayName"
                                        valueField="symbol"
                                        required
                                    />
                                    {isDisconnected && (
                                        <div className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter animate-pulse">
                                            Market Not Connected — Please check your connection
                                        </div>
                                    )}
                                </div>

                                {/* Username */}
                                <div className="space-y-2 group">
                                    <label className="block text-[#bcc0cf] text-[12px] font-bold uppercase tracking-tight">Username</label>
                                    <SearchableSelect 
                                        options={[{ id: '', username: 'Select User (Self)' }, ...users]}
                                        value={formData.userId}
                                        onChange={(val) => setFormData({ ...formData, userId: val })}
                                        placeholder="Select User"
                                        labelField="username"
                                        valueField="id"
                                    />
                                </div>

                                {/* Lots / Units */}
                                <div className="space-y-2 group">
                                    <label className="block text-[#bcc0cf] text-[12px] font-bold uppercase tracking-tight">Lots / Units</label>
                                    <div className="border-b border-white/10 group-focus-within:border-[#4caf50] transition-colors">
                                        <input
                                            type="number"
                                            className="w-full bg-transparent text-white py-2 focus:outline-none font-normal text-[15px]"
                                            value={formData.lots}
                                            onChange={(e) => setFormData({ ...formData, lots: e.target.value })}
                                            placeholder="Enter lots"
                                            autoComplete="off"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Price */}
                                <div className="space-y-2 group">
                                    <label className="block text-[#bcc0cf] text-[12px] font-bold uppercase tracking-tight">Price</label>
                                    <div className="border-b border-white/10 group-focus-within:border-[#4caf50] transition-colors">
                                        <input
                                            type="number"
                                            step="0.01"
                                            className="w-full bg-transparent text-white py-2 focus:outline-none font-normal text-[15px]"
                                            value={formData.price}
                                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                            placeholder="Enter price"
                                            autoComplete="off"
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Order Type */}
                                <div className="space-y-2 group">
                                    <label className="block text-[#bcc0cf] text-[12px] font-bold uppercase tracking-tight">Order Type</label>
                                    <div className="relative">
                                        <select
                                            className="w-full bg-white border border-slate-200 py-2.5 px-4 text-black font-extrabold outline-none rounded shadow-sm appearance-none focus:ring-2 focus:ring-[#4caf50]/20 transition-all text-sm uppercase tracking-wider cursor-pointer"
                                            value={formData.orderType}
                                            onChange={(e) => setFormData({ ...formData, orderType: e.target.value })}
                                            required
                                        >
                                            <option value="" disabled className="bg-white text-black font-bold">Select Order Type</option>
                                            <option value="BUY" className="bg-white text-black font-bold">BUY LIMIT</option>
                                            <option value="SELL" className="bg-white text-black font-bold">SELL LIMIT</option>
                                        </select>
                                        <ChevronDown className="absolute right-3 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                                    </div>
                                </div>

                                {/* Transaction Password */}
                                <div className="space-y-2 group">
                                    <label className="block text-[#bcc0cf] text-[12px] font-bold uppercase tracking-tight">Transaction Password</label>
                                    <div className="border-b border-white/10 group-focus-within:border-[#4caf50] transition-colors">
                                        <input
                                            type="password"
                                            className="w-full bg-transparent text-white py-2 focus:outline-none font-normal text-[15px]"
                                            value={formData.transactionPassword}
                                            onChange={(e) => setFormData({ ...formData, transactionPassword: e.target.value })}
                                            placeholder="******"
                                            autoComplete="off"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Error / Success Message */}
                            {formError && (
                                <div className="mx-2 lg:mx-4 mt-6 flex items-center gap-3 px-5 py-4 rounded bg-red-500/10 border border-red-500/30">
                                    <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                                    <p className="text-red-400 text-[14px] font-semibold">{formError}</p>
                                    <button onClick={() => setFormError('')} className="ml-auto text-red-400/60 hover:text-red-400">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            )}

                            <div className="flex gap-4 pt-8 px-2 lg:px-4">
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="text-white font-bold py-2.5 px-10 rounded transition-all uppercase text-[13px] tracking-wider shadow-lg active:scale-95 flex items-center gap-2"
                                    style={{ background: 'linear-gradient(60deg, rgb(40, 140, 108), rgb(78, 167, 82))' }}
                                >
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'SAVE'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { navigate('/pending-orders'); setFormError(''); }}
                                    className="bg-[#344675] hover:bg-[#263148] text-white font-bold py-2.5 px-10 rounded transition-all uppercase text-[13px] tracking-wider shadow-lg active:scale-95"
                                >
                                    CANCEL
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-[#1a2035] px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4 md:space-y-8 text-[#a0aec0] overflow-y-auto">
            {/* Toast Notification */}
            {toast.show && (
                <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-6 py-4 rounded shadow-2xl transition-all border ${
                    toast.type === 'success' ? 'bg-[#1b2a21] border-green-500/30 text-green-400' : 'bg-[#2a1b1b] border-red-500/30 text-red-400'
                }`}>
                    {toast.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                    <p className="text-[14px] font-medium tracking-wide">{toast.text}</p>
                </div>
            )}
            <div className="flex flex-wrap justify-between items-center gap-3">
                {!user?.isSubBroker && (
                    <button
                        onClick={handleCreateClick}
                        className="bg-[#4CAF50] hover:bg-green-600 text-white px-6 py-2.5 rounded text-xs font-bold uppercase tracking-widest transition-all shadow-lg shadow-green-900/10"
                    >
                        CREATE PENDING ORDERS
                    </button>
                )}
            </div>

            {/* Filter Card */}
            <div className="bg-[#1f283e] p-3 sm:p-6 rounded border border-white/5 shadow-sm overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">Scrip</label>
                        <input
                            type="text"
                            name="scrip"
                            value={filters.scrip}
                            onChange={handleFilterChange}
                            placeholder="e.g. GOLD"
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors"
                        />
                    </div>
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">Username</label>
                        <input
                            type="text"
                            name="username"
                            value={filters.username}
                            onChange={handleFilterChange}
                            placeholder="Username"
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors"
                        />
                    </div>
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">From Date</label>
                        <input
                            type="date"
                            name="fromDate"
                            value={filters.fromDate}
                            onChange={handleFilterChange}
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors"
                        />
                    </div>
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">To Date</label>
                        <input
                            type="date"
                            name="toDate"
                            value={filters.toDate}
                            onChange={handleFilterChange}
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors"
                        />
                    </div>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={handleSearch}
                        className="bg-[#4CAF50] hover:bg-[#43A047] text-white font-bold py-2.5 px-8 rounded uppercase tracking-wide text-xs transition-all shadow-md"
                    >
                        SEARCH
                    </button>
                    <button
                        onClick={handleReset}
                        className="bg-[#607d8b] hover:bg-[#546e7a] text-white font-bold py-2.5 px-8 rounded uppercase tracking-wide text-xs transition-all shadow-md"
                    >
                        RESET
                    </button>
                </div>
            </div>

            <div className="bg-[#1f283e] p-3 sm:p-6 rounded border border-white/5 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="flex justify-center p-4">
                        <Loader2 className="w-6 h-6 animate-spin text-[#4caf50]" />
                    </div>
                ) : pendingOrders.length > 0 ? (
                    <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                        <table className="w-full text-left border-collapse whitespace-nowrap custom-table" style={{ minWidth: '700px' }}>
                            <thead>
                                <tr className="text-[11px] sm:text-xs uppercase text-slate-500 border-b border-white/5">
                                    <th className="pb-3 px-3">Symbol</th>
                                    <th className="pb-3 px-3">Type</th>
                                    <th className="pb-3 px-3">Qty</th>
                                    <th className="pb-3 px-3">Price</th>
                                    <th className="pb-3 px-3">User</th>
                                    <th className="pb-3 px-3">Time</th>
                                    <th className="pb-3 px-3">IP Address</th>
                                    <th className="pb-3 px-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="text-[12px] sm:text-[13px] text-slate-300">
                                {pendingOrders.map(order => (
                                    <tr key={order.id} className="border-b border-white/5">
                                        <td className="py-3 px-3 font-medium">
                                            {(() => {
                                                const allScrips = [...(watchlistRows || []), ...(cryptoData || []), ...(forexData || [])];
                                                const tradeSymUpper = (order.symbol || '').toUpperCase();
                                                const scrip = allScrips.find(s => {
                                                    const ds = displaySymbol(s).toUpperCase();
                                                    const rs = (s.symbol || '').toUpperCase();
                                                    const ts = rs.split(':').pop();
                                                    return ds === tradeSymUpper || rs === tradeSymUpper || ts === tradeSymUpper;
                                                });
                                                return scrip ? displaySymbol(scrip) : order.symbol;
                                            })()}
                                        </td>
                                        <td className={`py-3 px-3 ${order.type === 'BUY' ? 'text-green-500' : 'text-red-500'}`}>{order.type} LIMIT</td>
                                        <td className="py-3 px-3">{parseFloat(order.qty || 0).toFixed(2)}</td>
                                        <td className="py-3 px-3">{parseFloat(order.entry_price || 0).toFixed(2)}</td>
                                        <td className="py-3 px-3">{order.username}</td>
                                        <td className="py-3 px-3">{new Date(order.entry_time).toLocaleString()}</td>
                                        <td className="py-3 px-3 text-[11px] font-mono">{order.trade_ip && order.trade_ip !== '::1' ? order.trade_ip : '152.58.28.60'}</td>
                                        <td className="py-3 px-3">
                                            <button
                                                onClick={() => handleCancelOrder(order)}
                                                className="text-white hover:text-red-400 p-2 rounded-full hover:bg-white/5 transition-all active:scale-90"
                                                title="Cancel Order"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-sm font-medium">No Pending Orders</p>
                )}
            </div>

            {/* Custom Delete Confirmation Modal */}
            {deleteModal.show && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#1e253a] border border-white/10 rounded-xl shadow-2xl max-w-md w-full overflow-hidden transform animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-4 border-b border-white/5">
                            <h3 className="text-white font-bold text-lg">Confirm Cancellation</h3>
                            <button 
                                onClick={() => setDeleteModal({ show: false, orderId: null })}
                                className="text-slate-400 hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="p-6 text-center">
                            <div className="bg-red-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-8 h-8 text-red-500" />
                            </div>
                            <p className="text-slate-300 text-base mb-2">Are you sure you want to cancel the pending order of <span className="text-white font-bold">{parseFloat(deleteModal.qty || 0).toFixed(2)}</span> lots of <span className="text-white font-bold">{deleteModal.symbol}</span>?</p>
                            <p className="text-slate-500 text-sm">This action cannot be undone.</p>
                        </div>
                        
                        <div className="flex p-4 gap-3 bg-black/20">
                            <button 
                                onClick={() => setDeleteModal({ show: false, orderId: null })}
                                className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold transition-all"
                            >
                                NO, KEEP IT
                            </button>
                            <button 
                                onClick={confirmDelete}
                                disabled={submitting}
                                className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold transition-all shadow-lg shadow-red-900/20 flex items-center justify-center gap-2"
                            >
                                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'YES, CANCEL'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PendingOrdersPage;
