const UNISWAP_FEE = 0.003; // 0.3% frais standard Uniswap

export const portfolio = {
    initialBalance: 1000,
    usdcBalance: 1000,
    ethBalance: 0,
    positionOpen: false,
    entryPrice: 0,
    entryTime: null,
    peakBalance: 1000,
    maxDrawdownPct: 0,
    winningTrades: 0,
    losingTrades: 0,
    trades: []
};

export function executePaperTrade(action, currentPrice) {
    const timestamp = new Date().toLocaleTimeString();

    if (action === "ACHAT" && !portfolio.positionOpen) {
        const fee = portfolio.usdcBalance * UNISWAP_FEE;
        const availableUsdc = portfolio.usdcBalance - fee;
        const ethToBuy = availableUsdc / currentPrice;

        portfolio.ethBalance = ethToBuy;
        portfolio.usdcBalance = 0;
        portfolio.positionOpen = true;
        portfolio.entryPrice = currentPrice;
        portfolio.entryTime = new Date();

        console.log(`🟢 [PAPER TRADE] Achat de ${ethToBuy.toFixed(4)} ETH au prix de $${currentPrice.toFixed(2)} (Frais: $${fee.toFixed(2)})`);
        console.log(`💼 Solde Paper: ${portfolio.ethBalance.toFixed(4)} ETH | $0.00 USDC`);
        
        return { success: true, ethToBuy, price: currentPrice, fee };
    } 
    else if (action === "VENTE" && portfolio.positionOpen) {
        const grossUsdc = portfolio.ethBalance * currentPrice;
        const fee = grossUsdc * UNISWAP_FEE;
        const netUsdc = grossUsdc - fee;

        const costBasis = portfolio.entryPrice * portfolio.ethBalance;
        const pnl = netUsdc - costBasis;
        const pnlPct = ((netUsdc - costBasis) / costBasis) * 100;

        portfolio.usdcBalance = netUsdc;
        portfolio.ethBalance = 0;
        portfolio.positionOpen = false;

        if (pnl > 0) {
            portfolio.winningTrades++;
        } else {
            portfolio.losingTrades++;
        }

        // Suivi du Drawdown
        if (portfolio.usdcBalance > portfolio.peakBalance) {
            portfolio.peakBalance = portfolio.usdcBalance;
        } else {
            const currentDrawdown = ((portfolio.peakBalance - portfolio.usdcBalance) / portfolio.peakBalance) * 100;
            if (currentDrawdown > portfolio.maxDrawdownPct) {
                portfolio.maxDrawdownPct = currentDrawdown;
            }
        }

        const tradeRecord = {
            id: portfolio.trades.length + 1,
            timestamp,
            entryPrice: portfolio.entryPrice,
            exitPrice: currentPrice,
            pnl,
            pnlPct,
            balanceAfter: netUsdc
        };
        portfolio.trades.push(tradeRecord);

        console.log(`🔴 [PAPER TRADE] Vente au prix de $${currentPrice.toFixed(2)} (Frais: $${fee.toFixed(2)})`);
        console.log(`💼 Solde Paper: $${portfolio.usdcBalance.toFixed(2)} USDC`);
        console.log(`📊 PnL: ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} (${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%)`);

        return { success: true, pnl, pnlPct, currentPrice, fee };
    }

    return { success: false };
}

export function getPaperStats(currentPrice = 0) {
    const totalTrades = portfolio.winningTrades + portfolio.losingTrades;
    const winRate = totalTrades > 0 ? ((portfolio.winningTrades / totalTrades) * 100).toFixed(1) : "0.0";
    
    // Valeur totale estimée du portefeuille (Liquidités USDC + Valeur ETH en cours)
    let currentTotalValue = portfolio.usdcBalance;
    let unrealizedPnl = 0;
    let unrealizedPnlPct = 0;

    if (portfolio.positionOpen && currentPrice > 0) {
        currentTotalValue += portfolio.ethBalance * currentPrice;
        const costBasis = portfolio.entryPrice * portfolio.ethBalance;
        unrealizedPnl = (portfolio.ethBalance * currentPrice) - costBasis;
        unrealizedPnlPct = ((currentPrice - portfolio.entryPrice) / portfolio.entryPrice) * 100;
    }

    const totalPnl = currentTotalValue - portfolio.initialBalance;
    const totalPnlPct = ((totalPnl / portfolio.initialBalance) * 100).toFixed(2);

    return {
        totalValue: currentTotalValue,
        usdcBalance: portfolio.usdcBalance,
        ethBalance: portfolio.ethBalance,
        positionOpen: portfolio.positionOpen,
        entryPrice: portfolio.entryPrice,
        unrealizedPnl,
        unrealizedPnlPct,
        totalTrades,
        winningTrades: portfolio.winningTrades,
        losingTrades: portfolio.losingTrades,
        winRate,
        totalPnl,
        totalPnlPct,
        maxDrawdownPct: portfolio.maxDrawdownPct.toFixed(2),
        recentTrades: portfolio.trades.slice(-5)
    };
}