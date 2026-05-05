import React, { useState, useEffect } from 'react';
import { getHierarchyAccounts } from '../../services/api';

const AccountsPage = () => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [accountsData, setAccountsData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async (params = {}) => {
    setLoading(true);
    try {
      const data = await getHierarchyAccounts(params);
      setAccountsData(data || []);
    } catch (err) {
      console.error('Failed to fetch accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  const total = accountsData.reduce((acc, row) => ({
    broker: 'Total',
    clientPL: (parseFloat(acc.clientPL || 0) + parseFloat(row.clientPL || 0)).toFixed(2),
    clientBrokerage: (parseFloat(acc.clientBrokerage || 0) + parseFloat(row.clientBrokerage || 0)).toFixed(2),
    clientNet: (parseFloat(acc.clientNet || 0) + parseFloat(row.clientNet || 0)).toFixed(2),
    plShare: (parseFloat(acc.plShare || 0) + parseFloat(row.plShare || 0)).toFixed(2),
    brokerageShare: (parseFloat(acc.brokerageShare || 0) + parseFloat(row.brokerageShare || 0)).toFixed(2),
    netShare: (parseFloat(acc.netShare || 0) + parseFloat(row.netShare || 0)).toFixed(2),
  }), { broker: 'Total', clientPL: '0', clientBrokerage: '0', clientNet: '0', plShare: '0', brokerageShare: '0', netShare: '0' });

  const handleCalculate = () => {
    fetchAccounts({ fromDate, toDate });
  };

  const handleResetFilter = () => {
    setFromDate('');
    setToDate('');
    fetchAccounts({});
  };

  return (
    <div className="main-content custom-scrollbar" style={{ overflowY: 'auto', height: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Date Filter Bar */}
      <div className="custom-filter" style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
        <div className="flex gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            placeholder="From Date"
            className="px-6 py-3 focus:outline-none bg-transparent text-slate-200 font-medium text-sm min-w-[150px] border border-slate-600 focus:border-green-400 rounded transition-colors"
          />
          <input
            type="date"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            placeholder="To Date"
            className="px-6 py-3 focus:outline-none bg-transparent text-slate-200 font-medium text-sm min-w-[150px] border border-slate-600 focus:border-green-400 rounded transition-colors"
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
      <div className="card-panel" style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div className="table-wrapper" style={{ flex: 1, border: 'none', borderRadius: 0 }}>
          <table className="table-standard custom-table">
            <thead>
              <tr>
                <th style={{ fontSize: '15px', fontWeight: 600 }}>Receivable / Payable</th>
                <th style={{ fontSize: '15px', fontWeight: 600 }}>Account Name</th>
                <th style={{ fontSize: '15px', fontWeight: 600 }}>SUM of Client PL</th>
                <th style={{ fontSize: '15px', fontWeight: 600 }}>SUM of Client Brokerage</th>
                <th style={{ fontSize: '15px', fontWeight: 600 }}>SUM of Client Net</th>
                <th style={{ fontSize: '15px', fontWeight: 600 }}>PL Share</th>
                <th style={{ fontSize: '15px', fontWeight: 600 }}>Brokerage Share</th>
                <th style={{ fontSize: '15px', fontWeight: 600 }}>Net Share</th>
              </tr>
            </thead>
            <tbody>
              {/* Total Row */}
              <tr style={{ background: 'rgba(32,41,64,0.5)', fontWeight: 700 }}>
                <td style={{ fontSize: '15px', fontWeight: 600 }}></td>
                <td style={{ color: 'white', fontSize: '15px', fontWeight: 600 }}>{total.broker}</td>
                <td style={{ fontSize: '15px', fontWeight: 600 }}>{total.clientPL}</td>
                <td style={{ fontSize: '15px', fontWeight: 600 }}>{total.clientBrokerage}</td>
                <td style={{ fontSize: '15px', fontWeight: 600 }}>{total.clientNet}</td>
                <td style={{ fontSize: '15px', fontWeight: 600 }}>{total.plShare}</td>
                <td style={{ fontSize: '15px', fontWeight: 600 }}>{total.brokerageShare}</td>
                <td style={{ fontSize: '15px', fontWeight: 600 }}>{total.netShare}</td>
              </tr>
              {/* Data Rows */}
              {loading ? (
                <tr><td colSpan="8" className="loading-overlay">Loading...</td></tr>
              ) : accountsData.length === 0 ? (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: '32px 0', color: '#64748b' }}>No data. Select date range and click Calculate.</td></tr>
              ) : null}
              {accountsData.map((row, idx) => (
                <tr key={idx}>
                  <td style={{ fontSize: '15px', fontWeight: 600 }}>{row.receivablePayable}</td>
                  <td style={{ fontSize: '15px', fontWeight: 600 }}>{row.broker}</td>
                  <td style={{ fontSize: '15px', fontWeight: 600, color: parseFloat(row.clientPL) < 0 ? '#f87171' : parseFloat(row.clientPL) > 0 ? '#4ade80' : undefined }}>
                    {row.clientPL}
                  </td>
                  <td style={{ fontSize: '15px', fontWeight: 600 }}>{row.clientBrokerage}</td>
                  <td style={{ fontSize: '15px', fontWeight: 600, color: parseFloat(row.clientNet) < 0 ? '#f87171' : parseFloat(row.clientNet) > 0 ? '#4ade80' : undefined }}>
                    {row.clientNet}
                  </td>
                  <td style={{ fontSize: '15px', fontWeight: 600 }}>{row.plShare}</td>
                  <td style={{ fontSize: '15px', fontWeight: 600 }}>{row.brokerageShare}</td>
                  <td style={{ fontSize: '15px', fontWeight: 600 }}>{row.netShare}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AccountsPage;
