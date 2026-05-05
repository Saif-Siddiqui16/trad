/**
 * Utility functions for market data display
 */

export const exchangeFromRow = (row) => {
    const sym = (row?.symbol || '').toUpperCase();
    if (sym.startsWith('CRYPTO:')) return 'CRYPTO';
    if (sym.startsWith('FOREX:')) return 'FOREX';
    if (sym.startsWith('NSE:')) return 'NSE';
    if (sym.startsWith('NFO:')) return 'NFO';
    if (sym.startsWith('MCX:')) return 'MCX';
    if (row?.category === 'crypto' || row?.type === 'CRYPTO') return 'CRYPTO';
    if (row?.category === 'forex' || row?.category === 'commodity' || row?.type === 'FOREX') return 'FOREX';
    if (row?.type === 'NSE') return 'NSE';
    if (row?.type === 'OPTION' || row?.type === 'NFO_OPT') return 'NFO';
    if (row?.type === 'MCX_FUT' || row?.type === 'MCX_OPT') return 'MCX';
    return 'OTHER';
};

export const displaySymbol = (row) => {
    const raw = row?.symbol || '';
    const parts = raw.split(':');
    const exchange = parts[0] || '';
    const tradingSymbol = parts[1] || raw;

    // Crypto/Forex — show name if available
    if ((exchange === 'CRYPTO' || exchange === 'FOREX') && row?.name) {
        return row.name;
    }

    // For futures, keep existing contract prettifier
    const futuresMatch = tradingSymbol.match(/^([A-Z]+)(\d{1,2}[A-Z]{3}\d{0,2})FUT$/);
    if (futuresMatch) return `${futuresMatch[1]} ${futuresMatch[2]}`;

    // For options, show base + strike + CE/PE when possible
    if (row?.strike != null && row?.optionType) {
        return `${tradingSymbol} (${row.strike} ${row.optionType})`;
    }

    return exchange ? tradingSymbol : raw;
};

export const getScripPrice = (scrip) => {
    if (!scrip) return 0;
    return scrip.ltp || scrip.price || scrip.bid || scrip.ask || scrip.last || scrip.last_price || scrip.rate || 0;
};

export const getScripBid = (scrip) => {
    if (!scrip) return 0;
    return scrip.bid || scrip.buyPrice || getScripPrice(scrip);
};

export const getScripAsk = (scrip) => {
    if (!scrip) return 0;
    return scrip.ask || scrip.sellPrice || getScripPrice(scrip);
};
