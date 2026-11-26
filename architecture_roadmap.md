# Architecture, Roadmap et Glossaire (V4)

Ce document présente l'architecture globale du Bot (V4), les interactions entre Node.js et Python, la feuille de route et le dictionnaire des termes techniques.

---

## 🧭 Architecture Actuelle du Système (V4)

```mermaid
graph TD
    %% Entités externes
    BinanceAPI[API Publique Binance\nWarmup & Backtest]:::external
    Chainlink[Chainlink Oracle\nSmart Contract]:::external
    Uniswap[Uniswap V2\nDEX]:::external
    TelegramApp[Utilisateur Telegram\nSmartphone]:::external

    %% Modules internes Node.js
    subgraph "Core Bot (Node.js)"
        Warmup(src/index.js\nWarmup 200 bougies)
        PriceFeed(src/price.js\nChainlink Feed)
        Indicators(src/indicators.js\nEMA 20/50/200 & RSI)
        Decision(src/index.js\nArbitrage Indicateurs / IA)
        PaperTrading(src/paperTrading.js\nSimulation & Drawdown)
        Trade(src/trade.js\nOn-Chain & Gas Manager)
        Telegram(src/telegram.js\n/status, /trades, /balance)
    end

    %% Module Python Local
    subgraph "Local AI Brain (Python)"
        FastAPI(python_ml_server/app.py\nFastAPI Localhost:5000)
        MLModel(model.pkl\nRandom Forest Scikit-Learn)
        Trainer(python_ml_server/train_model.py\nEntraînement Local)
    end

    %% Flux d'initialisation et de données
    BinanceAPI -- "Warmup au boot" --> Warmup
    BinanceAPI -.-> Trainer
    Trainer -- "Génère" --> MLModel
    MLModel --> FastAPI

    Chainlink -- "Prix temps réel" --> PriceFeed
    PriceFeed --> Decision
    Decision -- "Historique des prix" --> Indicators
    Decision -- "POST /predict" --> FastAPI
    FastAPI -- "Avis IA (ACHAT/VENTE)" --> Decision
    
    Decision -- "Mode PAPER" --> PaperTrading
    Decision -- "Mode LIVE" --> Trade
    Trade -- "swapExactETHForTokens" --> Uniswap

    Decision -- "Alertes directes" --> Telegram
    Telegram -- "Notifications" --> TelegramApp
    TelegramApp -- "/status, /trades, /balance" --> Telegram

    classDef external fill:#2c3e50,stroke:#f1c40f,stroke-width:2px,color:white;
```

---

## 🔮 Roadmap & Prochaines Évolutions (Dossier `src/advanced/`)

### 1. Routage Multi-DEX via Aggrégateur 1inch (`src/advanced/dex_aggregator.js`)
* **Objectif** : Remplacer l'appel direct à Uniswap V2 par l'API de 1inch.
* **Bénéfice** : 1inch découpe automatiquement vos ordres entre plusieurs plateformes (Uniswap V3, Curve, Balancer) pour réduire le glissement de prix (Slippage) et maximiser le nombre de jetons reçus.

### 2. Vente à Découvert via Aave (`src/advanced/short_selling.js`)
* **Objectif** : Permettre au bot de générer des profits même en période de marché baissier prolongé.
* **Fonctionnement** :
  1. Le bot dépose de l'USDC en garantie sur Aave.
  2. Il emprunte de l'ETH et le vend immédiatement au prix fort.
  3. Lorsque le prix baisse, il rachète l'ETH moins cher, le rend à Aave et conserve la différence.

```mermaid
sequenceDiagram
    participant Bot
    participant Aave (Lending)
    participant DEX (Uniswap)
    
    Note over Bot: Signal de baisse confirmé
    Bot->>Aave (Lending): Dépose 3000 USDC en Collatéral
    Aave (Lending)-->>Bot: Prête 1 ETH
    Bot->>DEX (Uniswap): Vend 1 ETH à $3000
    DEX (Uniswap)-->>Bot: Reçoit 3000 USDC
    Note over Bot,DEX (Uniswap): L'ETH chute à $2200
    Bot->>DEX (Uniswap): Rallonge 2200 USDC pour racheter 1 ETH
    Bot->>Aave (Lending): Rembourse 1 ETH + Intérêts
    Note over Bot: Conserve ~800 USDC de profit net !
```

---

## 📖 Glossaire et Termes Techniques

* **Warmup (Amorçage)** : Pré-chargement des données historiques au démarrage du bot pour éviter d'attendre 200 ticks (plus de 33 minutes) avant que les indicateurs mathématiques soient calculables.
* **Paper Trading** : Mode de simulation financière dans lequel le bot exécute des transactions virtuelles en temps réel (avec portefeuille fictif, déduction des frais de 0.3% et suivi de PnL) sans risquer de vrais fonds.
* **Max Drawdown (MDD)** : La pire baisse enregistrée par le portefeuille entre un sommet historique et son point le plus bas. C'est l'indicateur universel de gestion du risque.
* **Profit Factor** : Ratio mathématique entre la somme de tous les gains bruts et la somme de toutes les pertes brutes. Un ratio > 1.5 indique une stratégie robuste.
* **Buy & Hold (Benchmark)** : Stratégie passive consistant à acheter et conserver l'actif. Tout algorithme de trading doit être comparé à ce benchmark pour savoir s'il apporte de la "surperformance" (Alpha).
* **Random Forest** : Algorithme d'apprentissage automatique supervisé composé d'une multitude d'arbres de décision pour prédire avec robustesse l'orientation d'un actif.
* **Feature Engineering** : L'art de transformer des données brutes (les prix de clôture) en signaux statistiques pertinents pour l'IA (volatilité, écarts de moyennes mobiles, momentum).
* **Slippage (Tolérance de glissement)** : Écart maximal toléré entre le prix espéré au moment de la décision et le prix réellement exécuté sur la blockchain.
* **Trailing Stop (Stop suiveur)** : Niveau de vente automatique qui remonte au fur et à mesure que le prix monte, et reste fixe en cas de baisse, protégeant ainsi les plus-values déjà acquises.
