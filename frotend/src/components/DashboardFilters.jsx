import React from 'react';

const DateInput = ({ label }) => (
    <div className="flex flex-col gap-1">
        <label className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{label}</label>
        <input
            type="date"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
            onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.preventDefault(); }}
            onKeyUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full h-9 px-3 text-slate-300 text-[13px] focus:outline-none bg-transparent border-b border-slate-600 focus:border-green-400 transition-colors"
        />
    </div>
);

const FilterRow = ({ label, onClick, isLast }) => (
    <div>
        <div className="flex flex-col md:flex-row items-end gap-2">
            <div className="flex flex-row md:flex-[5] gap-2 w-full">
                <div className="flex-1">
                    <DateInput label="From Date" />
                </div>
                <div className="flex-1">
                    <DateInput label="To Date" />
                </div>
            </div>
            <div className="w-full md:flex-[2] flex items-end">
                <button
                    onClick={() => alert(`${label} functionality`)}
                    className="w-full h-9 bg-[#1eb9d8] hover:bg-[#17a2b8] text-white text-[11px] sm:text-[12px] font-bold uppercase tracking-widest transition-all rounded-sm shadow-inner"
                >
                    {label}
                </button>
            </div>
        </div>
    </div>
);

const DashboardFilters = () => {
    return (
        <div className="rounded-sm shadow-2xl overflow-hidden mb-6 p-3 space-y-2" onClick={(e) => e.stopPropagation()}>
            <FilterRow label="EXPORT TRADES" onClick={() => {}} />
            <FilterRow label="DOWNLOAD TRADES PDF" onClick={() => {}} />
            <FilterRow label="EXPORT FUNDS" onClick={() => {}} isLast />
        </div>
    );
};

export default DashboardFilters;
