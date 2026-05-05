import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, X, Check, ArrowLeft, Settings, User, Lock, Key, Loader2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import * as api from '../services/api';
import { useMarketData } from '../context/MarketDataContext';
import { exchangeFromRow, displaySymbol } from '../utils/marketUtils';

const InputField = ({ label, type = "text", placeholder, name, value, onChange, autoComplete = 'off', disabled }) => (
  <div className="flex flex-col gap-1 w-full group">
    <label className="text-[13px] uppercase tracking-tight mb-1" style={{ color: '#bcc0cf' }}>{label}</label>
    <div className={`border-b transition-colors pb-1 ${disabled ? 'border-white/5' : 'border-white/10 group-focus-within:border-[#4caf50]'}`}>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full bg-transparent text-white py-1 outline-none text-[15px] placeholder:text-slate-600 font-normal
          autofill:bg-transparent
          autofill:shadow-[0_0_0_1000px_#202940_inset]
          autofill:[-webkit-text-fill-color:white]
          ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
        style={{
          backgroundColor: 'transparent',
          WebkitBoxShadow: '0 0 0 1000px #202940 inset',
          WebkitTextFillColor: 'white'
        }}
      />
    </div>
  </div>
);

const SearchableSelect = ({ label, name, options, value, onChange, placeholder, disabled }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  const selectedOption = options.find(opt => (opt.value || opt) === value);
  const displayLabel = selectedOption ? (selectedOption.label || selectedOption) : placeholder;

  const filteredOptions = options.filter(opt => {
    const labelText = (opt.label || opt).toLowerCase();
    return labelText.includes(searchTerm.toLowerCase());
  });

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex flex-col gap-1 w-full" ref={dropdownRef}>
      <label className="text-[13px] uppercase tracking-tight mb-2" style={{ color: disabled ? '#666' : '#bcc0cf' }}>{label}</label>
      <div className="relative">
        <div
          onClick={() => !disabled && setIsOpen(!isOpen)}
          className={`w-full bg-white border border-slate-200 py-2.5 px-4 text-black font-extrabold outline-none rounded shadow-sm flex items-center justify-between transition-all text-sm uppercase tracking-wider ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-100' : 'cursor-pointer hover:border-[#4caf50]'} ${isOpen ? 'ring-2 ring-[#4caf50]/20' : ''}`}
        >
          <span className="truncate">{displayLabel}</span>
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>

        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded shadow-xl z-[100] max-h-60 overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="p-2 border-b border-slate-100 bg-slate-50">
              <input
                autoFocus
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-200 py-2 px-3 text-sm text-black outline-none focus:border-[#4caf50] rounded font-medium"
              />
            </div>
            <div className="overflow-y-auto flex-1 custom-scrollbar">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((opt) => (
                  <div
                    key={opt.value || opt}
                    onClick={() => {
                      onChange({ target: { name, value: opt.value || opt } });
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`px-4 py-2.5 text-sm font-bold cursor-pointer hover:bg-[#4caf50]/10 hover:text-[#2e7d32] border-b border-slate-50 last:border-0 transition-colors uppercase ${(opt.value || opt) === value ? 'bg-[#4caf50]/20 text-[#2e7d32]' : 'text-black'}`}
                  >
                    {opt.label || opt}
                  </div>
                ))
              ) : (
                <div className="px-4 py-4 text-center text-slate-400 text-xs italic uppercase tracking-wider">No results found</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const WhiteSelectField = ({ label, name, options, value, onChange, placeholder }) => (
  <div className="flex flex-col gap-1 w-full">
    <label className="text-[13px] uppercase tracking-tight mb-2" style={{ color: '#bcc0cf' }}>{label}</label>
    <div className="relative">
      <select
        name={name}
        value={value}
        onChange={onChange}
        className="w-full bg-white border border-slate-200 py-2.5 px-4 text-black font-extrabold outline-none rounded shadow-sm appearance-none focus:ring-2 focus:ring-[#4caf50]/20 transition-all text-sm uppercase tracking-wider cursor-pointer font-bold"
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value || opt} value={opt.value || opt} className="bg-white text-black font-bold">{opt.label || opt}</option>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
        <ChevronDown className="w-4 h-4" />
      </div>
    </div>
  </div>
);

const SelectField = ({ label, name, options, value, onChange, placeholder }) => (
  <div className="flex flex-col gap-1 w-full group">
    <label className="text-[13px] uppercase tracking-tight mb-1" style={{ color: '#bcc0cf' }}>{label}</label>
    <div className="relative">
      <select
        name={name}
        value={value}
        onChange={onChange}
        className="w-full bg-transparent border-b border-white/10 py-2 transition-all outline-none text-white text-[15px] font-normal cursor-pointer appearance-none focus:border-[#4caf50]"
      >
        {placeholder && <option value="" className="bg-[#202940] text-slate-600">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value || opt} value={opt.value || opt} className="bg-[#202940] text-white">{opt.label || opt}</option>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center pr-1 pointer-events-none text-slate-400">
        <ChevronDown className="w-4 h-4" />
      </div>
    </div>
  </div>
);

const CreateTradeForm = ({ onSave, onBack, onLogout, onNavigate }) => {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const profileRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [selectedScripData, setSelectedScripData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [allowedContracts, setAllowedContracts] = useState(null);

  // Get data from global context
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

        // Extract commodity name (e.g., CRUDEOIL from MCX:CRUDEOIL26APRFUT)
        const commodityMatch = tradingSymbol.match(/^([A-Z]+)\d{1,2}[A-Z]{3}\d{0,2}FUT$/);
        const commodityName = commodityMatch ? commodityMatch[1] : null;

        // Check if this commodity has ANY selection
        const commodityHasSelection = Array.from(allowedContracts).some(contract => {
          const contractParts = contract.split(':');
          const contractSymbol = contractParts[1] || contract;
          const contractMatch = contractSymbol.match(/^([A-Z]+)\d{1,2}[A-Z]{3}\d{0,2}FUT$/);
          const contractCommodity = contractMatch ? contractMatch[1] : null;
          return contractCommodity === commodityName;
        });

        // If this commodity has selection, show ONLY selected ones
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
    }).map(s => {
      const displayName = displaySymbol(s);
      return {
        ...s,
        displayName,
        exchange: exchangeFromRow(s)
      };
    });
  }, [watchlistRows, cryptoData, forexData, allowedContracts]);

  const isDisconnected = kiteStatus?.connected === false;
  const isConnected = kiteStatus?.connected === true;
  const hasScrips = scrips.length > 0;


  // Form State
  const [formData, setFormData] = useState({
    scrip: '',
    userId: '',
    lotType: 'MEGA',
    buyRate: '',
    sellRate: '',
    lots: '',
    type: 'BUY',
    transactionPassword: ''
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { tradeId } = useParams();
  const isEdit = !!tradeId;


  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [userData, contractsRes] = await Promise.all([
          api.getClients({ role: 'TRADER' }),
          api.getSelectedContracts()
        ]);
        setUsers(userData || []);

        if (contractsRes && Array.isArray(contractsRes)) {
          setAllowedContracts(new Set(contractsRes));
        }

        if (isEdit) {
          const trade = await api.getTradeById(tradeId);
          setFormData({
            scrip: trade.symbol,
            userId: String(trade.user_id),
            lotType: trade.market_type === 'MCX' ? 'MEGA' : 'MEGA',
            buyRate: trade.type === 'BUY' ? trade.entry_price : (trade.exit_price || ''),
            sellRate: trade.type === 'SELL' ? trade.entry_price : (trade.exit_price || ''),
            lots: trade.qty,
            type: trade.type,
            transactionPassword: ''
          });
        }
      } catch (err) {
        console.error('Failed to fetch form data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [tradeId, isEdit]);

  // Handle scrip selection specifically to auto-fill data only once
  const handleScripChange = (symbol) => {
    const scrip = scrips.find(s => s.symbol === symbol || s.displayName === symbol);
    if (scrip) {
      setSelectedScripData(scrip);
      
      const sym = (scrip.symbol || '').split(':')[1] || '';
      const isMcx = scrip.exchange === 'MCX' || scrip.market_type === 'MCX';
      const isMini = isMcx && (
        sym.startsWith('GOLDM') || 
        sym.startsWith('SILVERM') || 
        sym.startsWith('CRUDEOILM') || 
        sym.startsWith('NATGASMINI') || 
        sym.startsWith('SILVERMIC') || 
        sym.startsWith('ZINCMINI') ||
        sym.startsWith('LEADMINI') ||
        sym.startsWith('ALUMINI')
      );

      setFormData(prev => ({
        ...prev,
        scrip: symbol,
        lotType: isMcx ? (isMini ? 'MINI' : 'MEGA') : prev.lotType
      }));
    } else {
      setFormData(prev => ({ ...prev, scrip: symbol }));
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'scrip') {
      handleScripChange(value);
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
  };


  // Derived display values for the summary
  const currentRate = formData.type === 'BUY' ? formData.buyRate : formData.sellRate;
  const entryPrice = parseFloat(currentRate) || 0;
  const qty = parseInt(formData.lots) || 0;
  const turnover = (entryPrice * qty).toFixed(2);
  const marginRequired = (entryPrice * qty * 0.1).toFixed(2);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.scrip) return alert('Please select a scrip');
    if (!formData.userId) return alert('Please select a user');
    if (!formData.lots || parseInt(formData.lots) <= 0) return alert('Please enter valid lots/units');
    const finalRate = formData.type === 'BUY' ? formData.buyRate : formData.sellRate;
    if (!finalRate || parseFloat(finalRate) <= 0) return alert('Please enter a valid rate for ' + formData.type);
    if (!formData.transactionPassword) return alert('Please enter your transaction password');

    setSubmitting(true);
    try {
      if (isEdit) {
        await api.updateTrade(tradeId, {
          symbol: formData.scrip,
          entry_price: formData.type === 'BUY' ? parseFloat(formData.buyRate) : parseFloat(formData.sellRate),
          exit_price: formData.type === 'BUY' ? parseFloat(formData.sellRate) : parseFloat(formData.buyRate),
          qty: parseInt(formData.lots),
          type: formData.type,
          transactionPassword: formData.transactionPassword
        });
        alert('Trade updated successfully!');
        // Navigate back after successful edit
        navigate(-1);
      } else {
        // For new trades, send both entry and exit prices
        const mType = (selectedScripData?.exchange || 'NSE').toUpperCase();
        const payload = {
          symbol: formData.scrip, // Save the exact raw symbol
          type: formData.type,
          qty: formData.lots,
          price: formData.type === 'BUY' ? formData.buyRate : formData.sellRate,
          entry_price: formData.type === 'BUY' ? formData.buyRate : formData.sellRate,
          exit_price: formData.type === 'BUY' ? formData.sellRate : formData.buyRate,
          userId: formData.userId,
          exchange: mType,
          segment: mType,
          market_type: mType,
          market: mType,
          transactionPassword: formData.transactionPassword
        };
        console.log('[CreateTradeForm] Sending payload to onSave:', payload);
        onSave?.(payload);
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to submit trade');
    } finally {
      setSubmitting(false);
    }
  };

  const rateLabel = formData.type === 'BUY' ? 'Buy Rate (Entry Price)' : 'Sell Rate (Entry Price)';

  return (
    <div className="fixed inset-0 bg-[#1a2035] z-50 flex flex-col overflow-hidden text-slate-300">
      {/* Top Bar */}
      <div className="bg-[#4caf50] h-14 flex items-center justify-between px-4 shadow-md shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-white hover:bg-black/10 px-3 py-1.5 rounded transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-[14px] font-bold uppercase tracking-tight">Back</span>
          </button>
        </div>
        <div className="flex items-center gap-4 text-white">
          <button className="hover:bg-black/10 p-1 rounded-full transition-colors">
            <Settings className="w-5 h-5" />
          </button>
          <div className="relative" ref={profileRef}>
            <div
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              className="flex items-center gap-2 font-bold uppercase text-[12px] cursor-pointer hover:bg-black/10 px-3 py-1.5 rounded transition-colors tracking-tight select-none"
            >
              <User className="w-4 h-4 text-white/80" />
              DEMO PANNEL
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showProfileDropdown ? 'rotate-180' : ''}`} />
            </div>
            {showProfileDropdown && (
              <div className="absolute right-0 mt-3 w-64 bg-white rounded shadow-2xl overflow-hidden z-50 border border-gray-100">
                <div className="px-5 py-4 border-b border-gray-100">
                  <p className="text-[#333] text-[14px] font-medium">Ledger-Balance: <span className="font-bold">0</span></p>
                </div>
                <div className="py-1">
                  <button onClick={() => { onNavigate?.('change-password'); setShowProfileDropdown(false); }}
                    className="w-full flex items-center gap-3 px-5 py-3 text-[#333] hover:bg-gray-50 transition-colors text-[13px] font-medium text-left">
                    <Lock className="w-4 h-4 text-gray-400" /> Change Login Password
                  </button>
                  <button onClick={() => { onNavigate?.('change-transaction-password'); setShowProfileDropdown(false); }}
                    className="w-full flex items-center gap-3 px-5 py-3 text-[#333] hover:bg-gray-50 transition-colors text-[13px] font-medium text-left">
                    <Key className="w-4 h-4 text-gray-400" /> Change Transaction Password
                  </button>
                </div>
                <div className="p-3">
                  <button onClick={() => { onLogout?.(); setShowProfileDropdown(false); }}
                    className="w-full bg-[#f44336] hover:bg-[#d32f2f] text-white py-2.5 rounded text-[13px] font-bold uppercase transition-all shadow-md">
                    Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 bg-[#1a2035] border-r border-white/5 hidden lg:flex flex-col p-4 space-y-1.5 shrink-0 overflow-y-auto custom-scrollbar">
          <div className="text-slate-400 text-[11px] font-bold uppercase tracking-widest pb-4 mb-2 border-b border-white/5 px-2">Dashboard</div>
          {[
            { icon: 'fa-table-columns', label: 'DashBoard' },
            { icon: 'fa-chart-line', label: 'Market Watch' },
            { icon: 'fa-bell', label: 'Notifications' },
            { icon: 'fa-list-ul', label: 'Action Ledger' },
            { icon: 'fa-briefcase', label: 'Active Positions' },
            { icon: 'fa-box-archive', label: 'Closed Positions' },
            { icon: 'fa-user-tie', label: 'Trading Clients' },
            { icon: 'fa-arrow-right-arrow-left', label: 'Trades', active: true },
            { icon: 'fa-users-rectangle', label: 'Group Trades' },
            { icon: 'fa-clock-rotate-left', label: 'Closed Trades' },
            { icon: 'fa-trash-can', label: 'Deleted Trades' },
            { icon: 'fa-hourglass-half', label: 'Pending Orders' },
            { icon: 'fa-wallet', label: 'Trader Funds' },
            { icon: 'fa-users', label: 'Users' },
          ].map((item) => (
            <div key={item.label} onClick={onBack}
              className={`text-slate-400 text-[13px] flex items-center justify-between py-2.5 px-3 rounded hover:bg-white/5 cursor-pointer transition-colors ${item.active ? 'bg-[#4caf50] text-white shadow-lg' : ''}`}>
              <div className="flex items-center gap-3">
                <span className={`fa-solid ${item.icon} text-xs`}></span>
                <span className="truncate">{item.label}</span>
              </div>
              {item.label === 'Market Watch' && <span className="text-[10px] opacity-60">{currentTime}</span>}
            </div>
          ))}
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-8 bg-[#1a2035]">
          <div className="max-w-5xl mx-auto mt-4 mb-6">
            <div className="flex-1 flex items-center gap-4">
            <button
              onClick={() => isEdit ? navigate(-1) : onBack()}
              className="p-1.5 hover:bg-white/5 rounded-full transition-colors text-slate-400 hover:text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>
            <div className="bg-[#202940] rounded shadow-2xl relative border border-white/5 mt-6">
              {/* Floating Header */}
              <div className="absolute -top-6 left-5 px-6 py-4 rounded shadow-xl z-10"
                style={{ background: 'linear-gradient(60deg, rgb(40, 140, 108), rgb(78, 167, 82))' }}>
                <h4 className="text-white text-[16px] font-normal leading-none tracking-tight">{isEdit ? `Edit Trade #${tradeId}` : 'Create Trade'}</h4>
              </div>

              <form onSubmit={handleSubmit} className="px-4 py-8 sm:px-8 md:px-12 sm:py-10 pt-16">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-6 sm:gap-y-10 px-1 lg:px-4">

                  {/* Scrip */}
                  <SearchableSelect
                    label="Scrip"
                    name="scrip"
                    placeholder={isDisconnected ? "market not connect" : (hasScrips ? `Select Scrip (${scrips.length})...` : "Fetching symbols...")}
                    value={formData.scrip}
                    onChange={handleChange}
                    options={scrips.map(s => ({
                      value: s.symbol,
                      label: `${s.exchange ? s.exchange + ' : ' : ''}${s.displayName}`
                    }))}
                    disabled={loading || !hasScrips || isDisconnected}
                  />
                  {isDisconnected && (
                    <div className="text-red-500 text-[10px] font-bold mt-1 uppercase tracking-tighter animate-pulse">
                      Market Not Connected — Please check your connection
                    </div>
                  )}


                  {/* Username */}
                  <SearchableSelect
                    label="Username"
                    name="userId"
                    placeholder="Search Username..."
                    value={formData.userId}
                    onChange={handleChange}
                    options={users.map(u => ({ value: u.id, label: `${u.username}${u.full_name ? ' — ' + u.full_name : ''}` }))}
                  />

                  {/* Lot (Mega / Mini - Only for MCX) */}
                  {(selectedScripData?.exchange === 'MCX' || selectedScripData?.market_type === 'MCX') && (
                    <WhiteSelectField
                      label="Lot"
                      name="lotType"
                      value={formData.lotType}
                      onChange={handleChange}
                      options={[{ value: 'MEGA', label: 'MEGA' }, { value: 'MINI', label: 'MINI' }]}
                    />
                  )}

                   {/* Buy Rate */}
                   <InputField
                     label="Buy Rate"
                     name="buyRate"
                     type="number"
                     value={formData.buyRate}
                     onChange={handleChange}
                     autoComplete="off"
                   />

                  {/* Sell Rate */}
                  <InputField
                    label="Sell Rate"
                    name="sellRate"
                    type="number"
                    value={formData.sellRate}
                    onChange={handleChange}
                    autoComplete="off"
                  />

                  {/* Lots */}
                  <InputField
                    label="Lots / Units"
                    name="lots"
                    type="number"
                    value={formData.lots}
                    onChange={handleChange}
                    autoComplete="off"
                  />

                  {/* Type */}
                  <WhiteSelectField
                    label="Order Type (Buy / Sell)"
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    options={[{ value: 'BUY', label: 'BUY' }, { value: 'SELL', label: 'SELL' }]}
                  />
                  
                  {/* Transaction Password */}
                  <InputField
                    label="Transaction Password (Required)"
                    name="transactionPassword"
                    type="password"
                    value={formData.transactionPassword}
                    onChange={handleChange}
                  />
                </div>

                {/* Summary Row */}
                {formData.scrip && currentRate && formData.lots && (
                  <div className="mt-8 mx-2 lg:mx-4 bg-[#1a2035] rounded-lg p-4 border border-white/5 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div>
                      <div className="text-slate-500 text-[10px] uppercase tracking-widest mb-1">Scrip</div>
                      <div className="text-[#00BCD4] font-bold text-sm">{formData.scrip}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 text-[10px] uppercase tracking-widest mb-1">Rate × Lots</div>
                      <div className="text-white font-mono text-sm">{parseFloat(currentRate || 0).toFixed(2)} × {formData.lots}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 text-[10px] uppercase tracking-widest mb-1">Turnover</div>
                      <div className="text-white font-mono text-sm">₹{parseFloat(turnover).toLocaleString('en-IN')}</div>
                    </div>
                    <div>
                      <div className="text-slate-500 text-[10px] uppercase tracking-widest mb-1">Margin (10%)</div>
                      <div className="text-amber-400 font-mono font-bold text-sm">₹{parseFloat(marginRequired).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                )}

                {/* Submit & Cancel */}
                <div className="mt-10 flex gap-4">
              <button
                type="submit"
                disabled={submitting || loading}
                className="bg-[#4caf50] hover:bg-[#43a047] text-white px-10 py-2.5 rounded shadow-[0_4px_10px_0_rgba(76,175,80,0.3)] font-bold text-[14px] uppercase transition-all disabled:opacity-60 active:scale-95"
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (isEdit ? 'UPDATE ORDER' : 'PLACE ORDER')}
              </button>
              <button
                type="button"
                onClick={onBack}
                className="bg-[#607d8b] hover:bg-[#546e7a] text-white font-bold py-2.5 px-10 rounded shadow-lg uppercase tracking-wider text-[11px] transition-all active:scale-95"
              >
                CANCEL
              </button>
            </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateTradeForm;
