import { ethers } from "ethers";
import { provider } from "./provider.js";
import { config } from "./config.js";

// L'ABI
const aggregatorV3InterfaceABI = [
  "function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
  "event AnswerUpdated(int256 indexed current, uint256 indexed roundId, uint256 updatedAt)"
];

// Instance HTTP classique sur Sepolia
const priceFeed = new ethers.Contract(config.addresses.chainlinkEthUsdSepolia, aggregatorV3InterfaceABI, provider);

// Instance WebSockets (Désactivée par défaut si on n'a pas de WSS Sepolia)
export const wsPriceFeed = null; 

export async function getEthPrice() {
    try {
        const roundData = await priceFeed.latestRoundData();
        const price = Number(ethers.formatUnits(roundData.answer, 8));
        return price;
    } catch (error) {
        console.error("❌ Erreur lors de la récupération du prix HTTP :", error);
    }
}
