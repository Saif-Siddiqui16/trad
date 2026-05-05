import React, { useState, useEffect } from 'react';
import SegmentDashboard from '../../components/dashboard/SegmentDashboard';
import * as api from '../../services/api';

const LiveM2MPage = ({ onNavigate, user }) => {
  const isClient = user?.role === 'TRADER';
  const [clients, setClients] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchM2M();
    const interval = setInterval(fetchM2M, 10000); // Update every 10s
    return () => clearInterval(interval);
  }, [isClient]);

  const fetchM2M = async () => {
    try {
      const data = await api.getLiveM2M();
      setClients(data.clients || []);
      setStats(data.stats || null);
    } catch (err) {
      console.error('Failed to fetch live M2M:', err);
    } finally {
      setLoading(false);
    }
  };

  if (isClient) {
    const segmentLower = (user?.segment || 'MCX').toLowerCase();
    const clientBrokerage = stats?.brokerage?.[segmentLower] || "0.00";
    const clientPL = stats?.profitLoss?.[segmentLower] || "0.00";

    return (
      <div className="flex flex-col h-full bg-[#1a2035] px-2 sm:px-3 md:px-4 py-2 sm:py-3 md:py-4 space-y-6 sm:space-y-12 overflow-y-auto custom-scrollbar pb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">Live Market Dashboard</h1>
            <p className="text-slate-400 text-xs sm:text-sm font-bold uppercase tracking-widest mt-1">Hello, {user?.username} – Segment: {user?.segment}</p>
          </div>
        </div>

        {/* Client Portfolio Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <StatCard
            title="Brokerage Summary"
            data={[
              { label: `${user?.segment} Brokerage`, value: clientBrokerage },
              { label: "Total Brokerage", value: Object.values(stats?.brokerage || {}).reduce((acc, val) => acc + parseFloat(val.replace(/[^\d.-]/g, '') || 0), 0).toFixed(2) }
            ]}
          />
          <StatCard
            title="Profit / Loss"
            data={[
              { label: `${user?.segment} P/L`, value: clientPL },
              { label: "Net P/L (Total)", value: Object.values(stats?.profitLoss || {}).reduce((acc, val) => acc + parseFloat(val.replace(/[^\d.-]/g, '') || 0), 0).toFixed(2) }
            ]}
          />
        </div>

        <SegmentDashboard segment={user?.segment} userName={user?.username} />
      </div>
    );
  }

  const StatCard = ({ title, data }) => (
    <div className="bg-[#1f283e] rounded-md shadow-2xl relative mt-10 mb-6 flex flex-col h-full border border-white/5">
      {/* Offset Header */}
      <div
        className="absolute -top-6 left-4 right-4 rounded-md shadow-[0_4px_20px_0_rgba(0,0,0,0.14),0_7px_10px_-5px_rgba(76,175,80,0.4)] px-6 py-4 z-10"
        style={{ background: 'linear-gradient(60deg, #288c6c, #4ea752)' }}
      >
        <h3 className="text-white text-base font-bold uppercase tracking-tight">{title}</h3>
      </div>

      {/* Card Body */}
      <div className="pt-12 px-6 pb-4 flex-1 flex flex-col justify-evenly">
        {data.map((item, index) => (
          <div key={index}>
            <div className="flex justify-between items-center py-4">
              <span className="text-slate-400 text-sm font-bold uppercase tracking-wide">{item.label}</span>
              <h3 className="text-white text-xl font-bold tracking-tight">
                {item.value?.split(' ')[0] || "0.00"}{' '}
                {item.value?.includes('Lakhs') && (
                  <span className="text-xs font-normal text-slate-300 ml-1">Lakhs</span>
                )}
              </h3>
            </div>
            {index < data.length - 1 && (
              <hr className="border-white/5" />
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-[#1a2035] px-2 sm:px-3 md:px-4 py-2 sm:py-3 md:py-4 space-y-6 sm:space-y-12 overflow-y-auto custom-scrollbar">

      {/* 1. Live M2M Table Section */}
      <div className="relative mt-4">
        <div className="bg-[#1f283e] rounded-md shadow-2xl relative pt-12">
          {/* Table Offset Header */}
          <div
            className="absolute -top-6 left-4 rounded-md shadow-[0_4px_20px_0_rgba(0,0,0,0.14),0_7px_10px_-5px_rgba(76,175,80,0.4)] px-4 sm:px-6 md:px-10 py-3 sm:py-4 md:py-5 z-10 w-[calc(100%-32px)]"
            style={{ background: 'linear-gradient(60deg, #288c6c, #4ea752)' }}
          >
            <h2 className="text-white text-base font-bold uppercase tracking-tight">
              Live M2M under: {user?.username}
            </h2>
          </div>

          <div className="px-6 py-4 overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead className="border-b border-white/5">
                <tr className="text-white text-[12px] font-normal uppercase tracking-widest">
                  <th className="px-4 py-4">Username</th>
                  <th className="px-4 py-4">Active Profit/Loss</th>
                  <th className="px-4 py-4">Active Trades</th>
                  <th className="px-4 py-4">Margin Used</th>
                </tr>
              </thead>
              <tbody className="text-[13px] text-slate-300">
                {loading ? (
                  <tr><td colSpan="4" className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
                ) : clients.length === 0 ? (
                  <tr><td colSpan="4" className="px-4 py-8 text-center text-slate-500">No active traders</td></tr>
                ) : clients.map((client, index) => (
                  <tr key={client.id || index} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3">
                      <button
                        onClick={() => onNavigate('live-m2m-detail', client)}
                        className="inline-block px-4 py-1 rounded-full text-[11px] font-bold text-white shadow-[0_4px_10px_rgba(76,175,80,0.4)] hover:shadow-[0_4px_20px_rgba(76,175,80,0.6)] transition-all cursor-pointer border border-white/10"
                        style={{ background: 'linear-gradient(60deg, #288c6c, #4ea752)' }}
                      >
                        {client.username}
                      </button>
                    </td>
                    <td className={`px-4 py-4 font-bold ${parseFloat(client.activePL) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {parseFloat(client.activePL || 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-4">{client.activeTrades || 0}</td>
                    <td className="px-4 py-4">{parseFloat(client.margin || 0).toFixed(2)}</td>
                  </tr>
                ))}
                {!loading && clients.length > 0 && (
                  <tr className="bg-black/10 font-bold text-white uppercase text-[11px] tracking-widest">
                    <td className="px-4 py-4">Total</td>
                    <td className={`px-4 py-4 ${clients.reduce((s, c) => s + parseFloat(c.activePL || 0), 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {clients.reduce((s, c) => s + parseFloat(c.activePL || 0), 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-4">{clients.reduce((s, c) => s + parseInt(c.activeTrades || 0), 0)}</td>
                    <td className="px-4 py-4">{clients.reduce((s, c) => s + parseFloat(c.margin || 0), 0).toFixed(2)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 2. Turnover Rows - Full Width Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        <StatCard
          title="Buy Turnover"
          data={[
            { label: "Mcx", value: stats?.buyTurnover?.mcx || "0.00 Lakhs" },
            { label: "NSE Futures", value: stats?.buyTurnover?.nse || "0.00 Lakhs" },
            { label: "Options", value: stats?.buyTurnover?.options || "0.00 Lakhs" },
            { label: "COMEX", value: stats?.buyTurnover?.comex || "0.00 Lakhs" },
            { label: "FOREX", value: stats?.buyTurnover?.forex || "0.00 Lakhs" },
            { label: "CRYPTO", value: stats?.buyTurnover?.crypto || "0.00 Lakhs" },
          ]}
        />
        <StatCard
          title="Sell Turnover"
          data={[
            { label: "Mcx", value: stats?.sellTurnover?.mcx || "0.00 Lakhs" },
            { label: "NSE Future", value: stats?.sellTurnover?.nse || "0.00 Lakhs" },
            { label: "Options", value: stats?.sellTurnover?.options || "0.00 Lakhs" },
            { label: "COMEX", value: stats?.sellTurnover?.comex || "0.00 Lakhs" },
            { label: "FOREX", value: stats?.sellTurnover?.forex || "0.00 Lakhs" },
            { label: "CRYPTO", value: stats?.sellTurnover?.crypto || "0.00 Lakhs" },
          ]}
        />
        <StatCard
          title="Total Turnover"
          data={[
            { label: "Mcx", value: stats?.totalTurnover?.mcx || "0.00 Lakhs" },
            { label: "NSE Future", value: stats?.totalTurnover?.nse || "0.00 Lakhs" },
            { label: "Options", value: stats?.totalTurnover?.options || "0.00 Lakhs" },
            { label: "COMEX", value: stats?.totalTurnover?.comex || "0.00 Lakhs" },
            { label: "FOREX", value: stats?.totalTurnover?.forex || "0.00 Lakhs" },
            { label: "CRYPTO", value: stats?.totalTurnover?.crypto || "0.00 Lakhs" },
          ]}
        />
      </div>

      {/* 3. Status Rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 pb-10">
        <StatCard
          title="Active Users"
          data={[
            { label: "Mcx", value: stats?.activeUsers?.mcx || "0" },
            { label: "NSE Future", value: stats?.activeUsers?.nse || "0" },
            { label: "Options", value: stats?.activeUsers?.options || "0" },
            { label: "COMEX", value: stats?.activeUsers?.comex || "0" },
            { label: "FOREX", value: stats?.activeUsers?.forex || "0" },
            { label: "CRYPTO", value: stats?.activeUsers?.crypto || "0" },
          ]}
        />
        <StatCard
          title="Profit / Loss"
          data={[
            { label: "Mcx", value: stats?.profitLoss?.mcx || "0.00" },
            { label: "NSE Future", value: stats?.profitLoss?.nse || "0.00" },
            { label: "Options", value: stats?.profitLoss?.options || "0.00" },
            { label: "COMEX", value: stats?.profitLoss?.comex || "0.00" },
            { label: "FOREX", value: stats?.profitLoss?.forex || "0.00" },
            { label: "CRYPTO", value: stats?.profitLoss?.crypto || "0.00" },
          ]}
        />
        <StatCard
          title="Brokerage"
          data={[
            { label: "Mcx", value: stats?.brokerage?.mcx || "0.00" },
            { label: "NSE Future", value: stats?.brokerage?.nse || "0.00" },
            { label: "Options", value: stats?.brokerage?.options || "0.00" },
            { label: "COMEX", value: stats?.brokerage?.comex || "0.00" },
            { label: "FOREX", value: stats?.brokerage?.forex || "0.00" },
            { label: "CRYPTO", value: stats?.brokerage?.crypto || "0.00" },
          ]}
        />
      </div>

      {/* 4. Active Positions Rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-10">
        <StatCard
          title="Active Buy"
          data={[
            { label: "Mcx", value: stats?.activeBuy?.mcx?.toString() || "0" },
            { label: "NSE Future", value: stats?.activeBuy?.nse?.toString() || "0" },
            { label: "Options", value: stats?.activeBuy?.options?.toString() || "0" },
            { label: "COMEX", value: stats?.activeBuy?.comex?.toString() || "0" },
            { label: "FOREX", value: stats?.activeBuy?.forex?.toString() || "0" },
            { label: "CRYPTO", value: stats?.activeBuy?.crypto?.toString() || "0" },
          ]}
        />
        <StatCard
          title="Active Sell"
          data={[
            { label: "Mcx", value: stats?.activeSell?.mcx?.toString() || "0" },
            { label: "NSE Future", value: stats?.activeSell?.nse?.toString() || "0" },
            { label: "Options", value: stats?.activeSell?.options?.toString() || "0" },
            { label: "COMEX", value: stats?.activeSell?.comex?.toString() || "0" },
            { label: "FOREX", value: stats?.activeSell?.forex?.toString() || "0" },
            { label: "CRYPTO", value: stats?.activeSell?.crypto?.toString() || "0" },
          ]}
        />
      </div>

    </div>
  );
};

export default LiveM2MPage;
