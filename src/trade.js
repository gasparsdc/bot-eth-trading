import { ethers } from "ethers";
import { wallet } from "./provider.js";
import { config } from "./config.js";

const { uniswapV2Router, weth, token } = config.addresses;

// ABI du Routeur Uniswap
const routerABI = [
    "function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)",
    "function swapExactETHForTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) external payable returns (uint[] memory amounts)",
    "function swapExactTokensForETH(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)"
];

// ABI standard ERC-20
const erc20ABI = [
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function balanceOf(address account) external view returns (uint256)"
];

const uniswap = new ethers.Contract(uniswapV2Router, routerABI, wallet);
const tokenContract = new ethers.Contract(token, erc20ABI, wallet);

// --- FONCTION D'ACHAT SÉCURISÉE ---
export async function executeRealTrade() {
    console.log(`\n⚙️ ACHAT : Analyse du portefeuille...`);
    try {
        const balance = await wallet.provider.getBalance(wallet.address);
        
        // On vérifie le gas price actuel
        const feeData = await wallet.provider.getFeeData();
        const gasPrice = feeData.gasPrice || ethers.parseUnits("30", "gwei"); 
        
        // Estimation large du coût de la transaction (approx 200,000 gas limit)
        const estimatedGasCost = gasPrice * 200000n;
        
        console.log(`⛽ Frais de transaction estimés: ${ethers.formatEther(estimatedGasCost)} ETH`);

        if (balance <= estimatedGasCost) {
            console.log("❌ Solde insuffisant pour couvrir les frais de Gas.");
            return { success: false, reason: "Solde insuffisant pour le Gas" };
        }

        // Montant à investir = (Solde - Frais) * Pourcentage configuré
        const availableBalance = balance - estimatedGasCost;
        const pctBasisPoints = BigInt(Math.floor(config.tradePct * 100)); // ex: 0.10 * 100 = 10
        const amountInWei = (availableBalance * pctBasisPoints) / 100n;

        if (amountInWei <= 0n) {
            console.log("❌ Montant d'achat calculé trop faible.");
            return { success: false, reason: "Montant d'achat trop faible" };
        }

        console.log(`💵 Montant calculé pour l'achat: ${ethers.formatEther(amountInWei)} ETH (${config.tradePct * 100}% du solde disponible)`);

        const path = [weth, token];
        const deadline = Math.floor(Date.now() / 1000) + 60 * 10; 

        console.log("🔍 Estimation du prix sur Uniswap...");
        const amounts = await uniswap.getAmountsOut(amountInWei, path);
        const expectedTokens = amounts[1];
        
        // Slippage
        const slippageMultiplier = 100n - BigInt(config.slippageTolerance);
        const amountOutMin = (expectedTokens * slippageMultiplier) / 100n;
        
        console.log(`📊 Attente: ${ethers.formatUnits(expectedTokens, 18)} jetons.`);
        console.log(`🛡️ Minimum accepté (Slippage ${config.slippageTolerance}%) : ${ethers.formatUnits(amountOutMin, 18)} jetons.`);

        const tx = await uniswap.swapExactETHForTokens(
            amountOutMin, 
            path, 
            wallet.address, 
            deadline, 
            { value: amountInWei }
        );

        console.log(`⏳ Transaction d'achat envoyée ! Hash : ${tx.hash}`);
        await tx.wait();
        console.log(`✅ Achat confirmé !`);
        return { success: true, txHash: tx.hash };
    } catch (error) {
        console.error("❌ Échec de l'achat :", error.message);
        return { success: false, reason: error.message };
    }
}

// --- FONCTION DE VENTE ---
export async function executeRealSell() {
    console.log(`\n⚙️ VENTE : Vérification du portefeuille...`);
    try {
        const balance = await tokenContract.balanceOf(wallet.address);
        
        if (balance === 0n) {
            console.log("⚠️ Aucun token à vendre.");
            return { success: false, reason: "Aucun token à vendre" };
        }
        console.log(`💰 Solde trouvé: ${ethers.formatUnits(balance, 18)}. Préparation de la revente...`);

        console.log("🔓 Autorisation d'Uniswap (Approve)...");
        const approveTx = await tokenContract.approve(uniswapV2Router, balance);
        await approveTx.wait();
        console.log("✅ Autorisation validée.");

        const path = [token, weth];
        const deadline = Math.floor(Date.now() / 1000) + 60 * 10;

        // Estimation pour slippage sur la vente
        console.log("🔍 Estimation du prix de vente sur Uniswap...");
        const amounts = await uniswap.getAmountsOut(balance, path);
        const expectedEth = amounts[1];

        const slippageMultiplier = 100n - BigInt(config.slippageTolerance);
        const amountOutMin = (expectedEth * slippageMultiplier) / 100n;
        
        console.log(`📊 Attente: ${ethers.formatUnits(expectedEth, 18)} ETH.`);
        console.log(`🛡️ Minimum accepté (Slippage ${config.slippageTolerance}%) : ${ethers.formatUnits(amountOutMin, 18)} ETH.`);

        console.log("🚀 Envoi de la transaction de vente...");
        const swapTx = await uniswap.swapExactTokensForETH(
            balance, 
            amountOutMin,       
            path,
            wallet.address,
            deadline
        );

        console.log(`⏳ Transaction de vente envoyée ! Hash : ${swapTx.hash}`);
        await swapTx.wait();
        console.log(`✅ Vente confirmée ! Les ETH sont de retour.`);
        return { success: true, txHash: swapTx.hash };

    } catch (error) {
        console.error("❌ Échec de la vente :", error.message);
        return { success: false, reason: error.message };
    }
}