import { ethers } from "ethers";
import { config } from "./config.js";

// Création de la connexion au réseau pour le trading (Sepolia par défaut)
export const provider = new ethers.JsonRpcProvider(config.rpcUrl);

// Création de la connexion HTTP au Mainnet (pour requêtes classiques)
export const mainnetProvider = new ethers.JsonRpcProvider(config.mainnetRpcUrl);

// Création de la connexion WebSockets au Mainnet (pour écoute d'événements)
export const wsMainnetProvider = config.mainnetWssUrl ? new ethers.WebSocketProvider(config.mainnetWssUrl) : null;

// Initialisation du wallet
export const wallet = new ethers.Wallet(config.privateKey, provider);
