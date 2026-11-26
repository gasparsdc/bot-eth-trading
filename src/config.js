import dotenv from "dotenv";
dotenv.config();

// Vérification de sécurité : on empêche le bot de démarrer s'il manque des clés vitales
if (!process.env.RPC_URL || !process.env.PRIVATE_KEY) {
    console.error("❌ ERREUR: Variables d'environnement manquantes dans le .env (RPC_URL ou PRIVATE_KEY)");
    process.exit(1);
}

export const config = {
    tradingMode: (process.env.TRADING_MODE || "paper").toLowerCase(), // "paper" ou "live"
    rpcUrl: process.env.RPC_URL,
    mainnetRpcUrl: process.env.MAINNET_RPC_URL || process.env.RPC_URL, // Fallback si non défini
    mainnetWssUrl: process.env.MAINNET_WSS_URL || "", 
    privateKey: process.env.PRIVATE_KEY,
    tradePct: parseFloat(process.env.TRADE_PCT || "0.10"), // Par défaut 10%
    slippageTolerance: parseInt(process.env.SLIPPAGE_TOLERANCE || "2", 10),
    stopLossPct: parseFloat(process.env.STOP_LOSS_PCT || "0.03"), // 3%
    trailingStopPct: parseFloat(process.env.TRAILING_STOP_PCT || "0.06"), // 6%
    rsiBuyThreshold: parseFloat(process.env.RSI_BUY_THRESHOLD || "70"),
    telegram: {
        token: process.env.TELEGRAM_BOT_TOKEN || "",
        chatId: process.env.TELEGRAM_CHAT_ID || ""
    },
    
    // Adresses de testnet Sepolia par défaut
    addresses: {
        uniswapV2Router: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
        weth: "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14",
        token: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984", // UNI
        chainlinkEthUsdSepolia: "0x694AA1769357215DE4FAC081bf1f309aDC325306",
        chainlinkEthUsdMainnet: "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419"
    }
};
