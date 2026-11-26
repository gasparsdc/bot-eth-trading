# 🏗️ Architecture, Structure des Fichiers et Explication du Code

Ce document détaille l'organisation complète du projet, la responsabilité de chaque dossier et fichier, ainsi que le fonctionnement interne des algorithmes et des flux de données.

---

## 📑 Table des Matières

1. [Philosophie Architecturale](#1-philosophie-architecturale)
2. [Arborescence Complète du Projet](#2-arborescence-complète-du-projet)
3. [Explication Détaillée Fichier par Fichier](#3-explication-détaillée-fichier-par-fichier)
   - [A. Racine du Projet](#a-racine-du-projet)
   - [B. Cœur du Bot (Dossier `src/`)](#b-cœur-du-bot-dossier-src)
   - [C. Modules Avancés (Dossier `src/advanced/`)](#c-modules-avancés-dossier-srcadvanced)
   - [D. Cerveau IA Local (Dossier `python_ml_server/`)](#d-cerveau-ia-local-dossier-python_ml_server)
4. [Cycle de Vie d'un Ordre de Trading (State Machine)](#4-cycle-de-vie-dun-ordre-de-trading-state-machine)
5. [Flux de Données Global (Data Flow)](#5-flux-de-données-global-data-flow)

---

## 1. Philosophie Architecturale

Le projet repose sur une architecture **modulaire, découplée et résiliente** :
- **Node.js (ES Modules)** est le chef d'orchestre : il gère les flux asynchrones temps réel, les connexions Web3 (Ethers.js v6), les calculs financiers rapides et l'interface utilisateur Telegram.
- **Python (FastAPI + Pandas + Scikit-Learn)** agit comme un sous-traitant d'Intelligence Artificielle pure : il calcule des métriques statistiques avancées (Feature Engineering) et émet des prédictions probabilistes.
- **Tolérance aux pannes (Fail-Safe)** : Si le serveur Python est éteint ou inaccessible, Node.js ne plante pas ; il continue son trading en s'appuyant uniquement sur les indicateurs quantitatifs classiques (EMA/RSI).
- **Sécurité financière (Zero-Risk Default)** : Le mode par défaut est le **Paper Trading** (simulation intégrale en mémoire) évitant tout risque de perte involontaire.

---

## 2. Arborescence Complète du Projet

```text
projet-5 bot-eth-trading/
│
├── .env.example                     # Modèle documenté des variables d'environnement
├── .env                             # Configuration locale active (ignorée par Git)
├── .gitignore                       # Règles d'exclusion Git (sécurité des clés, venv, caches)
├── package.json                     # Métadonnées, dépendances Node.js et scripts de lancement
├── package-lock.json                # Verrouillage exact des versions npm
├── history.csv                      # Journal persistant des signaux et prix (généré au runtime)
├── dashboard.html                   # Interface graphique interactive (Dashboard V4)
├── README.md                        # Documentation générale du projet
├── INSTRUCTIONS_FONCTIONNEMENT.md   # Guide pas-à-pas d'installation et de manipulation
├── STRUCTURE_CODE.md                # Ce document (explication technique et code)
├── architecture_roadmap.md          # Schémas Mermaid, roadmap V4 et glossaire financier
│
├── python_ml_server/                # --- CERVEAU MACHINE LEARNING (PYTHON) ---
│   ├── requirements.txt             # Dépendances Python (FastAPI, Pandas, Scikit-Learn, Joblib)
│   ├── app.py                       # API d'inférence FastAPI (/predict) avec repli heuristique
│   ├── train_model.py               # Pipeline autonome d'entraînement sur données Binance
│   ├── README_ML.md                 # Documentation dédiée à l'apprentissage automatique
│   ├── model.pkl                    # Modèle Random Forest entraîné (généré par train_model.py)
│   └── scaler.pkl                   # Normaliseur StandardScaler (généré par train_model.py)
│
└── src/                             # --- CŒUR DU BOT (NODE.JS) ---
    ├── index.js                     # Point d'entrée, boucle de décision et gestion du warmup
    ├── config.js                    # Chargement, parsing et validation des configurations
    ├── provider.js                  # Initialisation des providers RPC Ethers.js et du Wallet
    ├── price.js                     # Oracles de prix Chainlink (Smart Contract AggregatorV3)
    ├── indicators.js                # Calcul des EMA (20/50/200) et du RSI (14)
    ├── paperTrading.js              # Portefeuille virtuel, simulation des frais et Drawdown
    ├── trade.js                     # Routage et exécution Uniswap V2 (Slippage, Gas, Swaps)
    ├── telegram.js                  # Bot Telegram interactif (/status, /trades, /balance)
    ├── history.js                   # Module d'écriture disque pour history.csv
    ├── backtest.js                  # Moteur de simulation rétrospective avec benchmark Buy & Hold
    ├── balance.js                   # Script utilitaire de vérification des soldes On-Chain
    ├── test-trade.js                # Script de test unitaire pour un swap d'achat
    ├── test-sell.js                 # Script de test unitaire pour un swap de vente
    │
    └── advanced/                    # --- MODULES D'EXTENSION V4 ---
        ├── ml_api.js                # Client HTTP vers le serveur Python local
        ├── dex_aggregator.js        # Architecture pour agrégation multi-DEX (1inch)
        └── short_selling.js         # Architecture pour vente à découvert (Aave Lending)
```

---

## 3. Explication Détaillée Fichier par Fichier

### A. Racine du Projet

#### `package.json`
Définit les paramètres du projet Node.js en mode `"type": "module"` (permettant la syntaxe native `import/export`).
Contient des scripts prédéfinis :
- `npm start` : Démarre le bot principal avec le mode défini dans `.env`.
- `npm run start:paper` : Force le démarrage en mode simulation sans risque.
- `npm run start:live` : Force le démarrage en mode transactions réelles Sepolia.
- `npm run backtest -- <interval> <limit>` : Lance le moteur de simulation historique.
- `npm run balance` : Exécute l'inspection des soldes du wallet.

#### `history.csv`
Fichier de journalisation créé automatiquement lors de l'exécution du bot. Chaque ligne enregistre :
- `timestamp` : Horodatage universel au format ISO 8601 (ex: `2026-11-25T19:30:00.000Z`).
- `price` : Prix spot de l'ETH relevé à cet instant.
- `signal` : Décision prise (`ACHAT`, `VENTE` ou `NEUTRE`).

#### `dashboard.html`
Interface graphique interactive et moderne (Dark Web3 theme). Elle intègre un simulateur de marché en direct avec graphique Canvas, un configurateur visuel de `.env` avec profils prédéfinis (Conservateur/Équilibré/Agressif), un lanceur de commandes en 1 clic et une maquette de simulation Telegram.

---

### B. Cœur du Bot (Dossier `src/`)

#### 1. `src/index.js` (Le Chef d'Orchestre)
C'est le fichier central du bot. Il coordonne l'ensemble des modules :
- **Warmup Historique (`warmupHistory()`)** : Au lancement, interroge l'API Binance pour récupérer instantanément 200 bougies de 15m. Cela remplit la file d'attente `priceHistoryQueue` et rend les EMA et le RSI exploitables immédiatement sans attendre 33 minutes.
- **Heartbeat & Traitement de Prix (`processPriceUpdate()`)** :
  1. Reçoit le nouveau cours de l'ETH (par polling HTTP ou événement WebSockets).
  2. Calcule les indicateurs via `indicators.js`.
  3. Interroge l'IA locale via `ml_api.js`.
  4. Évalue la condition d'**Achat** : `EMA20 > EMA50` ET `Prix > EMA200` (tendance haussière macro) ET `RSI < 70` (pas de surachat) OU avis d'achat IA.
  5. Évalue la condition de **Vente** :
     - **Hard Stop-Loss** : Prix inférieur à `prix_entree * (1 - 0.03)` (-3%).
     - **Trailing Stop dynamique** : Prix inférieur à `sommet_atteint * (1 - 0.06)` (-6% du pic).
     - **Inversion de tendance** : `EMA20 < EMA50`.
     - **Signal IA** : `VENTE`.
  6. Déclenche l'exécution (`executeRealTrade`/`executePaperTrade`), sauvegarde l'historique et émet l'alerte Telegram.

#### 2. `src/config.js` (Gestionnaire de Configuration)
- Charge les variables d'environnement avec `dotenv`.
- Valide la présence obligatoire de `RPC_URL` et `PRIVATE_KEY`.
- Centralise et type les paramètres de trading (`tradePct`, `stopLossPct`, `trailingStopPct`, `slippageTolerance`).
- Contient les adresses des smart contracts officiels sur Sepolia et Mainnet (Uniswap V2 Router, WETH, token test UNI, oracles Chainlink).

#### 3. `src/provider.js` (Couche Réseau Web3)
Initialise la bibliothèque `ethers` (v6) :
- `provider` : Connexion JSON-RPC vers le réseau de test (Sepolia).
- `mainnetProvider` : Connexion JSON-RPC vers le réseau principal (Ethereum Mainnet).
- `wsMainnetProvider` : Connexion temps réel WebSockets (si une URL `wss://` est fournie).
- `wallet` : Instance `ethers.Wallet` combinant la clé privée et le provider pour signer cryptographiquement les transactions.

#### 4. `src/price.js` (Oracle de Prix Chainlink)
Interagit avec le smart contract `AggregatorV3Interface` de Chainlink :
- Utilise la méthode on-chain `latestRoundData()` pour récupérer le cours de l'ETH avec une précision de 8 décimales.
- Convertit le résultat en nombre flottant lisible (`ethers.formatUnits(answer, 8)`).
- Prévu pour basculer automatiquement sur l'événement WebSockets `AnswerUpdated` dès qu'un nœud WSS est configuré.

#### 5. `src/indicators.js` (Moteur d'Analyse Technique)
Utilise la bibliothèque `technicalindicators` :
- **RSI (14)** : Indice de Force Relative mesurant la vitesse et l'amplitude des mouvements récents.
- **EMA 20 (Court terme)** : Moyenne Mobile Exponentielle réactive.
- **EMA 50 (Moyen terme)** : Moyenne Mobile Exponentielle de confirmation.
- **EMA 200 (Macro)** : Moyenne de fond. Si le cours est au-dessus de l'EMA 200, le marché est considéré en tendance haussière générale (Bull Market).

#### 6. `src/paperTrading.js` (Simulateur Financier Haute Fidélité)
Gère un portefeuille virtuel en mémoire (`portfolio`) :
- Capital initial : 1 000 USDC.
- Prise en compte réaliste des frais de swap Uniswap (0.3% sur chaque achat et chaque vente).
- Calcul du PnL réalisé (profits/pertes nets) et du PnL non réalisé en direct.
- Suivi du **Max Drawdown (MDD)** : Enregistre le point culminant du portefeuille (`peakBalance`) et calcule en continu le pourcentage de recul maximal par rapport à ce pic.
- Exporte la fonction `getPaperStats()` pour alimenter le bot Telegram et la console.

#### 7. `src/trade.js` (Exécuteur On-Chain Uniswap V2)
Interagit directement avec la DeFi :
- **`executeRealTrade()` (Achat)** :
  1. Lit le solde ETH disponible sur le wallet.
  2. Évalue le coût du Gas actuel (`getFeeData() * 200,000 gas limit`).
  3. Vérifie que le solde est suffisant pour payer les mineurs/validateurs.
  4. Réserve les frais de Gas et calcule le montant exact à échanger selon `config.tradePct`.
  5. Calcule le montant minimal garanti de jetons en appliquant la tolérance au slippage (`amountOutMin`).
  6. Exécute la méthode smart contract `swapExactETHForTokens`.
- **`executeRealSell()` (Vente)** :
  1. Lit le solde de jetons ERC-20 détenus.
  2. Envoie une transaction `approve()` autorisant le routeur Uniswap à prélever les jetons.
  3. Calcule le montant minimal d'ETH garanti.
  4. Exécute `swapExactTokensForETH`.

#### 8. `src/telegram.js` (Interface Mobile Interactive)
- Instancie un bot Telegram avec écoute continue (Long Polling).
- Sécurité : Vérifie que le `chat.id` de chaque message entrant correspond rigoureusement au `TELEGRAM_CHAT_ID` du propriétaire configuré dans le `.env`.
- Fournit les commandes `/status`, `/trades`, `/balance`, `/ping`, `/help`.
- Permet à `index.js` d'enregistrer une fonction `registerBotStateProvider` pour exposer l'état interne (prix, RSI, EMA, position) en lecture instantanée.

#### 9. `src/backtest.js` (Laboratoire de Backtesting V4)
- Télécharge l'historique brut des chandeliers japonais (Open, High, Low, Close, Volume) auprès de l'API REST de Binance.
- Itère bougie par bougie en recréant fidèlement l'état du bot dans le passé.
- Applique les règles d'achat, de vente, le Stop-Loss dur (3%) et le Trailing Stop (6%).
- Génère un tableau de bord comparant la performance de la stratégie face au **Buy & Hold** d'ETH, avec calcul du Profit Factor et du Max Drawdown.

---

### C. Modules Avancés (Dossier `src/advanced/`)

#### `src/advanced/ml_api.js`
Client HTTP léger utilisant `fetch` :
- Envoie un tableau des derniers prix à `http://127.0.0.1:5000/predict`.
- Équipé d'un timeout de 1 seconde : si le serveur Python met trop de temps à répondre ou s'il est éteint, le client renvoie silencieusement `null`.
- Permet au bot Node.js de fonctionner sans interruption, que l'IA soit disponible ou non.

#### `src/advanced/dex_aggregator.js`
Module préparé pour connecter l'API de 1inch Aggregator. Il permet d'interroger plusieurs pools de liquidités décentralisés simultanément pour trouver le meilleur taux d'exécution.

#### `src/advanced/short_selling.js`
Module architectural conçu pour s'interfacer avec le protocole de prêt décentralisé Aave. Il modélise les étapes de dépôt de collatéral (USDC), d'emprunt d'ETH et de revente immédiate pour parier sur la baisse du marché.

---

### D. Cerveau IA Local (Dossier `python_ml_server/`)

#### 1. `python_ml_server/train_model.py` (Pipeline d'Entraînement)
Script autonome exécuté hors-ligne :
1. Télécharge 1 000 bougies de 15 minutes sur Binance.
2. Effectue le **Feature Engineering** avec Pandas :
   - `returns` : Variation relative d'un prix au suivant.
   - `volatility` : Écart-type glissant sur 10 périodes.
   - `momentum` : Différence de prix sur 10 périodes.
   - `sma_diff` : Écart relatif entre la moyenne 10 et la moyenne 30.
   - `price_to_sma10` : Positionnement du cours par rapport à sa moyenne rapide.
3. Crée la cible d'apprentissage (`target`) : Évalue si le cours dans 4 bougies (1h) monte de plus de 0.3% (Label 1) ou baisse de plus de 0.3% (Label -1).
4. Sépare chronologiquement les données en Train (80%) et Test (20%).
5. Normalise avec `StandardScaler`.
6. Entraîne un modèle `RandomForestClassifier` (100 arbres de décision).
7. Sérialise et sauvegarde `model.pkl` et `scaler.pkl` via `joblib`.

#### 2. `python_ml_server/app.py` (Serveur d'Inférence FastAPI)
- Démarre un microservice web sur le port 5000.
- Au démarrage, détecte si `model.pkl` et `scaler.pkl` sont présents sur le disque :
  - **Si présents** : Il charge le modèle en RAM et exécute de véritables prédictions Machine Learning via `model.predict()`.
  - **Si absents** : Il bascule automatiquement sur un moteur de règles heuristiques pondérées (Scoring de tendance, volatilité et momentum).
- Expose l'endpoint `POST /predict` acceptant un JSON `{ "features": [prix1, prix2, ...] }`.

---

## 4. Cycle de Vie d'un Ordre de Trading (State Machine)

Le schéma ci-dessous illustre les transitions d'état du portefeuille géré par le bot :

```text
               ┌──────────────────────────────┐
               │         ÉTAT : CASH          │
               │ (Aucune position ouverte)    │
               │   100% USDC / 0% ETH         │
               └──────────────┬───────────────┘
                              │
                    Signal ACHAT validé ?
           (EMA20 > EMA50 ET Prix > EMA200 ET RSI < 70)
                              OU
                     (Signal IA == "ACHAT")
                              │
                              ▼
               ┌──────────────────────────────┐
               │    EXÉCUTION DE L'ACHAT      │
               │ Mode Paper: Déduction 0.3%   │
               │ Mode Live: Swap Uniswap V2   │
               └──────────────┬───────────────┘
                              │
                              ▼
               ┌──────────────────────────────┐
               │   ÉTAT : EN POSITION LONGUE  │
               │    100% ETH / 0% USDC        │
               │ Suivi continu du Stop & Pic  │
               └──────────────┬───────────────┘
                              │
               ┌──────────────┴───────────────┐
               │   Une condition de sortie    │
               │        est-elle vraie ?      │
               └──────────────┬───────────────┘
                              │
     ┌────────────────────────┼────────────────────────┐
     ▼                        ▼                        ▼
[STOP-LOSS DUR]       [TRAILING STOP]          [INVERSION TENDANCE]
Chute de 3% sous       Chute de 6% sous         EMA20 croise sous
le prix d'entrée       le plus haut atteint     EMA50 ou IA == VENTE
     │                        │                        │
     └────────────────────────┼────────────────────────┘
                              │
                              ▼
               ┌──────────────────────────────┐
               │    EXÉCUTION DE LA VENTE     │
               │ Mode Paper: Calcul du PnL    │
               │ Mode Live: Swap retour ETH   │
               └──────────────┬───────────────┘
                              │
                              ▼
               ┌──────────────────────────────┐
               │     RETOUR À L'ÉTAT CASH     │
               │   Mise à jour statistiques   │
               │   Notification Telegram      │
               └──────────────────────────────┘
```

---

## 5. Flux de Données Global (Data Flow)

```text
[Sources Externes]          [Cœur Node.js]             [Cerveau IA Python]
──────────────────          ──────────────             ───────────────────

   Binance API  ──────> warmupHistory()
 (200 bougies)         (Amorçage instantané)
                              │
   Chainlink    ──────> getEthPrice()
  (Oracle RPC)         (Nouveau cours ETH)
                              │
                              ├───────────────> POST /predict (Pandas + ML)
                              │                     │
                              │ <───────────────────┘ (Signal IA : ACHAT/VENTE)
                              │
                      calculateIndicators()
                     (RSI 14, EMA 20/50/200)
                              │
                    Arbitrage de Décision
                              │
            ┌─────────────────┴─────────────────┐
            ▼                                   ▼
    [Mode = PAPER]                      [Mode = LIVE]
  executePaperTrade()                 executeRealTrade()
   - Simulation PnL                    - Vérification Gas
   - Frais 0.3%                        - Slippage garanti
   - Calcul Drawdown                   - Swap Uniswap V2
            │                                   │
            └─────────────────┬─────────────────┘
                              ▼
                     sendTelegramAlert()
                     (Alerte smartphone)
                              │
                     saveToHistory()
                     (Écriture history.csv)
```
