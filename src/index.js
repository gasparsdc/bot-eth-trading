import { ethers } from "ethers";
import { getEthPrice, wsPriceFeed } from "./price.js";
import { saveToHistory } from "./history.js";
import { calculateIndicators } from "./indicators.js";
import { executePaperTrade, portfolio, getPaperStats } from "./paperTrading.js";
import { executeRealTrade, executeRealSell } from "./trade.js"; 
import { config } from "./config.js";
import { initTelegramBot, sendTelegramAlert, registerBotStateProvider } from "./telegram.js";
import { getLocalMLSignal } from "./advanced/ml_api.js";

const priceHistoryQueue = []; 

// Variables pour le suivi de position en direct
let highestPriceSinceEntry = 0;
let livePositionOpen = false;
let liveEntryPrice = 0;
let latestIndicators = null;
let latestMlSignal = null;
let latestPrice = 0;

// Enregistrement de l'état du bot pour Telegram (/status)
registerBotStateProvider(() => ({
    currentPrice: latestPrice,
    indicators: latestIndicators,
    mlSignal: latestMlSignal,
    positionOpen: config.tradingMode === "live" ? livePositionOpen : portfolio.positionOpen,
    entryPrice: config.tradingMode === "live" ? liveEntryPrice : portfolio.entryPrice,
    tradingMode: config.tradingMode
}));

// --- FONCTION DE PRÉ-CHARGEMENT HISTORIQUE (WARMUP) ---
// Évite d'attendre 200 ticks (33 minutes) au démarrage du bot
async function warmupHistory() {
    console.log("📥 Téléchargement de l'historique initial (Warmup 200 bougies)...");
    try {
        const response = await fetch("https://api.binance.com/api/v3/klines?symbol=ETHUSDT&interval=15m&limit=200", {
            signal: AbortSignal.timeout(5000)
        });
        if (response.ok) {
            const data = await response.json();
            const closes = data.map(candle => parseFloat(candle[4]));
            for (const price of closes) {
                priceHistoryQueue.push(price);
            }
            console.log(`✅ Historique pré-chargé avec succès (${priceHistoryQueue.length} prix prêts).`);
            return true;
        }
    } catch (err) {
        console.log("⚠️ Impossible de contacter Binance pour le warmup (VPN ou rate limit), amorçage progressif.");
    }
    return false;
}

async function processPriceUpdate(currentPrice) {
    if (!currentPrice || isNaN(currentPrice)) return;

    latestPrice = currentPrice;
    priceHistoryQueue.push(currentPrice);

    if (priceHistoryQueue.length > 250) {
        priceHistoryQueue.shift();
    }

    const displayTime = new Date().toLocaleTimeString();
    console.log(`\n[${displayTime}] 💰 Prix ETH : $${currentPrice.toFixed(2)} [Mode: ${config.tradingMode.toUpperCase()}]`);

    const indicators = calculateIndicators(priceHistoryQueue);
    latestIndicators = indicators;
    let signal = "NEUTRE";

    const isPositionOpen = config.tradingMode === "live" ? livePositionOpen : portfolio.positionOpen;
    const currentEntryPrice = config.tradingMode === "live" ? liveEntryPrice : portfolio.entryPrice;

    if (indicators) {
        console.log(`📉 RSI: ${indicators.rsi.toFixed(2)} | EMA20: $${indicators.emaShort.toFixed(2)} | EMA50: $${indicators.emaLong.toFixed(2)} | EMA200: $${indicators.emaMacro.toFixed(2)}`);

        // --- MODULE IA (Optionnel) ---
        const mlSignal = await getLocalMLSignal(priceHistoryQueue);
        latestMlSignal = mlSignal;
        if (mlSignal) console.log(`🧠 Avis de l'IA locale : ${mlSignal}`);

        const isUptrend = currentPrice > indicators.emaMacro;
        const rsiOk = indicators.rsi < config.rsiBuyThreshold; 

        // 1. Logique d'ACHAT
        const algoBuySignal = indicators.emaShort > indicators.emaLong && isUptrend && rsiOk;
        
        if ((algoBuySignal || mlSignal === "ACHAT") && !isPositionOpen) {
            signal = "ACHAT";
            highestPriceSinceEntry = currentPrice; 
        } 
        
        // 2. Logique de VENTE (Stop-Loss, Trailing Stop, Croisement ou IA)
        else if (isPositionOpen) {
            if (currentPrice > highestPriceSinceEntry) {
                highestPriceSinceEntry = currentPrice;
            }

            const hardStopLossPrice = currentEntryPrice * (1 - config.stopLossPct);
            const trailingStopPrice = highestPriceSinceEntry * (1 - config.trailingStopPct);
            const isEmaCrossDown = indicators.emaShort < indicators.emaLong;

            const isHardStopHit = currentPrice <= hardStopLossPrice;
            const isTrailingStopHit = currentPrice <= trailingStopPrice;

            if (isHardStopHit || isTrailingStopHit || isEmaCrossDown || mlSignal === "VENTE") {
                signal = "VENTE";
                if (isHardStopHit) console.log(`🛑 Stop-Loss dur atteint ($${hardStopLossPrice.toFixed(2)})`);
                if (isTrailingStopHit) console.log(`🛡️ Trailing Stop touché ($${trailingStopPrice.toFixed(2)})`);
                if (isEmaCrossDown) console.log("📉 Inversion de tendance EMA");
                if (mlSignal === "VENTE") console.log("🧠 L'IA préconise de vendre !");
            }
        }
    } else {
         console.log(`⏳ Collecte de données... (${priceHistoryQueue.length}/200 prix requis)`);
    }

    // --- EXECUTION SELON LE MODE ---
    if (signal === "ACHAT") {
        const msg = `🟢 Signal ACHAT détecté à $${currentPrice.toFixed(2)}! (${config.tradingMode.toUpperCase()})`;
        console.log(msg);
        sendTelegramAlert(msg);
        
        if (config.tradingMode === "live") {
            const result = await executeRealTrade();
            if (result && result.success) {
                livePositionOpen = true;
                liveEntryPrice = currentPrice;
            }
        } else {
            executePaperTrade(signal, currentPrice);
        }
        
    } else if (signal === "VENTE") {
        const msg = `🔴 Signal VENTE détecté à $${currentPrice.toFixed(2)}! (${config.tradingMode.toUpperCase()})`;
        console.log(msg);
        sendTelegramAlert(msg);
        
        if (config.tradingMode === "live") {
            const result = await executeRealSell();
            if (result && result.success) {
                livePositionOpen = false;
                liveEntryPrice = 0;
            }
        } else {
            executePaperTrade(signal, currentPrice);
        }
    }

    saveToHistory(currentPrice, signal);
}

async function main() {
    console.log(`🚀 Démarrage du bot en mode ${config.tradingMode.toUpperCase()}...`);
    initTelegramBot();

    // Warmup : Remplir l'historique immédiatement
    await warmupHistory();

    const initialPrice = await getEthPrice();
    if (initialPrice) await processPriceUpdate(initialPrice);

    if (wsPriceFeed) {
        console.log("⚡ Connexion WebSockets établie avec Chainlink.");
        wsPriceFeed.on("AnswerUpdated", async (current) => {
            const currentPrice = Number(ethers.formatUnits(current, 8));
            await processPriceUpdate(currentPrice);
        });
    } else {
        console.log("ℹ️ Mode Polling actif (1 vérification toutes les 10s)...");
        setInterval(async () => {
            const price = await getEthPrice();
            await processPriceUpdate(price);
        }, 10000);
    }
}

main();