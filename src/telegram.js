import { config } from './config.js';
import { wallet, provider } from './provider.js';
import { getPaperStats } from './paperTrading.js';
import { ethers } from 'ethers';
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const TelegramBot = require('node-telegram-bot-api');

let bot = null;
let getLatestBotState = () => ({});
const startTime = new Date();

export function registerBotStateProvider(providerFn) {
    getLatestBotState = providerFn;
}

export function initTelegramBot() {
    if (config.telegram.token && config.telegram.chatId) {
        try {
            bot = new TelegramBot(config.telegram.token, { polling: true });
            console.log("📱 Bot Telegram initialisé avec commandes avancées.");

            const isAuthorized = (msg) => msg.chat.id.toString() === config.telegram.chatId.toString();

            // Commande /start ou /help
            bot.onText(/\/(start|help)/, (msg) => {
                if (!isAuthorized(msg)) return;
                const helpText = 
`🤖 *Commandes du Bot de Trading ETH*

📊 */status* - Statut en direct (prix, indicateurs, position, PnL)
💰 */balance* - Soldes réels (On-Chain) et Paper Trading
📜 */trades* - Historique des 5 dernières transactions
🏓 */ping* - Vérifier la réactivité et l'uptime du bot
❓ */help* - Afficher ce menu d'aide`;

                bot.sendMessage(msg.chat.id, helpText, { parse_mode: "Markdown" });
            });

            // Commande /status
            bot.onText(/\/status/, (msg) => {
                if (!isAuthorized(msg)) return;
                const state = getLatestBotState();
                const paperStats = getPaperStats(state.currentPrice || 0);

                const priceStr = state.currentPrice ? `$${state.currentPrice.toFixed(2)}` : "En attente...";
                const rsiStr = state.indicators?.rsi ? state.indicators.rsi.toFixed(2) : "N/A";
                const emaTrend = state.indicators?.emaShort > state.indicators?.emaLong ? "🟢 Haussière (EMA20 > EMA50)" : "🔴 Baissière (EMA20 < EMA50)";
                const mlStr = state.mlSignal ? `🧠 Avis IA : *${state.mlSignal}*` : "🧠 IA : _Non connectée_";

                let positionInfo = "⚪ *Aucune position ouverte (En Cash)*";
                if (paperStats.positionOpen) {
                    const pnlSign = paperStats.unrealizedPnl >= 0 ? "+" : "";
                    positionInfo = `🟢 *Position Ouverte*\n• Prix d'entrée : $${paperStats.entryPrice.toFixed(2)}\n• PnL non réalisé : ${pnlSign}$${paperStats.unrealizedPnl.toFixed(2)} (${pnlSign}${paperStats.unrealizedPnlPct.toFixed(2)}%)`;
                }

                const statusMessage = 
`📊 *TABLEAU DE BORD DU BOT*
• Mode : \`${config.tradingMode.toUpperCase()}\`
• Prix ETH : *${priceStr}*

📈 *Indicateurs Techniques*
• RSI (14) : *${rsiStr}*
• Tendance : ${emaTrend}
${mlStr}

💼 *État du Portefeuille*
${positionInfo}
• Solde virtuel : $${paperStats.totalValue.toFixed(2)} USDC
• PnL Global : ${paperStats.totalPnl >= 0 ? '+' : ''}$${paperStats.totalPnl.toFixed(2)} (${paperStats.totalPnlPct}%)
• Winrate : *${paperStats.winRate}%* (${paperStats.winningTrades}V / ${paperStats.losingTrades}D)`;

                bot.sendMessage(msg.chat.id, statusMessage, { parse_mode: "Markdown" });
            });

            // Commande /balance
            bot.onText(/\/balance/, async (msg) => {
                if (!isAuthorized(msg)) return;
                const state = getLatestBotState();
                const paperStats = getPaperStats(state.currentPrice || 0);

                try {
                    const balanceWei = await provider.getBalance(wallet.address);
                    const ethBalance = parseFloat(ethers.formatEther(balanceWei)).toFixed(4);

                    const balanceMsg = 
`💰 *SOLDES DISPONIBLES*

🌐 *Portefeuille On-Chain (Sepolia)*
• Adresse : \`${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}\`
• Solde : *${ethBalance} ETH*

💼 *Portefeuille Paper Trading*
• Solde USDC : *$${paperStats.usdcBalance.toFixed(2)}*
• Solde ETH : *${paperStats.ethBalance.toFixed(4)} ETH*
• Valeur Totale : *$${paperStats.totalValue.toFixed(2)}*`;

                    bot.sendMessage(msg.chat.id, balanceMsg, { parse_mode: "Markdown" });
                } catch (err) {
                    bot.sendMessage(msg.chat.id, "❌ Erreur de lecture du solde blockchain.");
                }
            });

            // Commande /trades
            bot.onText(/\/trades/, (msg) => {
                if (!isAuthorized(msg)) return;
                const paperStats = getPaperStats();

                if (!paperStats.recentTrades || paperStats.recentTrades.length === 0) {
                    bot.sendMessage(msg.chat.id, "📜 Aucun trade n'a encore été clôturé.");
                    return;
                }

                let message = "📜 *HISTORIQUE DES DERNIERS TRADES*\n\n";
                paperStats.recentTrades.forEach(t => {
                    const icon = t.pnl >= 0 ? "🟢" : "🔴";
                    const pnlSign = t.pnl >= 0 ? "+" : "";
                    message += `${icon} *Trade #${t.id}* [${t.timestamp}]\n`;
                    message += `• Achat: $${t.entryPrice.toFixed(2)} ➔ Vente: $${t.exitPrice.toFixed(2)}\n`;
                    message += `• PnL: *${pnlSign}$${t.pnl.toFixed(2)}* (${pnlSign}${t.pnlPct.toFixed(2)}%)\n\n`;
                });

                bot.sendMessage(msg.chat.id, message, { parse_mode: "Markdown" });
            });

            // Commande /ping
            bot.onText(/\/ping/, (msg) => {
                if (!isAuthorized(msg)) return;
                const uptimeSeconds = Math.floor((new Date() - startTime) / 1000);
                const hours = Math.floor(uptimeSeconds / 3600);
                const minutes = Math.floor((uptimeSeconds % 3600) / 60);
                const seconds = uptimeSeconds % 60;

                bot.sendMessage(
                    msg.chat.id, 
                    `🏓 *Pong !* Bot actif.\n⏱️ Uptime: ${hours}h ${minutes}m ${seconds}s\n🌐 Mode: \`${config.tradingMode.toUpperCase()}\``, 
                    { parse_mode: "Markdown" }
                );
            });

        } catch (err) {
            console.error("❌ Erreur d'initialisation Telegram :", err.message);
        }
    } else {
        console.log("⚠️ Telegram non configuré (TELEGRAM_BOT_TOKEN ou TELEGRAM_CHAT_ID manquant).");
    }
}

export function sendTelegramAlert(message) {
    if (bot && config.telegram.chatId) {
        bot.sendMessage(config.telegram.chatId, message).catch(err => {
            console.error("❌ Erreur lors de l'envoi du message Telegram:", err.message);
        });
    }
}
