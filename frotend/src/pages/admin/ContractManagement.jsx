import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { CheckCircle, Search, Save, RotateCcw, Loader, Info, ArrowLeft } from 'lucide-react';
import { List } from 'react-window';
import { useNavigate } from 'react-router-dom';
import * as api from '../../services/api';

const ROW_HEIGHT = 65;

const ContractRow = React.memo(({ index, style, flatData, selectedContracts, toggleContract }) => {
    const item = flatData[index];
    if (!item) return null;

    if (item.isHeader) {
        return (
            <div style={style} className="px-2 sm:px-6 py-2">
                <div className="bg-[#1a2240] px-4 sm:px-6 py-2 sm:py-3 border border-white/10 rounded-t-lg border-b-white/5">
                    <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 sm:gap-3">
                        <span className="w-1.5 sm:w-2 h-1.5 sm:h-2 bg-blue-400 rounded-full"></span>
                        {item.name}
                    </h2>
                </div>
            </div>
        );
    }

    const { contract } = item;
    const isSelected = selectedContracts.has(contract.symbol);

    return (
        <div style={style} className="px-2 sm:px-6">
            <div
                onClick={() => toggleContract(contract.symbol)}
                className={`px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3 sm:gap-4 cursor-pointer border-x border-white/10 transition-all ${isSelected
                    ? 'bg-blue-500/10 hover:bg-blue-500/15'
                    : 'bg-[#141c30]/50 hover:bg-white/5'
                    } ${item.isLast ? 'border-b border-white/10 rounded-b-lg' : 'border-b border-white/5'}`}
            >
                {/* Checkbox */}
                <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded border-2 flex items-center justify-center transition-all shrink-0 ${isSelected
                    ? 'bg-blue-500 border-blue-500'
                    : 'border-slate-500 hover:border-slate-400'
                    }`}>
                    {isSelected && (
                        <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    )}
                </div>

                {/* Contract Info */}
                <div className="flex-1 min-w-0">
                    <div className="text-white font-semibold text-sm sm:text-base truncate">
                        {contract.symbol}
                    </div>
                    <div className="text-slate-400 text-[11px] sm:text-sm mt-0.5 truncate">
                        {contract.name} • <span className="hidden sm:inline">Expiry: </span>{contract.expiry}
                    </div>
                </div>

                {/* Status Badge */}
                {isSelected && (
                    <div className="px-2 sm:px-3 py-0.5 sm:py-1 bg-green-500/20 text-green-400 text-[10px] sm:text-xs font-semibold rounded shrink-0">
                        Active
                    </div>
                )}
            </div>
        </div>
    );
});

const ContractManagement = () => {
    const navigate = useNavigate();
    const [allContracts, setAllContracts] = useState([]);
    const [selectedContracts, setSelectedContracts] = useState(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);
    const [segmentFilter, setSegmentFilter] = useState('MCX');
    const [listHeight, setListHeight] = useState(600);
    const listViewportRef = useRef(null);

    // Fetch all contracts
    useEffect(() => {
        const fetchContracts = async () => {
            try {
                setLoading(true);
                const response = await api.getAllContracts();
                const data = response.data || [];
                setAllContracts(data);

                const selected = new Set();
                data.forEach(c => { if (c.isSelected) selected.add(c.symbol); });
                setSelectedContracts(selected);
            } catch (err) {
                const errMsg = err.response?.data?.message || err.message;
                setMessage({ type: 'error', text: 'Failed to load contracts: ' + errMsg });
            } finally {
                setLoading(false);
            }
        };
        fetchContracts();
    }, []);

    // Filter and Group Logic for Virtualization
    const { flatData } = useMemo(() => {
        const filtered = allContracts.filter(contract => {
            const matchSegment = segmentFilter === 'ALL' || contract.segment === segmentFilter;
            const q = searchQuery.toLowerCase().trim();
            const matchSearch = !q ||
                contract.name.toLowerCase().includes(q) ||
                contract.symbol.toLowerCase().includes(q) ||
                contract.expiry.toLowerCase().includes(q);
            return matchSegment && matchSearch;
        });

        const groups = {};
        filtered.forEach(c => {
            if (!groups[c.name]) groups[c.name] = [];
            groups[c.name].push(c);
        });

        const flat = [];
        Object.entries(groups).forEach(([name, contracts]) => {
            flat.push({ isHeader: true, name });
            contracts.forEach((c, idx) => {
                flat.push({
                    isHeader: false,
                    contract: c,
                    isLast: idx === contracts.length - 1
                });
            });
        });

        return { flatData: flat };
    }, [allContracts, searchQuery, segmentFilter]);

    // Resize handling
    useEffect(() => {
        const el = listViewportRef.current;
        if (!el) return;
        const update = () => setListHeight(Math.max(300, el.clientHeight));
        update();
        const ro = new ResizeObserver(() => requestAnimationFrame(update));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const toggleContract = useCallback((symbol) => {
        setSelectedContracts(prev => {
            const next = new Set(prev);
            if (next.has(symbol)) next.delete(symbol);
            else next.add(symbol);
            return next;
        });
    }, []);

    const selectAllVisible = () => {
        setSelectedContracts(prev => {
            const next = new Set(prev);
            flatData.forEach(item => {
                if (!item.isHeader) next.add(item.contract.symbol);
            });
            return next;
        });
    };

    const deselectAllVisible = () => {
        setSelectedContracts(prev => {
            const next = new Set(prev);
            flatData.forEach(item => {
                if (!item.isHeader) next.delete(item.contract.symbol);
            });
            return next;
        });
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const response = await api.saveContractSelection(Array.from(selectedContracts));
            setMessage({ type: 'success', text: `✅ ${response.message || 'Contracts saved successfully!'}` });
            setTimeout(() => setMessage(null), 3000);
        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to save: ' + err.message });
        } finally {
            setSaving(false);
        }
    };

    const handleReset = async () => {
        try {
            setLoading(true);
            const response = await api.getAllContracts();
            const data = response.data || [];
            setAllContracts(data);
            const selected = new Set();
            data.forEach(c => { if (c.isSelected) selected.add(c.symbol); });
            setSelectedContracts(selected);
            setMessage({ type: 'success', text: 'Reset to last saved' });
            setTimeout(() => setMessage(null), 2000);
        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to reset: ' + err.message });
        } finally {
            setLoading(false);
        }
    };

    const rowProps = useMemo(() => ({
        flatData,
        selectedContracts,
        toggleContract
    }), [flatData, selectedContracts, toggleContract]);

    return (
        <div className="flex flex-col h-full bg-[#0f1729] overflow-hidden">
            {/* Original Header */}
            {/* Responsive Header */}
            <div className="bg-[#1a2240] border-b border-white/5 px-4 sm:px-6 py-3 sm:py-4 shrink-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 sm:gap-4">
                        <button
                            onClick={() => navigate(-1)}
                            className="p-1.5 sm:p-2 hover:bg-white/5 rounded-full text-slate-400 hover:text-white transition-all sm:mr-2"
                        >
                            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                        </button>
                        <div>
                            <h1 className="text-lg sm:text-2xl font-bold text-white tracking-tight">Contract Management</h1>
                            <p className="text-slate-400 text-[11px] sm:text-sm mt-0.5 sm:mt-1 hidden xs:block">Select contracts for Market Watch</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-slate-400 text-xs sm:text-sm font-medium bg-white/5 px-3 py-1.5 rounded-lg border border-white/5 sm:border-none">
                            Selected: <span className="font-bold text-green-400">{selectedContracts.size}</span> / <span className="sm:hidden">{allContracts.length}</span><span className="hidden sm:inline">{allContracts.length} available</span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Original Controls */}
            {/* Responsive Controls */}
            <div className="bg-[#141c30] border-b border-white/5 px-4 sm:px-6 py-2 sm:py-3 shrink-0">
                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 sm:gap-3">
                    <div className="flex-1 min-w-0">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search symbol..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-slate-700/30 border border-slate-600 text-white text-xs sm:text-sm pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 rounded placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <select
                            value={segmentFilter}
                            onChange={(e) => setSegmentFilter(e.target.value)}
                            className="flex-1 md:flex-none bg-[#1a2240] border border-slate-600 text-white text-[13px] sm:text-sm px-3 sm:px-4 py-2 sm:py-2.5 rounded focus:outline-none focus:border-blue-500"
                        >
                            <option value="MCX">MCX</option>
                            <option value="NSE">NSE</option>
                            <option value="NFO">NFO</option>
                            <option value="ALL">ALL</option>
                        </select>

                        <button onClick={selectAllVisible} className="flex-1 md:flex-none bg-blue-600 hover:bg-blue-500 text-white px-3 sm:px-5 py-2 sm:py-2.5 rounded text-[13px] sm:text-sm font-bold transition-all truncate">
                            All
                        </button>
                        <button onClick={deselectAllVisible} className="flex-1 md:flex-none bg-slate-700 hover:bg-slate-600 text-white px-3 sm:px-5 py-2 sm:py-2.5 rounded text-[13px] sm:text-sm font-bold transition-all truncate">
                            None
                        </button>
                    </div>
                </div>
            </div>

            {/* Original Message Bar */}
            {message && (
                <div className={`px-6 py-3 text-sm font-bold tracking-wide border-b transition-all ${message.type === 'success' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}>
                    {message.text}
                </div>
            )}

            {/* Virtualized List Area */}
            <div className="flex-1 overflow-hidden" ref={listViewportRef}>
                {loading ? (
                    <div className="flex items-center justify-center h-full">
                        <div className="text-center">
                            <Loader className="w-8 h-8 animate-spin text-blue-400 mx-auto mb-3" />
                            <p className="text-slate-400 font-medium">Loading contracts...</p>
                        </div>
                    </div>
                ) : flatData.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-slate-500 font-medium">
                        No contracts found matching your search
                    </div>
                ) : (
                    <List
                        rowComponent={ContractRow}
                        rowCount={flatData.length}
                        rowHeight={(i) => flatData[i].isHeader ? 74 : ROW_HEIGHT}
                        rowProps={rowProps}
                        defaultHeight={listHeight}
                        style={{ width: '100%', height: listHeight }}
                    />
                )}
            </div>

            {/* Original Footer Actions */}
            {/* Responsive Footer Actions */}
            <div className="bg-[#1a2240] border-t border-white/10 px-4 sm:px-6 py-3 sm:py-4 shrink-0 flex flex-row items-center gap-3 shadow-2xl">
                <button
                    onClick={handleReset}
                    disabled={loading || saving}
                    className="flex-1 flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white px-3 sm:px-6 py-2.5 sm:py-3 rounded-lg font-bold text-[13px] sm:text-sm transition-all"
                >
                    <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    Reset
                </button>
                <button
                    onClick={handleSave}
                    disabled={loading || saving}
                    className="flex-[1.5] flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white px-4 sm:px-10 py-2.5 sm:py-3 rounded-lg font-bold text-[13px] sm:text-sm transition-all shadow-lg shadow-green-500/20"
                >
                    {saving ? (
                        <>
                            <Loader className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                            <span>Saving...</span>
                        </>
                    ) : (
                        <>
                            <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            <span>Save Changes</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default ContractManagement;
