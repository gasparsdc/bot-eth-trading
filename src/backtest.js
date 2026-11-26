import { calculateIndicators } from "./indicators.js";

const FEE_RATE = 0.003; // 0.3% frais standard
const TRAILING_STOP_PCT = 0.06; // 6% Trailing Stop
const STOP_LOSS_PCT = 0.03; // 3% Hard Stop-Loss

async function fetchHistoricalPrices(interval, limit) {
    console.log(`📥 Téléchargement de l'historique ETH (${limit} bougies de ${interval})...`);
    const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=ETHUSDT&interval=${interval}&limit=${limit}`);
    if (!response.ok) {
        throw new Error(`Erreur HTTP Binance: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    return data.map(candle => parseFloat(candle[4])); // Close prices
}

async function runBacktest() {
    const args = process.argv.slice(2);
    const interval = args[0] || '1h';
    const limit = args[1] || '1000';

    let prices;
    try {
        prices = await fetchHistoricalPrices(interval, limit);
    } catch (e) {
        console.error("❌ Impossible de télécharger les prix Binance :", e.message);
        return;
    }

    if (prices.length < 200) {
        console.error("❌ Pas assez de données pour le calcul des indicateurs (minimum 200 requis).");
        return;
    }
    
    let usdcBalance = 1000;
    let ethBalance = 0;
    let positionOpen = false;
    let entryPrice = 0;
    let highestPriceSinceEntry = 0; 
    
    let winningTrades = 0;
    let losingTrades = 0;
    let totalFeesPaid = 0;
    let grossProfit = 0;
    let grossLoss = 0;

    let peakPortfolioValue = 1000;
    let maxDrawdownPct = 0;
    
    const priceHistoryQueue = [];
    console.log(`⏱️ Simulation V4 (EMA 20/50/200 + RSI + Stop-Loss 3% + Trailing Stop 6%) en cours...\n`);

    for (let i = 0; i < prices.length; i++) {
        const currentPrice = prices[i];
        priceHistoryQueue.push(currentPrice);

        if (priceHistoryQueue.length > 250) priceHistoryQueue.shift();

        // Calcul de la valeur totale actuelle pour le Drawdown
        const currentTotalVal = positionOpen ? (ethBalance * currentPrice) : usdcBalance;
        if (currentTotalVal > peakPortfolioValue) {
            peakPortfolioValue = currentTotalVal;
        } else {
            const currentDrawdown = ((peakPortfolioValue - currentTotalVal) / peakPortfolioValue) * 100;
            if (currentDrawdown > maxDrawdownPct) {
                maxDrawdownPct = currentDrawdown;
            }
        }

        const indicators = calculateIndicators(priceHistoryQueue);

        if (indicators) {
            const isUptrend = currentPrice > indicators.emaMacro; 
            const rsiOk = indicators.rsi < 70;
            
            // 1. ACHAT
            if (indicators.emaShort > indicators.emaLong && isUptrend && rsiOk && !positionOpen) {
                const fee = usdcBalance * FEE_RATE;
                totalFeesPaid += fee;
                
                ethBalance = (usdcBalance - fee) / currentPrice;
                usdcBalance = 0;
                positionOpen = true;
                entryPrice = currentPrice;
                highestPriceSinceEntry = currentPrice; 
            } 
            
            // 2. VENTE
            else if (positionOpen) {
                if (currentPrice > highestPriceSinceEntry) {
                    highestPriceSinceEntry = currentPrice;
                }

                const hardStopLossPrice = entryPrice * (1 - STOP_LOSS_PCT);
                const trailingStopPrice = highestPriceSinceEntry * (1 - TRAILING_STOP_PCT);
                const isEmaCrossDown = indicators.emaShort < indicators.emaLong;

                const isHardStop = currentPrice <= hardStopLossPrice;
                const isTrailingStop = currentPrice <= trailingStopPrice;

                if (isHardStop || isTrailingStop || isEmaCrossDown) {
                    const grossUsdc = ethBalance * currentPrice;
                    const fee = grossUsdc * FEE_RATE;
                    totalFeesPaid += fee;
                    
                    const netUsdc = grossUsdc - fee;
                    const tradeProfit = netUsdc - (entryPrice * ethBalance);

                    if (tradeProfit > 0) {
                        winningTrades++;
                        grossProfit += tradeProfit;
                    } else {
                        losingTrades++;
                        grossLoss += Math.abs(tradeProfit);
                    }

                    usdcBalance = netUsdc;
                    ethBalance = 0;
                    positionOpen = false;
                }
            }
        }
    }

    // Clôture automatique si position encore ouverte à la fin
    let finalBalance = usdcBalance;
    if (positionOpen) {
        const grossUsdc = ethBalance * prices[prices.length - 1];
        const closingFee = grossUsdc * FEE_RATE;
        finalBalance = grossUsdc - closingFee;
        totalFeesPaid += closingFee;
    }

    const totalTrades = winningTrades + losingTrades;
    const winRate = totalTrades > 0 ? ((winningTrades / totalTrades) * 100).toFixed(2) : "0.00";
    const finalPnL = finalBalance - 1000;
    const finalPnLPct = ((finalPnL / 1000) * 100).toFixed(2);

    // Benchmark Buy & Hold
    const firstPrice = prices[0];
    const lastPrice = prices[prices.length - 1];
    const buyAndHoldReturnPct = (((lastPrice - firstPrice) / firstPrice) * 100).toFixed(2);
    const buyAndHoldFinal = (1000 * (lastPrice / firstPrice)).toFixed(2);

    // Profit Factor (Gains bruts / Pertes brutes)
    const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : (grossProfit > 0 ? "∞" : "0.00");

    console.log("==================================================");
    console.log("📊           RAPPORT DE BACKTESTING V4            ");
    console.log("==================================================");
    console.log(`⚙️  Paramètres         : ${limit} bougies (${interval})`);
    console.log(`💰  Capital Initial    : $1,000.00`);
    console.log(`🏁  Capital Final      : $${finalBalance.toFixed(2)} (${finalPnL >= 0 ? '+' : ''}${finalPnLPct}%)`);
    console.log(`📈  Benchmark Hold ETH : $${buyAndHoldFinal} (${buyAndHoldReturnPct >= 0 ? '+' : ''}${buyAndHoldReturnPct}%)`);
    console.log(`⚖️  Surperformance    : ${Number(finalPnLPct) >= Number(buyAndHoldReturnPct) ? '🏆 BOT GAGNE' : '📉 HOLD GAGNE'} (${(Number(finalPnLPct) - Number(buyAndHoldReturnPct)).toFixed(2)}% vs Buy&Hold)`);
    console.log("--------------------------------------------------");
    console.log(`🎯  Total des Trades   : ${totalTrades}`);
    console.log(`🟩  Trades Gagnants    : ${winningTrades}`);
    console.log(`🟥  Trades Perdants    : ${losingTrades}`);
    console.log(`🎲  Taux de Réussite   : ${winRate}%`);
    console.log(`💎  Profit Factor      : ${profitFactor}`);
    console.log(`🔻  Max Drawdown (MDD) : -${maxDrawdownPct.toFixed(2)}%`);
    console.log(`💸  Frais de Réseau    : $${totalFeesPaid.toFixed(2)}`);
    console.log("==================================================");
}

runBacktest();