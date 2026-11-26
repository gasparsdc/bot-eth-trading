# ETH Trading Bot (V4)

Bot de trading algorithmique 100% autonome pour Ethereum, développé en **Node.js** avec un cerveau d'**Intelligence Artificielle Locale (Python / FastAPI)**.

Le projet permet d'analyser le marché en temps réel (Chainlink WebSockets / Polling), d'exécuter des stratégies intelligentes combinant indicateurs quantitatifs (EMA 20/50/200, RSI) et Machine Learning, de simuler en direct (Paper Trading avec suivi de performance) ou de passer des ordres réels sur Uniswap avec gestion stricte du risque.

> **Disclaimer**
>
> Ce projet est fourni à des fins éducatives et de recherche. Les performances passées ou en simulation ne garantissent aucun rendement futur. Le trading de crypto-actifs comporte un risque élevé de perte en capital.

---

## 🚀 Fonctionnalités Majeures (V4)

1. **⚡ Démarrage Instantané (Warmup Historique)** : Fin des 33 minutes d'attente au lancement. Le bot télécharge automatiquement les 200 dernières bougies au démarrage pour initialiser les indicateurs dès la première seconde.
2. **🛡️ Double Mode : Paper Trading vs Live Trading** : 
   - `TRADING_MODE=paper` (par défaut) : Simulation complète sans risque avec portefeuille virtuel de 1 000 USDC, calcul des frais réels et suivi du Max Drawdown.
   - `TRADING_MODE=live` : Exécution on-chain sur Uniswap avec estimation dynamique du Gas et protection Slippage.
3. **🧠 Machine Learning Local 100% Gratuit** :
   - Pipeline de Data Science (Pandas) : Rendements, Volatilité, Momentum, Écarts SMA.
   - Script d'entraînement autonome (`python train_model.py`) entraînant un `RandomForestClassifier` (Scikit-Learn) sur les données Binance en local (0€ de frais).
   - Serveur d'inférence FastAPI (`app.py`) avec détection automatique du modèle et repli heuristique.
4. **📱 Bot Telegram Haute Définition** :
   - `/status` : Tableau de bord en direct (prix, EMA, RSI, position en cours, PnL flottant, avis IA).
   - `/trades` : Historique des 5 dernières transactions avec calcul des gains/pertes.
   - `/balance` : Soldes réels on-chain (ETH Sepolia) et virtuels (Paper).
   - `/ping` et `/help` : Contrôle de disponibilité et documentation.
5. **📊 Backtester Quantitatif V4** :
   - Comparaison automatique avec le benchmark **Buy & Hold** d'ETH.
   - Calcul du **Max Drawdown (MDD)** et du **Profit Factor**.
   - Prise en compte du Stop-Loss dur (3%) et du Trailing Stop (6%).

---

## 📚 Guides & Documentation Spécialisée

