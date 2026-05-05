import React, { useState, useEffect } from 'react';
import { getGroupTrades } from '../../services/api';

const GroupTradesPage = () => {
    const [filters, setFilters] = useState({ id: '', scrip: '', segment: 'All', userId: '', buyRate: '', sellRate: '', lots: '', fromDate: '', toDate: '' });
    const [tradesData, setTradesData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchTrades(); }, []);

    const fetchTrades = async (params = {}) => {
        setLoading(true);
        try {
            const data = await getGroupTrades(params);
            setTradesData(data.map((t, index) => ({
                id: index + 1,
                scrip: t.symbol,
                type: t.type,
                market_type: t.market_type || 'MCX',
                lots: parseFloat(t.total_qty || 0).toFixed(2),
                avgPrice: parseFloat(t.avg_price || 0).toFixed(2),
                tradeCount: t.trade_count
            })));
        } catch (err) {
            console.error('Failed to fetch group trades:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const handleSearch = () => fetchTrades(filters);

    const handleReset = () => {
        setFilters({ id: '', scrip: '', segment: 'All', userId: '', buyRate: '', sellRate: '', lots: '', fromDate: '', toDate: '' });
        fetchTrades();
    };

    return (
        <div className="flex flex-col h-full bg-[#1a2035] space-y-4 md:space-y-8 overflow-y-auto px-3 sm:px-4 md:px-6 py-3 sm:py-4">
            {/* Filter Card */}
            <div className="bg-[#1f283e] p-4 sm:p-6 rounded-lg border border-white/10 shadow-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-6">
                    {/* Row 1 */}
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">Scrip</label>
                        <input
                            type="text"
                            name="scrip"
                            value={filters.scrip}
                            onChange={handleFilterChange}
                            placeholder="Search Symbol..."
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
                    <div>
                        <label className="text-slate-500 text-xs block mb-2">Market Type</label>
                        <select
                            name="segment"
                            value={filters.segment}
                            onChange={handleFilterChange}
                            className="bg-transparent w-full text-white text-sm py-2 outline-none border-b border-slate-600 focus:border-[#4CAF50] transition-colors appearance-none cursor-pointer"
                        >
                            <option value="All" className="bg-[#1f283e]">All</option>
                            <option value="NSE" className="bg-[#1f283e]">Equity</option>
                            <option value="MCX" className="bg-[#1f283e]">MCX</option>
                        </select>
                    </div>
                </div>
                <div className="flex gap-3 pt-4 sm:pt-0">
                    <button
                        onClick={handleSearch}
                        className="bg-[#4CAF50] hover:bg-[#43A047] text-white font-bold h-10 px-8 rounded uppercase tracking-wide text-xs transition-all shadow-md"
                    >
                        SEARCH
                    </button>
                    <button
                        onClick={handleReset}
                        className="bg-[#607d8b] hover:bg-[#546e7a] text-white font-bold h-10 px-8 rounded uppercase tracking-wide text-xs transition-all shadow-md"
                    >
                        RESET
                    </button>
                </div>
            </div>

            {/* Results Section */}
            <div className="bg-[#1f283e] rounded-lg border border-white/10 shadow-xl overflow-hidden">
                {/* Showing items count */}
                <div className="px-6 py-4 bg-[#1a2035] border-b border-white/10">
                    <span className="text-slate-400 text-sm">
                        {loading ? 'Loading...' : <>Summary of <b className="text-white">{tradesData.length}</b> Symbols.</>}
                    </span>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse custom-table">
                        <thead>
                            <tr className="text-white text-sm bg-[#1a2035] border-b border-white/10">
                                <th className="px-6 py-4 font-bold whitespace-nowrap">#</th>
                                <th className="px-6 py-4 font-bold whitespace-nowrap">Scrip</th>
                                <th className="px-6 py-4 font-bold whitespace-nowrap">Type</th>
                                <th className="px-6 py-4 font-bold whitespace-nowrap">Market Type</th>
                                <th className="px-6 py-4 font-bold whitespace-nowrap text-right">Total Lots</th>
                                <th className="px-6 py-4 font-bold whitespace-nowrap text-right">Avg Rate</th>
                                <th className="px-6 py-4 font-bold whitespace-nowrap text-right">No. of Trades</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm text-slate-300">
                            {tradesData.length > 0 ? (
                                tradesData.map((trade, idx) => (
                                    <tr key={idx} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-slate-500">{idx + 1}</td>
                                        <td className="px-6 py-4 text-[#00BCD4] whitespace-nowrap font-bold">{trade.scrip}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 rounded text-[10px] font-bold ${trade.type === 'BUY' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                                                {trade.type}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">{trade.market_type}</td>
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-right text-white">{trade.lots}</td>
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-right">{trade.avgPrice}</td>
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-right text-[#4CAF50] font-bold">{trade.tradeCount}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="7" className="px-6 py-12 text-center text-slate-500 italic uppercase text-xs tracking-widest">
                                        No active exposure found in your group.
                                    </td>
                                </tr>
                            )
                        }
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};


export default GroupTradesPage;
