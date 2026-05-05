import React, { useState, useEffect } from 'react';
import { getHierarchyAccounts } from '../../services/api';

const BrokerAccountsPage = () => {
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [tableData, setTableData] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchData({ roleFilter: 'BROKER' });
    }, []);

    const fetchData = async (params = {}) => {
        setLoading(true);
        try {
            const data = await getHierarchyAccounts(params);
            setTableData(data || []);
        } catch (err) {
            console.error('Failed to fetch broker accounts:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCalculate = (e) => {
        e.preventDefault();
        fetchData({ fromDate, toDate, roleFilter: 'BROKER' });
    };

    const handleResetFilter = () => {
        setFromDate('');
        setToDate('');
        fetchData({ roleFilter: 'BROKER' });
    };

    return (
        <div className="main-content custom-scrollbar" style={{ overflowY: 'auto', height: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* Filter Section */}
            <div className="custom-filter" style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
                <div className="flex gap-2">
                    <input
                        type="date"
                        placeholder="From Date"
                        value={fromDate}
                        onChange={e => setFromDate(e.target.value)}
                        className="px-4 py-2 bg-transparent text-slate-200 text-sm focus:outline-none border border-slate-600 focus:border-green-400 rounded min-w-[140px] transition-colors"
                    />
                    <input
                        type="date"
                        placeholder="To Date"
                        value={toDate}
                        onChange={e => setToDate(e.target.value)}
                        className="px-4 py-2 bg-transparent text-slate-200 text-sm focus:outline-none border border-slate-600 focus:border-green-400 rounded min-w-[140px] transition-colors"
                    />
                </div>
                <button
                    onClick={handleCalculate}
                    className="btn-primary btn-success-gradient"
                >
                    CALCULATE FOR CUSTOM DATES
                </button>
                <button
                    onClick={handleResetFilter}
                    className="btn-primary"
                    style={{ backgroundColor: '#64748b', color: '#fff' }}
                >
                    RESET FILTER
                </button>
            </div>

            {/* Table Section */}
            <div className="card-panel" style={{ overflow: 'hidden' }}>
                <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                    <table className="table-standard custom-table">
                        <thead>
                            <tr>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>Broker Name</th>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>SUM of Client PL</th>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>SUM of Client Brokerage</th>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>SUM of Client Swap</th>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>SUM of Client Net</th>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>PL Share</th>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>Brokerage Share</th>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>Swap Share</th>
                                <th style={{ fontSize: '15px', fontWeight: 600 }}>Net Share</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="9" className="loading-overlay">Loading...</td></tr>
                            ) : tableData.length === 0 ? (
                                <tr><td colSpan="9" style={{ textAlign: 'center', padding: '32px 0', color: '#64748b' }}>No data. Select date range and calculate.</td></tr>
                            ) : null}
                            {tableData.map((row, index) => (
                                <tr key={index}>
                                    <td style={{ fontSize: '15px', fontWeight: 600 }}>{row.broker}</td>
                                    <td style={{ textAlign: 'center', fontSize: '15px', fontWeight: 600, color: parseFloat(row.clientPL) < 0 ? '#f87171' : parseFloat(row.clientPL) > 0 ? '#4ade80' : undefined }}>{row.clientPL || '0.00'}</td>
                                    <td style={{ textAlign: 'center', fontSize: '15px', fontWeight: 600 }}>{row.clientBrokerage || '0.00'}</td>
                                    <td style={{ textAlign: 'center', fontSize: '15px', fontWeight: 600 }}>0.00</td>
                                    <td style={{ textAlign: 'center', fontSize: '15px', fontWeight: 600, color: parseFloat(row.clientNet) < 0 ? '#f87171' : parseFloat(row.clientNet) > 0 ? '#4ade80' : undefined }}>{row.clientNet || '0.00'}</td>
                                    <td style={{ textAlign: 'center', fontSize: '15px', fontWeight: 600 }}>{row.plShare || '0.00'}</td>
                                    <td style={{ textAlign: 'center', fontSize: '15px', fontWeight: 600 }}>{row.brokerageShare || '0.00'}</td>
                                    <td style={{ textAlign: 'center', fontSize: '15px', fontWeight: 600 }}>0.00</td>
                                    <td style={{ textAlign: 'center', fontSize: '15px', fontWeight: 600, color: parseFloat(row.netShare) < 0 ? '#f87171' : parseFloat(row.netShare) > 0 ? '#4ade80' : undefined }}>{row.netShare || '0.00'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default BrokerAccountsPage;