Pour faciliter la prise en main et la compréhension intégrale du projet, des guides dédiés ont été rédigés :
* 📘 **[INSTRUCTIONS_FONCTIONNEMENT.md](file:///home/gaspar/Documents/antigravity-projets/projet-5%20bot-eth-trading/INSTRUCTIONS_FONCTIONNEMENT.md)** : Guide exhaustif pas-à-pas pour configurer les variables `.env`, lancer le bot en Paper ou Live, entraîner l'IA locale, paramétrer Telegram et résoudre les erreurs courantes.
* 🏗️ **[STRUCTURE_CODE.md](file:///home/gaspar/Documents/antigravity-projets/projet-5%20bot-eth-trading/STRUCTURE_CODE.md)** : Analyse détaillée de l'arborescence, explication fichier par fichier, rôle des fonctions, diagramme de machine à états et flux de données.
* 🧭 **[architecture_roadmap.md](file:///home/gaspar/Documents/antigravity-projets/projet-5%20bot-eth-trading/architecture_roadmap.md)** : Diagrammes Mermaid du système, feuille de route vers le multi-DEX (1inch) et le short selling (Aave), et glossaire financier.

---

## ⚙️ Prérequis

* **Node.js** (v18+)
* **Python** (v3.8+) pour le module d'intelligence artificielle locale
* Un point d'accès RPC Ethereum (ex: Infura, Alchemy, ou RPC publics)
* Un bot Telegram (gratuit via `@BotFather`)

---

## 🔧 Installation & Démarrage Rapide

### 1. Installation de l'application Node.js
```bash
# Cloner le dépôt et installer les dépendances
npm install

# Créer votre fichier d'environnement
cp .env.example .env
```

### 2. Configuration du `.env`
Ouvrez `.env` et ajustez les paramètres souhaités :
```env
TRADING_MODE=paper # "paper" (recommandé pour débuter) ou "live"
TRADE_PCT=0.10 # 10% du portefeuille par trade
SLIPPAGE_TOLERANCE=2 # Tolérance au slippage (2%)
STOP_LOSS_PCT=0.03 # Stop-loss à 3%
TRAILING_STOP_PCT=0.06 # Trailing stop à 6%

# Telegram (Optionnel)
TELEGRAM_BOT_TOKEN=votre_token_botfather
TELEGRAM_CHAT_ID=votre_chat_id_userinfobot
```

### 3. (Optionnel) Démarrer le Cerveau IA Python
```bash
cd python_ml_server

# Créer et activer l'environnement virtuel
python3 -m venv venv
source venv/bin/activate

# Installer les dépendances
pip install -r requirements.txt

# (Optionnel) Entraîner votre propre modèle local
python train_model.py

# Lancer le serveur d'inférence
uvicorn app:app --port 5000 --reload
```

### 4. Démarrer le Bot de Trading
Dans un terminal à la racine du projet :
```bash
# Lancement en Paper Trading (simulation)
npm start
# ou
npm run start:paper

# Lancement en Mode Réel (Sepolia)
npm run start:live
```

---

## 🔬 Commandes Disponibles

| Commande | Action |
| :--- | :--- |
| `npm start` | Démarre le bot avec les paramètres du `.env` |
| `npm run gui` | Ouvre l'interface graphique interactive (Dashboard HTML) |
| `npm run start:paper` | Force le démarrage en mode simulation |
| `npm run start:live` | Force le démarrage en mode on-chain réel |
| `npm run backtest -- 15m 1000` | Lance un backtest sur 1000 bougies de 15 minutes |
| `npm run balance` | Vérifie les soldes réels en ETH et tokens du wallet |
| `npm run test:trade` | Teste un ordre d'achat direct sur le réseau de test |
| `npm run test:sell` | Teste un ordre de revente direct |

---

## 📱 Utilisation des Commandes Telegram

Une fois configuré avec votre `TELEGRAM_BOT_TOKEN`, envoyez simplement ces commandes à votre bot :
- `/status` : Vue d'ensemble du marché, indicateurs techniques, PnL et avis IA.
- `/balance` : Soldes on-chain et soldes Paper Trading.
- `/trades` : Liste détaillée des 5 dernières positions clôturées.
- `/ping` : Vérification de l'état de santé et de l'uptime du serveur.
- `/help` : Aide et liste des commandes.

---

## 🧠 Architecture du Projet

```text
├── .env.example                # Modèle des variables d'environnement
├── package.json                # Dépendances et scripts de lancement
├── python_ml_server/           # Module d'Intelligence Artificielle Locale
│   ├── app.py                  # API d'inférence FastAPI (/predict)
│   ├── train_model.py          # Pipeline d'entraînement Scikit-Learn
│   ├── requirements.txt        # Dépendances Python (FastAPI, Pandas, Scikit-Learn)
│   └── README_ML.md            # Documentation spécifique au ML
└── src/                        # Cœur du bot en Node.js
    ├── index.js                # Boucle principale, warmup et gestion des signaux
    ├── config.js               # Centralisation des configurations
    ├── indicators.js           # Calculs mathématiques (EMA 20/50/200, RSI 14)
    ├── paperTrading.js         # Moteur de simulation, calcul de PnL et Drawdown
    ├── price.js                # Flux de prix Chainlink (WebSockets & Polling)
    ├── provider.js             # Connexions RPC Ethereum et Wallet
    ├── trade.js                # Exécution sécurisée Uniswap (Slippage, Gas)
    ├── telegram.js             # Gestionnaire du bot et des commandes Telegram
    └── advanced/               # Modules d'extension (1inch, Aave, ML Client)
```

---

## ⚠️ Recommandations de Sécurité

- **Gestion des Clés** : Ne commitez jamais votre clé privée. Le fichier `.env` est strictement ignoré par `.gitignore`.
- **VPN & Connexions** : Si vous utilisez un VPN, assurez-vous qu'il ne bloque pas les WebSockets persistants. En cas de blocage d'IP par l'API Binance lors du backtest, changez simplement de serveur sur votre VPN.

## 📜 Licence
Projet distribué sous la licence MIT.
