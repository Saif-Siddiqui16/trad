import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, SquarePen, Trash2, X } from 'lucide-react';
import { getTrades, deleteTrade, closeTrade } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useMarketData } from '../../context/MarketDataContext';
import { displaySymbol } from '../../utils/marketUtils';
import TradeDetailPage from './TradeDetailPage';

const TradesPage = ({ onCreateClick, onNavigate }) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [trades, setTrades] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTrades, setSelectedTrades] = useState([]);
    const [activeTradeId, setActiveTradeId] = useState(null);
    const [deleteModal, setDeleteModal] = useState({ show: false, trade: null });
    const [deleting, setDeleting] = useState(false);
    const { watchlistRows, cryptoData, forexData } = useMarketData();

    const [filters, setFilters] = useState({
        fromDate: '', toDate: '', id: '', scrip: '', segment: 'All',
        userId: '', buyRate: '', sellRate: '', lots: ''
    });

    useEffect(() => {
        fetchTrades();
        const interval = setInterval(() => {
            // Only fetch if not already loading a previous request to avoid stacking
            fetchTrades(false); 
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    const fetchTrades = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const data = await getTrades({}); // Fetch all trades (Pending + Executed)
            setTrades(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('Failed to fetch trades:', err);
        } finally {
            setLoading(false);
        }
    };

    // Filter logic
    const filteredTrades = trades.filter(t => {
        if (filters.id && !t.id.toString().includes(filters.id)) return false;
        if (filters.scrip && !t.symbol?.toLowerCase().includes(filters.scrip.toLowerCase())) return false;
        if (filters.segment !== 'All') {
            const symbol = (t.symbol || t.scrip || '').toUpperCase();
            const marketType = (t.market_type || '').toUpperCase();
            
            if (filters.segment === 'MCX') {
                const mcx = ['GOLD','GOLDM','SILVER','SILVERM','CRUDEOIL','COPPER','NICKEL','ZINC','LEAD','ALUMINIUM','NATURALGAS'];
                const isMcx = mcx.some(s => symbol.includes(s)) || marketType === 'MCX';
                if (!isMcx) return false;
            } else if (filters.segment === 'NSE') {
                const mcxExcl = ['GOLD','GOLDM','SILVER','SILVERM','CRUDEOIL','COPPER','NICKEL','ZINC','LEAD','ALUMINIUM','NATURALGAS'];
                const isMcx = mcxExcl.some(s => symbol.includes(s)) || marketType === 'MCX';
                if (isMcx || marketType === 'CRYPTO' || marketType === 'FOREX') return false;
            } else if (filters.segment === 'CRYPTO') {
                if (marketType !== 'CRYPTO' && !symbol.startsWith('CRYPTO:')) return false;
            } else if (filters.segment === 'FOREX') {
                if (marketType !== 'FOREX' && !symbol.startsWith('FOREX:')) return false;
            }
        }
        if (filters.userId && !(t.username || '').toLowerCase().includes(filters.userId.toLowerCase()) && !t.user_id?.toString().includes(filters.userId)) return false;

        // Date range filter
        if (filters.fromDate || filters.toDate) {
            const tradeDate = new Date(t.entry_time).toISOString().split('T')[0];
            if (filters.fromDate && tradeDate < filters.fromDate) return false;
            if (filters.toDate && tradeDate > filters.toDate) return false;
        }

        return true;
    });

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const handleReset = () => {
        setFilters({ fromDate: '', toDate: '', id: '', scrip: '', segment: 'All', userId: '', buyRate: '', sellRate: '', lots: '' });
    };

    const handleSearch = () => {
        // Filters are applied in real-time via filteredTrades
        // This just provides visual feedback that search was triggered
        console.log('Search applied with filters:', filters);
    };

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await deleteTrade(deleteModal.trade.id);
            setDeleteModal({ show: false, trade: null });
            fetchTrades();
        } catch (err) {
            alert(err?.response?.data?.message || err?.message || 'Failed to delete');
        } finally {
            setDeleting(false);
        }
    };

    const handleCloseTrades = async () => {
        if (selectedTrades.length === 0) return;
        if (!window.confirm(`Close ${selectedTrades.length} trade(s)?`)) return;
        try {
            await Promise.all(selectedTrades.map(id => closeTrade(id, {})));
            setSelectedTrades([]);
            fetchTrades();
        } catch (err) {
            alert(err?.response?.data?.message || err?.message || 'Failed to close trades');
        }
    };

    const handleSelectAll = (e) => {
        setSelectedTrades(e.target.checked ? filteredTrades.map(t => t.id) : []);
    };

    const handleExport = () => {
        if (filteredTrades.length === 0) return alert('No trades to export');
        const headers = ['ID', 'Scrip', 'Type', 'Username', 'Buy Rate', 'Sell Rate', 'Lots', 'Status', 'Entry Time'];
        const csvContent = [
            headers.join(','),
            ...filteredTrades.map(t => [
                t.id, t.symbol, t.type, t.username,
                t.type === 'BUY' ? t.entry_price : (t.exit_price || ''),
                t.type === 'SELL' ? t.entry_price : (t.exit_price || ''),
                t.qty, t.status, t.entry_time
            ].join(','))
        ].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'trades_export.csv';
        link.click();
    };

    const fmtTime = (t) => {
        if (!t) return '-';
        try { return new Date(t).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }); }
        catch { return t; }
    };

    return (
        <div className="flex flex-col min-h-full bg-[#1a2035] space-y-4 md:space-y-8 pb-10">

            {/* Top Actions Bar */}
            <div className="flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-4 px-3 sm:px-4 md:px-6 pt-4 flex-wrap">
                {!user?.isSubBroker && (
                    <button
                        onClick={onCreateClick || (() => {})}
                        className="text-white font-bold py-3.5 px-8 rounded uppercase tracking-wide text-[11px] transition-all shadow-[0_4px_10px_rgba(76,175,80,0.3)] hover:shadow-[0_4px_20px_rgba(76,175,80,0.5)] active:scale-95 w-full sm:w-auto"
                        style={{ background: 'linear-gradient(60deg, #288c6c, #4ea752)' }}
                    >
                        CREATE TRADES
                    </button>
                )}

                <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
                    <div className="flex flex-row gap-2 flex-1 sm:flex-none">
                        <input type="date" name="fromDate" value={filters.fromDate} onChange={handleFilterChange}
                            placeholder="From Date" className="bg-transparent text-slate-200 text-xs py-3 px-3 rounded outline-none border border-slate-600 focus:border-green-400 cursor-pointer w-[140px] transition-colors" />
                        <input type="date" name="toDate" value={filters.toDate} onChange={handleFilterChange}
                            placeholder="To Date" className="bg-transparent text-slate-200 text-xs py-3 px-3 rounded outline-none border border-slate-600 focus:border-green-400 cursor-pointer w-[140px] transition-colors" />
                    </div>
                    <button onClick={handleExport}
                        className="bg-[#00BCD4] hover:bg-[#00ACC1] text-white font-bold py-3.5 px-8 rounded uppercase tracking-wide text-[11px] transition-all shadow-lg flex items-center justify-center gap-2 w-full sm:w-auto">
                        <Download className="w-4 h-4" /> EXPORT
                    </button>
                </div>
            </div>

            {/* Filter Card */}
            <div className="bg-[#1f283e] p-6 rounded-lg border border-white/10 shadow-xl mx-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">ID</label>
                        <input type="text" name="id" value={filters.id} onChange={handleFilterChange}
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors" />
                    </div>
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">Scrip</label>
                        <input type="text" name="scrip" value={filters.scrip} onChange={handleFilterChange}
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors" />
                    </div>
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">Segment</label>
                        <select name="segment" value={filters.segment} onChange={handleFilterChange}
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors appearance-none cursor-pointer">
                            <option value="All" className="bg-[#1f283e]">All</option>
                            <option value="NSE" className="bg-[#1f283e]">Equity</option>
                            <option value="MCX" className="bg-[#1f283e]">MCX</option>
                            <option value="CRYPTO" className="bg-[#1f283e]">Crypto</option>
                            <option value="FOREX" className="bg-[#1f283e]">Forex</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">Username</label>
                        <input type="text" name="userId" value={filters.userId} onChange={handleFilterChange}
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors" />
                    </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                    <button onClick={handleSearch} className="text-white font-bold py-3 md:py-2.5 px-10 rounded uppercase tracking-wide text-xs transition-all shadow-[0_4px_10px_rgba(76,175,80,0.3)] hover:shadow-[0_4px_20px_rgba(76,175,80,0.5)] active:scale-95 flex-1 md:flex-none"
                        style={{ background: 'linear-gradient(60deg, #288c6c, #4ea752)' }}>SEARCH</button>
                    <button onClick={handleReset} className="bg-[#607d8b] hover:bg-[#546e7a] text-white font-bold py-3 md:py-2.5 px-10 rounded uppercase tracking-wide text-xs transition-all shadow-md flex-1 md:flex-none">RESET</button>
                </div>
            </div>

            {/* Results */}
            <div className="bg-[#1f283e] rounded-lg border border-white/10 shadow-xl mx-2 sm:mx-6 mb-10">
                <div className="px-6 py-4 bg-[#1a2035] border-b border-white/10">
                    <span className="text-slate-400 text-sm">
                        Showing <b className="text-white">{filteredTrades.length}</b> of <b className="text-white">{trades.length}</b> items.
                    </span>
                </div>

                <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                    <table className="w-full text-left border-collapse whitespace-nowrap custom-table" style={{ minWidth: '900px' }}>
                        <thead>
                            <tr className="text-white text-sm bg-[#1a2035] border-b border-white/10">
                                <th className="px-4 py-4 w-12">
                                    <input type="checkbox" onChange={handleSelectAll}
                                        checked={filteredTrades.length > 0 && selectedTrades.length === filteredTrades.length}
                                        className="w-4 h-4 rounded accent-[#2196F3] cursor-pointer" />
                                </th>
                                <th className="px-4 py-4 font-bold">Actions</th>
                                <th className="px-4 py-4 font-bold">ID</th>
                                <th className="px-4 py-4 font-bold">Type</th>
                                <th className="px-4 py-4 font-bold">Scrip</th>
                                <th className="px-4 py-4 font-bold">Username</th>
                                <th className="px-4 py-4 font-bold">Buy Rate</th>
                                <th className="px-4 py-4 font-bold">Sell Rate</th>
                                <th className="px-4 py-4 font-bold">Lots</th>
                                <th className="px-4 py-4 font-bold">Status</th>
                                <th className="px-4 py-4 font-bold">Entry Time</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm text-slate-300">
                            {filteredTrades.length > 0 ? filteredTrades.map((t) => (
                                <tr key={t.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                    <td className="px-4 py-4">
                                        <input type="checkbox" checked={selectedTrades.includes(t.id)}
                                            onChange={() => setSelectedTrades(prev => prev.includes(t.id) ? prev.filter(x => x !== t.id) : [...prev, t.id])}
                                            className="w-4 h-4 rounded accent-[#2196F3] cursor-pointer" />
                                    </td>
                                    <td className="px-4 py-4">
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => navigate(`/trades/edit/${t.id}`)} className="text-white hover:text-blue-400 transition-colors" title="Edit">
                                                <SquarePen className="w-[15px] h-[15px]" />
                                            </button>
                                            <button onClick={() => setDeleteModal({ show: true, trade: t })} className="text-white hover:text-red-400 transition-colors" title="Delete">
                                                <Trash2 className="w-[15px] h-[15px]" />
                                            </button>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-white font-bold">{t.id}</td>
                                    <td className="px-4 py-4">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${t.type === 'BUY' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                            {t.type}
                                        </span>
                                    </td>
                                    <td className="px-4 py-4 text-[#00BCD4] font-bold">
                                        {(() => {
                                            const allScrips = [...(watchlistRows || []), ...(cryptoData || []), ...(forexData || [])];
                                            const tradeSymUpper = (t.symbol || '').toUpperCase();
                                            const scrip = allScrips.find(s => {
                                                const ds = displaySymbol(s).toUpperCase();
                                                const rs = (s.symbol || '').toUpperCase();
                                                const ts = rs.split(':').pop();
                                                return ds === tradeSymUpper || rs === tradeSymUpper || ts === tradeSymUpper;
                                            });
                                            return scrip ? displaySymbol(scrip) : t.symbol;
                                        })()}
                                    </td>

                                    <td className="px-4 py-4">{t.username}</td>
                                    <td className="px-4 py-4 font-mono text-green-400">{t.type === 'BUY' ? parseFloat(t.entry_price || 0).toFixed(2) : (t.exit_price ? parseFloat(t.exit_price).toFixed(2) : '-')}</td>
                                    <td className="px-4 py-4 font-mono text-red-400">{t.type === 'SELL' ? parseFloat(t.entry_price || 0).toFixed(2) : (t.exit_price ? parseFloat(t.exit_price).toFixed(2) : '-')}</td>
                                    <td className="px-4 py-4 font-bold">{t.qty}</td>
                                    <td className="px-4 py-4">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                            t.status === 'OPEN' && t.is_pending ? 'bg-amber-500/20 text-amber-400' :
                                            t.status === 'OPEN' ? 'bg-blue-500/20 text-blue-400' :
                                            t.status === 'CLOSED' ? 'bg-green-500/20 text-green-400' :
                                            t.status === 'CANCELLED' ? 'bg-orange-500/20 text-orange-400' :
                                            t.status === 'DELETED' ? 'bg-red-500/20 text-red-400' :
                                            'bg-slate-500/20 text-slate-400'
                                        }`}>{t.is_pending && t.status === 'OPEN' ? 'PENDING' : t.status}</span>
                                    </td>
                                    <td className="px-4 py-4 text-xs whitespace-nowrap">{fmtTime(t.entry_time)}</td>
                                </tr>
                            )) : (
                                <tr><td colSpan="11" className="px-6 py-8 text-center text-slate-500">No trades found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Close Trades Button */}
                <div className="px-6 py-4 bg-[#1a2035] border-t border-white/10">
                    <button onClick={handleCloseTrades} disabled={selectedTrades.length === 0}
                        className={`bg-[#9C27B0] hover:bg-[#8E24AA] text-white font-bold py-3 px-8 rounded uppercase tracking-wide text-xs transition-all shadow-lg ${selectedTrades.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        CLOSE TRADES ({selectedTrades.length})
                    </button>
                </div>
            </div>

            {/* Delete Confirm Modal */}
            {deleteModal.show && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#1e253a] border border-white/10 rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
                        <div className="flex justify-between items-center p-4 border-b border-white/5">
                            <h3 className="text-white font-bold text-lg">Delete Trade</h3>
                            <button onClick={() => setDeleteModal({ show: false, trade: null })} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-6 text-center">
                            <div className="bg-red-500/10 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-7 h-7 text-red-500" />
                            </div>
                            <p className="text-slate-300 text-sm mb-1">
                                Delete trade <span className="text-white font-bold">#{deleteModal.trade?.id}</span> — {deleteModal.trade?.type} {deleteModal.trade?.symbol} x{deleteModal.trade?.qty}?
                            </p>
                            <p className="text-slate-500 text-xs mt-2">Margin will be refunded to user balance.</p>
                        </div>
                        <div className="flex p-4 gap-3 bg-black/20">
                            <button onClick={() => setDeleteModal({ show: false, trade: null })} className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold transition-all">NO, KEEP IT</button>
                            <button onClick={handleDelete} disabled={deleting} className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold transition-all shadow-lg disabled:opacity-50">
                                {deleting ? 'DELETING...' : 'YES, DELETE'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default TradesPage;
