# 📘 Guide Complet & Instructions de Fonctionnement

Ce guide pas-à-pas explique en détail comment configurer, exécuter, tester et exploiter le bot de trading Ethereum dans tous ses modes opérationnels.

---

## 📑 Table des Matières

1. [Prérequis & Installation](#1-prérequis--installation)
2. [Configuration des Variables d'Environnement (.env)](#2-configuration-des-variables-denvironnement-env)
3. [Configuration du Bot Telegram](#3-configuration-du-bot-telegram)
4. [Les Différents Modes de Lancement](#4-les-différents-modes-de-lancement)
   - [A. Mode Paper Trading (Simulation sans risque)](#a-mode-paper-trading-simulation-recommandée)
   - [B. Mode Live Trading (Transactions On-Chain)](#b-mode-live-trading-sur-réseau-de-test-sepolia)
   - [C. Cerveau IA Python & Machine Learning Local](#c-cerveau-ia-python--machine-learning-local)
   - [D. Backtesting Quantitatif V4](#d-backtesting-quantitatif-v4)
   - [E. Scripts de Diagnostic & Tests](#e-scripts-de-diagnostic--tests)
5. [Guide des Commandes Telegram](#5-guide-des-commandes-telegram)
6. [Dépannage & Résolution des Problèmes Fréquents](#6-dépannage--résolution-des-problèmes-fréquents)
7. [Checklist de Sécurité](#7-checklist-de-sécurité)

---

## 1. Prérequis & Installation

### Logiciels requis :
- **Node.js** : Version 18.0.0 ou supérieure (`node -v` pour vérifier).
- **Python** : Version 3.9 ou supérieure (`python3 --version` pour vérifier).
- **Git** : Pour versionner votre projet.

### Installation des dépendances Node.js :
Ouvrez un terminal dans le dossier racine du projet et tapez :
```bash
npm install
```

### Installation du serveur Python (Intelligence Artificielle) :
Dans un second terminal :
```bash
cd python_ml_server
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

---

## 2. Configuration des Variables d'Environnement (.env)

À la racine du projet, un fichier modèle [.env.example](file:///home/gaspar/Documents/antigravity-projets/projet-5%20bot-eth-trading/.env.example) est fourni.
Si ce n'est pas déjà fait, créez votre fichier `.env` :
```bash
cp .env.example .env
```

### Détail de chaque variable du fichier `.env` :

```env
# ==========================================
# 1. CONFIGURATION DU RÉSEAU BLOCKCHAIN
# ==========================================
# RPC Sepolia utilisé pour envoyer les transactions et lire les oracles
RPC_URL=https://ethereum-sepolia-rpc.publicnode.com

# RPC Mainnet (Ethereum réel) utilisé pour les lectures de prix réels
MAINNET_RPC_URL=https://cloudflare-eth.com

# URL WebSockets Mainnet (optionnelle - si vide, le bot passe en Polling HTTP toutes les 10s)
# Exemple : wss://eth-mainnet.g.alchemy.com/v2/VOTRE_CLE
MAINNET_WSS_URL=

# ==========================================
# 2. SÉCURITÉ DU PORTEFEUILLE
# ==========================================
# Clé privée du wallet Ethereum (format 0x... avec 64 caractères hexadécimaux)
# ATTENTION : Ne mettez JAMAIS la clé privée de votre wallet principal contenant des fonds réels !
# Utilisez un wallet secondaire créé pour Sepolia.
PRIVATE_KEY=0x1111111111111111111111111111111111111111111111111111111111111111

# ==========================================
# 3. PARAMÈTRES DU MOTEUR DE TRADING
# ==========================================
# Mode opératoire : "paper" (simulation) ou "live" (transactions on-chain réelles)
TRADING_MODE=paper

# Pourcentage du solde liquide investi à chaque achat (0.10 = 10%)
TRADE_PCT=0.10

# Tolérance au glissement de prix sur Uniswap en % (recommandé : 2%)
SLIPPAGE_TOLERANCE=2

# Stop-Loss dur : Vente immédiate si le cours chute de 3% sous le prix d'achat
STOP_LOSS_PCT=0.03

# Trailing Stop : Vente automatique si le cours baisse de 6% par rapport à son point le plus haut
TRAILING_STOP_PCT=0.06

# Seuil RSI d'invalidation d'achat : Le bot refuse d'acheter si le RSI dépasse ce seuil (surachat)
RSI_BUY_THRESHOLD=70

# ==========================================
# 4. INTÉGRATION TELEGRAM (Optionnel)
# ==========================================
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

---

## 3. Configuration du Bot Telegram

Pour recevoir les alertes sur votre smartphone et piloter le bot à distance :

1. **Obtenir le Token du Bot :**
   - Ouvrez l'application Telegram.
   - Recherchez le contact officiel **`@BotFather`**.
   - Envoyez la commande `/newbot`.
   - Donnez un nom et un identifiant unique à votre bot (ex: `MonEthTraderBot`).
   - BotFather vous renvoie un jeton d'accès (Token) semblable à : `7182938491:AAHk...`.
   - Copiez ce token dans `.env` à la ligne `TELEGRAM_BOT_TOKEN=`.

2. **Obtenir votre Chat ID personnel :**
   - Sur Telegram, recherchez le contact **`@userinfobot`**.
   - Cliquez sur "Démarrer" ou envoyez n'importe quel message.
   - Il vous répondra en vous donnant votre `Id` numérique (ex: `123456789`).
   - Copiez ce numéro dans `.env` à la ligne `TELEGRAM_CHAT_ID=`.

3. **Activer la discussion :**
   - Ouvrez la conversation avec votre propre bot créé à l'étape 1 et cliquez sur **Démarrer**.

---

## 4. Les Différents Modes de Lancement

### A. Mode Paper Trading (Simulation recommandée)
Le bot s'exécute en conditions réelles de marché sans toucher à votre portefeuille ni dépenser de Gas :
- Il utilise un capital virtuel de **1 000 USDC**.
- Il déduit les frais réels d'Uniswap (0.3% par ordre).
- Il calcule en temps réel votre Winrate, le PnL réalisé et le Drawdown.

**Commande :**
```bash
npm start
# ou explicitement :
npm run start:paper
```

> [!TIP]
> Grâce au module **Warmup**, le bot télécharge automatiquement les 200 dernières bougies 15m dès la première seconde. Vous n'avez pas besoin d'attendre 33 minutes pour voir vos indicateurs s'afficher !

---

### B. Mode Live Trading (Sur réseau de test Sepolia)
Dans ce mode, le bot envoie de vraies transactions sur la blockchain de test Ethereum Sepolia et interagit avec le Smart Contract Uniswap V2 :
1. Créez un wallet de test (ex: via MetaMask).
2. Récupérez de l'ETH Sepolia gratuit sur un Faucet (ex: [sepoliafaucet.com](https://sepoliafaucet.com)).
3. Collez la clé privée de ce wallet dans `.env` (`PRIVATE_KEY=...`).
4. Lancez le bot en mode Live :
```bash
npm run start:live
```

---

### C. Cerveau IA Python & Machine Learning Local
Le bot Node.js peut interroger un serveur Python local pour obtenir un avis prédictif basé sur l'Intelligence Artificielle.

#### 1. Entraîner votre modèle localement (100% gratuit) :
```bash
cd python_ml_server
source venv/bin/activate
python train_model.py
```
*Le script va télécharger 1 000 bougies de Binance, calculer les rendements, volatilité et momentum, entraîner un modèle `RandomForestClassifier` Scikit-Learn et générer les fichiers `model.pkl` et `scaler.pkl`.*

#### 2. Démarrer le serveur d'inférence FastAPI :
```bash
uvicorn app:app --port 5000 --reload
```
Le serveur écoute sur `http://127.0.0.1:5000`. Le bot Node.js détectera automatiquement sa présence lors de son exécution.

---

### D. Backtesting Quantitatif V4
Le backtest permet de simuler la stratégie sur des milliers de bougies historiques réelles de Binance pour évaluer sa rentabilité :

```bash
# Syntaxe : npm run backtest -- [intervalle] [nombre_bougies]

# Test sur 1000 bougies de 15 minutes (~10 jours d'historique)
npm run backtest -- 15m 1000

# Test sur 2000 bougies de 1 heure (~3 mois d'historique)
npm run backtest -- 1h 2000

# Test sur 500 bougies journalières (~1.5 an d'historique)
npm run backtest -- 1d 500
```

Le rapport de backtest affiche :
- Le capital final et le rendement en %.
- La comparaison avec le **Buy & Hold** d'ETH.
- Le **Max Drawdown (MDD)** (pire baisse subie).
- Le **Profit Factor** (Ratio Gains / Pertes).
- Le taux de réussite (Winrate).

---

### E. Scripts de Diagnostic & Tests
Des commandes npm pratiques ont été configurées dans `package.json` :

```bash
# Ouvrir le tableau de bord graphique interactif (Dashboard V4)
npm run gui

# Vérifier le solde en ETH Sepolia et en jetons ERC-20
npm run balance

# Tester une transaction d'achat express sur Sepolia
npm run test:trade

# Tester une transaction de vente express sur Sepolia
npm run test:sell
```

---

## 5. Guide des Commandes Telegram

Lorsque votre bot tourne avec Telegram activé, ouvrez votre application et envoyez ces commandes :

| Commande | Action | Description |
| :--- | :--- | :--- |
| `/status` | **Tableau de Bord** | Affiche le prix ETH en direct, le RSI, les EMA, la position en cours, le PnL flottant et l'avis de l'IA locale. |
| `/trades` | **Historique** | Liste les 5 dernières transactions clôturées avec date, prix et gains/pertes. |
| `/balance` | **Soldes** | Détaille le solde on-chain (ETH Sepolia) et le portefeuille virtuel (Paper USDC / ETH). |
| `/ping` | **Diagnostic** | Renvoie le temps de fonctionnement (uptime) et le mode de trading actif. |
| `/help` | **Aide** | Affiche la liste des commandes disponibles. |

---

## 6. Dépannage & Résolution des Problèmes Fréquents

### 1. `❌ Solde insuffisant pour couvrir les frais de Gas`
* **Cause** : Vous êtes en mode `TRADING_MODE=live` avec un portefeuille ayant 0 ETH.
* **Solution** : Basculez en `TRADING_MODE=paper` dans votre fichier `.env` ou rechargez votre adresse avec de l'ETH Sepolia gratuit via un faucet.

### 2. `⚠️ Impossible de contacter Binance pour le warmup` ou `fetch failed`
* **Cause** : Blocage d'IP par Binance (courant si vous utilisez un VPN dont l'IP a été surchargée).
* **Solution** : Changez simplement de pays ou de serveur sur votre VPN, ou désactivez-le temporairement. Le bot basculera de toute façon en collecte progressive sans crasher.

### 3. `ModuleNotFoundError: No module named 'fastapi'` (Python)
* **Cause** : Vous lancez Python sans avoir activé l'environnement virtuel.
* **Solution** :
  ```bash
  cd python_ml_server
  source venv/bin/activate
  pip install -r requirements.txt
  ```

### 4. `Telegram non configuré`
* **Cause** : Les clés `TELEGRAM_BOT_TOKEN` ou `TELEGRAM_CHAT_ID` sont vides dans `.env`.
* **Solution** : Le bot continue de fonctionner normalement dans votre terminal console, mais les alertes Telegram restent désactivées. Remplissez les deux champs pour l'activer.

---

## 7. Checklist de Sécurité

> [!CAUTION]
> Avant toute utilisation en conditions réelles :
> 1. Ne poussez **JAMAIS** votre fichier `.env` sur un dépôt public (GitHub, GitLab).
> 2. Vérifiez que `.env` apparaît bien dans le fichier `.gitignore`.
> 3. N'utilisez **JAMAIS** votre clé privée principale Ethereum contenant de vrais fonds.
> 4. Testez toujours votre stratégie pendant plusieurs jours en **Paper Trading** avant d'engager des capitaux réels.
