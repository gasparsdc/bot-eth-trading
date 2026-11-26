import os
from fastapi import FastAPI
from pydantic import BaseModel
from typing import List
import numpy as np
import pandas as pd
import joblib

app = FastAPI(title="Bot ETH - Local AI Brain")

class PriceData(BaseModel):
    features: List[float]

# ----------------------------------------------------------------------
# CHARGEMENT AUTOMATIQUE DU MODÈLE ENTRAÎNÉ
# ----------------------------------------------------------------------
MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.pkl")
SCALER_PATH = os.path.join(os.path.dirname(__file__), "scaler.pkl")

ml_model = None
ml_scaler = None

if os.path.exists(MODEL_PATH) and os.path.exists(SCALER_PATH):
    try:
        ml_model = joblib.load(MODEL_PATH)
        ml_scaler = joblib.load(SCALER_PATH)
        print("✅ Modèle Machine Learning chargé avec succès (model.pkl + scaler.pkl).")
    except Exception as e:
        print(f"⚠️ Erreur lors du chargement du modèle : {e}. Repli sur l'heuristique.")
else:
    print("ℹ️ Aucun modèle .pkl trouvé. Le serveur tourne en mode Heuristique (Score).")
    print("💡 Lancez `python train_model.py` pour entraîner votre propre modèle ML local !")

@app.get("/")
def read_root():
    mode = "Machine Learning (RandomForest)" if ml_model is not None else "Heuristique (Scoring)"
    return {
        "status": "En ligne",
        "mode": mode,
        "message": "Le cerveau IA est actif et attend les données sur /predict"
    }

@app.post("/predict")
def predict_signal(data: PriceData):
    prices = data.features

    if len(prices) < 50:
        return {"signal": "NEUTRE", "confidence": 0.0}

    # 1. Feature Engineering (Pandas)
    df = pd.DataFrame(prices, columns=["close"])
    df['returns'] = df['close'].pct_change()
    
    current_price = df['close'].iloc[-1]
    last_return = df['returns'].iloc[-1]
    volatility = df['returns'].rolling(window=10).std().iloc[-1]
    momentum = df['close'].iloc[-1] - df['close'].iloc[-10]
    sma_10 = df['close'].rolling(window=10).mean().iloc[-1]
    sma_30 = df['close'].rolling(window=30).mean().iloc[-1]
    sma_diff = (sma_10 - sma_30) / sma_30 if sma_30 != 0 else 0
    price_to_sma10 = (current_price - sma_10) / sma_10 if sma_10 != 0 else 0

    # 2. Inférence Machine Learning (si modèle disponible)
    if ml_model is not None and ml_scaler is not None:
        try:
            raw_features = [[last_return, volatility, momentum, sma_diff, price_to_sma10]]
            scaled_features = ml_scaler.transform(raw_features)
            prediction = ml_model.predict(scaled_features)[0]

            signal_map = {1: "ACHAT", -1: "VENTE", 0: "NEUTRE"}
            signal = signal_map.get(prediction, "NEUTRE")

            print(f"[IA ML] Prix: ${current_price:.2f} | Prédiction RandomForest: {signal}")
            return {"signal": signal, "source": "machine_learning"}
        except Exception as e:
            print(f"⚠️ Erreur prédiction ML ({e}), bascule sur l'heuristique.")

    # 3. Repli : Moteur Heuristique de Scoring
    ai_score = 0
    if sma_10 > sma_30:
        ai_score += 1
    elif sma_10 < sma_30:
        ai_score -= 1
        
    if momentum > (current_price * 0.002):
        ai_score += 1
    elif momentum < -(current_price * 0.002):
        ai_score -= 1
        
    if ai_score >= 2:
        signal = "ACHAT"
    elif ai_score <= -2:
        signal = "VENTE"
    else:
        signal = "NEUTRE"

    print(f"[IA Heuristique] Prix: ${current_price:.2f} | Vol: {volatility:.4f} | Momentum: {momentum:.2f} | Score: {ai_score} -> {signal}")
    return {"signal": signal, "source": "heuristic"}
