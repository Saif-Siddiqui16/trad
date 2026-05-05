import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { getLiveM2M } from '../../services/api';

const LiveM2MDetailPage = ({ selectedClient, onBack, onClientClick }) => {
    const [subClients, setSubClients] = useState([]);
    const [backendStats, setBackendStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await getLiveM2M();
                const clients = response?.clients || [];
                const stats = response?.stats || {};
                
                setSubClients(clients.map(c => ({
                    ...c,
                    ledger: parseFloat(c.ledger || 0).toFixed(2),
                    m2m: parseFloat(c.m2m || 0).toFixed(2),
                    activePL: parseFloat(c.activePL || 0).toFixed(2),
                    margin: parseFloat(c.margin || 0).toFixed(2),
                    holding: '0',
                    trades: c.activeTrades || 0
                })));
                setBackendStats(stats);
            } catch (err) {
                console.error('Failed to fetch M2M detail:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
        const interval = setInterval(fetchData, 5000); // Auto refresh every 5s
        return () => clearInterval(interval);
    }, [selectedClient]);

    const StatCard = ({ title, data }) => (
        <div className="bg-[#1f283e] rounded-md shadow-2xl relative mt-10 mb-6 shrink-0">
            {/* Offset Header */}
            <div
                className="absolute -top-6 left-4 right-4 rounded-md shadow-[0_4px_20px_0_rgba(0,0,0,0.14),0_7px_10px_-5px_rgba(76,175,80,0.4)] px-6 py-4 z-10"
                style={{ background: 'linear-gradient(60deg, #288c6c, #4ea752)' }}
            >
                <h3 className="text-white text-base font-bold uppercase tracking-tight">{title}</h3>
            </div>

            {/* Card Body */}
            <div className="pt-12 px-6 pb-6">
                {data.map((item, index) => (
                    <div key={index}>
                        <div className="flex flex-col items-end py-4">
                            <span className="text-slate-400 text-sm font-normal mb-2 uppercase tracking-tighter">{item.label}</span>
                            <h3 className="text-white text-2xl font-black tracking-tight tabular-nums">
                                {item.value}
                            </h3>
                        </div>
                        {index < data.length - 1 && (
                            <hr className="border-white/10" />
                        )}
                    </div>
                ))}
            </div>
        </div>
    );

    const totals = subClients.reduce((acc, c) => ({
        ledger: acc.ledger + parseFloat(c.ledger),
        m2m: acc.m2m + parseFloat(c.m2m),
        activePL: acc.activePL + parseFloat(c.activePL),
        trades: acc.trades + parseInt(c.trades),
        margin: acc.margin + parseFloat(c.margin),
        holding: acc.holding + parseFloat(c.holding)
    }), { ledger: 0, m2m: 0, activePL: 0, trades: 0, margin: 0, holding: 0 });

    const getStat = (group, segment) => {
        if (!backendStats || !backendStats[group]) return '0.00';
        const val = backendStats[group][segment];
        if (val === undefined) return '0.00';
        return Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    return (
        <div className="flex flex-col h-full bg-[#1a2035] px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-6 sm:space-y-12 overflow-y-auto custom-scrollbar">

            {/* Broker Summary Header Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-[#1f283e] p-6 rounded-lg border border-white/5 shadow-xl transition-all hover:border-[#4caf50]/30 group">
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2 text-right group-hover:text-[#4caf50] transition-colors">Total Ledger</p>
                    <h3 className="text-white text-2xl font-black text-right tabular-nums">{totals.ledger.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                </div>
                <div className="bg-[#1f283e] p-6 rounded-lg border border-white/5 shadow-xl transition-all hover:border-[#4caf50]/30 group">
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2 text-right group-hover:text-[#4caf50] transition-colors">Total P/L</p>
                    <h3 className={`text-2xl font-black text-right tabular-nums ${totals.activePL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {totals.activePL.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </h3>
                </div>
                <div className="bg-[#1f283e] p-6 rounded-lg border border-white/5 shadow-xl transition-all hover:border-[#4caf50]/30 group">
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2 text-right group-hover:text-[#4caf50] transition-colors">Active Trades</p>
                    <h3 className="text-white text-2xl font-black text-right tabular-nums">{totals.trades}</h3>
                </div>
                <div className="bg-[#1f283e] p-6 rounded-lg border border-white/5 shadow-xl transition-all hover:border-[#4caf50]/30 group">
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2 text-right group-hover:text-[#4caf50] transition-colors">Total Margin</p>
                    <h3 className="text-white text-2xl font-black text-right tabular-nums">{totals.margin.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                </div>
            </div>

            <div className="relative">
                <div className="bg-[#1f283e] rounded-md shadow-2xl relative pt-12">
                    {/* Header Ribbon */}
                    <div
                        className="absolute -top-6 left-4 rounded-md shadow-[0_4px_20px_0_rgba(0,0,0,0.14),0_7px_10px_-5px_rgba(76,175,80,0.4)] px-6 sm:px-10 py-5 z-10 w-[calc(100%-32px)] flex items-center justify-between"
                        style={{ background: 'linear-gradient(60deg, #288c6c, #4ea752)' }}
                    >
                        <h2 className="text-white text-sm sm:text-lg font-bold tracking-tight uppercase">
                            Live M2M: {(selectedClient?.username || selectedClient?.id?.split(' : ')[1] || 'ALL CLIENTS').toUpperCase()}
                        </h2>
                        <button
                            onClick={onBack}
                            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-3 sm:px-4 py-1.5 rounded-md transition-all text-[10px] border border-white/20 uppercase font-black"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Back to Dashboard</span> <span className="sm:hidden">Back</span>
                        </button>
                    </div>

                    <div className="px-6 py-4 overflow-x-auto">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                            <thead className="border-b border-white/5">
                                <tr className="text-[#a0aec0] text-[11px] font-black uppercase tracking-widest leading-none">
                                    <th className="px-4 py-6">Username</th>
                                    <th className="px-4 py-6">Ledger</th>
                                    <th className="px-4 py-6">M2M</th>
                                    <th className="px-4 py-6">Profit/Loss</th>
                                    <th className="px-4 py-6">Trades</th>
                                    <th className="px-4 py-6">Margin</th>
                                    <th className="px-4 py-6">Holding</th>
                                </tr>
                            </thead>
                            <tbody className="text-[13px] font-medium text-slate-300">
                                {loading ? (
                                    <tr><td colSpan="7" className="px-4 py-10 text-center text-slate-500 animate-pulse uppercase font-black text-xs">Fetching Live Data...</td></tr>
                                ) : subClients.length === 0 ? (
                                    <tr><td colSpan="7" className="px-4 py-10 text-center text-slate-500 uppercase font-black text-xs">No active positions tracked.</td></tr>
                                ) : null}
                                {subClients.map((client, index) => (
                                    <tr key={index} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                                        <td
                                            className="px-4 py-4 text-[#4caf50] font-black group-hover:underline cursor-pointer uppercase"
                                            onClick={() => onClientClick && onClientClick({ id: client.id })}
                                        >
                                            {client.username || client.id}
                                        </td>
                                        <td className="px-4 py-4 tabular-nums">{client.ledger}</td>
                                        <td className="px-4 py-4 tabular-nums text-slate-400">{client.m2m}</td>
                                        <td className={`px-4 py-4 font-black tabular-nums ${parseFloat(client.activePL) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                            {parseFloat(client.activePL) > 0 ? '+' : ''}{client.activePL}
                                        </td>
                                        <td className="px-4 py-4 text-center">{client.trades}</td>
                                        <td className="px-4 py-4 tabular-nums">{client.margin}</td>
                                        <td className="px-4 py-4 tabular-nums text-slate-600">{client.holding}</td>
                                    </tr>
                                ))}
                                {/* Total Row */}
                                <tr className="bg-black/20 font-black text-white uppercase text-[12px] tracking-widest border-t-2 border-white/10">
                                    <td className="px-4 py-6">TOTALS</td>
                                    <td className="px-4 py-6 tabular-nums">{totals.ledger.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                    <td className="px-4 py-6 tabular-nums">{totals.m2m.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                    <td className={`px-4 py-6 tabular-nums ${totals.activePL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                        {totals.activePL > 0 ? '+' : ''}{totals.activePL.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </td>
                                    <td className="px-4 py-6 text-center">{totals.trades}</td>
                                    <td className="px-4 py-6 tabular-nums">{totals.margin.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                    <td className="px-4 py-6 tabular-nums">{totals.holding.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* SEGMENT ROWS - ONLY IF STATS AVAILABLE */}
            {backendStats && (
                <div className="space-y-12 pb-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        <StatCard
                            title="Buy Turnover"
                            data={[
                                { label: "Mcx", value: `₹${getStat('buyTurnover', 'mcx')}` },
                                { label: "NSE Futures", value: `₹${getStat('buyTurnover', 'nse')}` },
                                { label: "Options", value: `₹${getStat('buyTurnover', 'options')}` },
                                { label: "International", value: `₹${(Number(getStat('buyTurnover', 'comex')) + Number(getStat('buyTurnover', 'forex')) + Number(getStat('buyTurnover', 'crypto'))).toFixed(2)}` },
                            ]}
                        />
                        <StatCard
                            title="Sell Turnover"
                            data={[
                                { label: "Mcx", value: `₹${getStat('sellTurnover', 'mcx')}` },
                                { label: "NSE Futures", value: `₹${getStat('sellTurnover', 'nse')}` },
                                { label: "Options", value: `₹${getStat('sellTurnover', 'options')}` },
                                { label: "International", value: `₹${(Number(getStat('sellTurnover', 'comex')) + Number(getStat('sellTurnover', 'forex')) + Number(getStat('sellTurnover', 'crypto'))).toFixed(2)}` },
                            ]}
                        />
                        <StatCard
                            title="Total Turnover"
                            data={[
                                { label: "Mcx", value: `₹${getStat('totalTurnover', 'mcx')}` },
                                { label: "NSE Futures", value: `₹${getStat('totalTurnover', 'nse')}` },
                                { label: "Options", value: `₹${getStat('totalTurnover', 'options')}` },
                                { label: "International", value: `₹${(Number(getStat('totalTurnover', 'comex')) + Number(getStat('totalTurnover', 'forex')) + Number(getStat('totalTurnover', 'crypto'))).toFixed(2)}` },
                            ]}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                         <StatCard
                            title="Segment P/L"
                            data={[
                                { label: "Mcx", value: `₹${getStat('profitLoss', 'mcx')}` },
                                { label: "NSE Futures", value: `₹${getStat('profitLoss', 'nse')}` },
                                { label: "Options", value: `₹${getStat('profitLoss', 'options')}` },
                                { label: "International", value: `₹${(Number(getStat('profitLoss', 'comex')) + Number(getStat('profitLoss', 'forex')) + Number(getStat('profitLoss', 'crypto'))).toFixed(2)}` },
                            ]}
                        />
                        <StatCard
                            title="Active Flows"
                            data={[
                                { label: "Mcx", value: `${backendStats.activeBuy.mcx} Buy / ${backendStats.activeSell.mcx} Sell` },
                                { label: "NSE Futures", value: `${backendStats.activeBuy.nse} Buy / ${backendStats.activeSell.nse} Sell` },
                                { label: "Options", value: `${backendStats.activeBuy.options} Buy / ${backendStats.activeSell.options} Sell` },
                            ]}
                        />
                        <StatCard
                            title="Brokerage"
                            data={[
                                { label: "Mcx", value: `₹${getStat('brokerage', 'mcx')}` },
                                { label: "NSE Future", value: `₹${getStat('brokerage', 'nse')}` },
                                { label: "Options", value: `₹${getStat('brokerage', 'options')}` },
                            ]}
                        />
                    </div>
                </div>
            )}

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 0px;
                }
            `}</style>
        </div>
    );
};

export default LiveM2MDetailPage;
