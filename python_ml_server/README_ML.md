# 🧠 Serveur IA & Machine Learning Local pour le Bot ETH

Ce dossier contient l'infrastructure d'Intelligence Artificielle Locale permettant d'entraîner et d'exécuter des modèles de Machine Learning directement sur votre machine, sans abonnement ni frais cloud (OpenAI, AWS, etc.).

---

## 1. Installation des Dépendances Python

Assurez-vous d'avoir Python 3.8+ et votre environnement virtuel activé :

```bash
cd python_ml_server
source venv/bin/activate
pip install -r requirements.txt
```

---

## 2. Entraîner son propre Modèle IA (100% Gratuit)

Un script autonome `train_model.py` est fourni pour entraîner un modèle **Random Forest** (Scikit-Learn) sur les données réelles de Binance :

```bash
python train_model.py
```

### Ce que fait ce script :
1. Télécharge 1 000 bougies historiques de 15 minutes via l'API publique Binance.
2. Calcule 5 caractéristiques clés (Features) :
   - Rendements instantanés
   - Volatilité statistique glissante
   - Momentum (accélération du prix)
   - Écart relatif entre moyennes mobiles (SMA 10 & SMA 30)
   - Distance du prix par rapport à sa SMA 10
3. Entraîne un classifieur `RandomForestClassifier` et normalise les données avec `StandardScaler`.
4. Affiche le rapport de précision (Accuracy & F1-Score).
5. Sauvegarde automatiquement `model.pkl` et `scaler.pkl`.

---

## 3. Démarrage du Serveur d'Inférence (FastAPI)

Lancez l'API avec Uvicorn :

```bash
uvicorn app:app --port 5000 --reload
```

Le serveur démarrera sur `http://127.0.0.1:5000` :
- Si `model.pkl` est présent : il utilise vos prédictions Machine Learning.
- Si aucun modèle n'est encore entraîné : il bascule automatiquement en mode **Heuristique** (moteur de score) sans interruption de service !

---

## 4. Test et Dialogue avec le Bot Node.js

1. Laissez le serveur Python tourner dans un premier terminal.
2. Lancez le bot Node.js dans un second terminal : `npm start`.
3. Le bot Node.js envoie à chaque tick la file des prix à `http://127.0.0.1:5000/predict` et affiche en temps réel l'avis de l'IA locale !
