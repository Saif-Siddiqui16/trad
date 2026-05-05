import React, { useState } from 'react';

const ActivePositionsPage = () => {
    const [positionsData, setPositionsData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [totals, setTotals] = useState({ buy: 0, sell: 0, total: 0, net: 0, m2m: 0 });

    React.useEffect(() => {
        const fetchPositions = async () => {
            try {
                const { getActivePositions } = await import('../../services/api');
                const data = await getActivePositions();
                setPositionsData(data);

                const t = data.reduce((acc, pos) => ({
                    buy: acc.buy + (pos.type === 'BUY' ? pos.total_qty : 0),
                    sell: acc.sell + (pos.type === 'SELL' ? pos.total_qty : 0),
                    total: acc.total + pos.total_qty,
                    net: acc.net + (pos.type === 'BUY' ? pos.total_qty : -pos.total_qty),
                    m2m: acc.m2m + (pos.m2m || 0)
                }), { buy: 0, sell: 0, total: 0, net: 0, m2m: 0 });
                setTotals(t);
            } catch (err) {
                console.error('Fetch positions error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchPositions();
    }, []);

    return (
        <div className="main-content custom-scrollbar" style={{ overflowY: 'auto', height: '100%' }}>
            {/* Page Heading */}
            <div className="page-header-responsive">
                <div>
                    <h1 className="text-white text-xl md:text-2xl font-bold tracking-tight uppercase">ACTIVE POSITIONS</h1>
                    <p style={{ color: '#94a3b8', fontSize: '13px', marginTop: '4px' }}>Monitor your current open positions in real-time</p>
                </div>
            </div>

            {/* Table Section */}
            <div className="card-panel">
                <div className="card-panel-header">
                    <button className="btn-primary" style={{ background: '#ab47bc', minWidth: 'auto' }}>
                        SHOW EQUITY POSITIONS
                    </button>
                </div>

                <div className="card-panel-body" style={{ padding: 0 }}>
                    <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                        <table className="table-standard custom-table">
                            <thead>
                                <tr>
                                    <th>Scrip</th>
                                    <th style={{ textAlign: 'center' }}>Active Buy</th>
                                    <th style={{ textAlign: 'center' }}>Active Sell</th>
                                    <th style={{ textAlign: 'center' }}>Avg buy rate</th>
                                    <th style={{ textAlign: 'center' }}>Avg sell rate</th>
                                    <th style={{ textAlign: 'center' }}>Total</th>
                                    <th style={{ textAlign: 'center' }}>Net</th>
                                    <th style={{ textAlign: 'center' }}>M2m</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan="8" className="loading-overlay">Loading positions...</td></tr>
                                ) : positionsData.length > 0 ? (
                                    positionsData.map((pos, index) => {
                                        const avgBuyRate = pos.type === 'BUY' ? parseFloat(pos.avg_price || 0).toFixed(2) : '0.00';
                                        const avgSellRate = pos.type === 'SELL' ? parseFloat(pos.avg_price || 0).toFixed(2) : '0.00';
                                        const m2mValue = parseFloat(pos.m2m || 0).toFixed(2);

                                        return (
                                            <tr key={index}>
                                                <td>{pos.symbol}</td>
                                                <td style={{ textAlign: 'center' }}>{pos.type === 'BUY' ? pos.total_qty : 0}</td>
                                                <td style={{ textAlign: 'center' }}>{pos.type === 'SELL' ? pos.total_qty : 0}</td>
                                                <td style={{ textAlign: 'center' }}>{avgBuyRate}</td>
                                                <td style={{ textAlign: 'center' }}>{avgSellRate}</td>
                                                <td style={{ textAlign: 'center' }}>{pos.total_qty}</td>
                                                <td style={{ textAlign: 'center' }}>{pos.type === 'BUY' ? pos.total_qty : -pos.total_qty}</td>
                                                <td style={{ textAlign: 'center', fontWeight: 700, color: parseFloat(m2mValue) >= 0 ? '#22c55e' : '#ef4444' }}>
                                                    {m2mValue}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr><td colSpan="8" style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>No active positions.</td></tr>
                                )}
                                {/* Total Row */}
                                <tr style={{ background: 'rgba(255,255,255,0.03)', fontWeight: 700, fontStyle: 'italic', color: '#f1f5f9' }}>
                                    <td>Total</td>
                                    <td style={{ textAlign: 'center' }}>{totals.buy}</td>
                                    <td style={{ textAlign: 'center' }}>{totals.sell}</td>
                                    <td></td>
                                    <td></td>
                                    <td style={{ textAlign: 'center' }}>{totals.total}</td>
                                    <td style={{ textAlign: 'center' }}>{totals.net}</td>
                                    <td style={{ textAlign: 'center', color: totals.m2m >= 0 ? '#22c55e' : '#ef4444' }}>
                                        {totals.m2m.toFixed(2)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ActivePositionsPage;
