"""
Script d'entraînement Machine Learning local et 100% gratuit pour le Bot ETH.
Télécharge l'historique Binance, calcule les features, entraîne un Random Forest
et exporte model.pkl et scaler.pkl.
"""

import os
import requests
import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, accuracy_score

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.pkl")
SCALER_PATH = os.path.join(os.path.dirname(__file__), "scaler.pkl")

def fetch_binance_history(symbol="ETHUSDT", interval="15m", limit=1000):
    print(f"📥 Téléchargement de {limit} bougies ({interval}) depuis Binance...")
    url = f"https://api.binance.com/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}"
    res = requests.get(url, timeout=10)
    res.raise_for_status()
    raw = res.json()
    
    df = pd.DataFrame(raw, columns=[
        "open_time", "open", "high", "low", "close", "volume",
        "close_time", "quote_volume", "trades", "taker_buy_base", "taker_buy_quote", "ignore"
    ])
    df["close"] = df["close"].astype(float)
    df["volume"] = df["volume"].astype(float)
    return df[["close", "volume"]]

def build_features(df):
    """
    Extrait les mêmes caractéristiques que le serveur d'inférence en direct.
    """
    data = df.copy()
    data["returns"] = data["close"].pct_change()
    data["volatility"] = data["returns"].rolling(window=10).std()
    data["momentum"] = data["close"] - data["close"].shift(10)
    data["sma_10"] = data["close"].rolling(window=10).mean()
    data["sma_30"] = data["close"].rolling(window=30).mean()
    data["sma_diff"] = (data["sma_10"] - data["sma_30"]) / data["sma_30"]
    data["price_to_sma10"] = (data["close"] - data["sma_10"]) / data["sma_10"]

    # Cible : Variation sur les 4 bougies futures (1h en horizon 15m)
    # 1: Achat si hausse > +0.3%
    # -1: Vente si baisse < -0.3%
    # 0: Neutre
    future_return = (data["close"].shift(-4) - data["close"]) / data["close"]
    conditions = [
        future_return > 0.003,
        future_return < -0.003
    ]
    choices = [1, -1]
    data["target"] = np.select(conditions, choices, default=0)

    # Nettoyage des NaN dus aux rolling windows et lookahead
    data = data.dropna()
    feature_cols = ["returns", "volatility", "momentum", "sma_diff", "price_to_sma10"]
    
    return data[feature_cols], data["target"]

def main():
    print("🚀 Démarrage du pipeline d'entraînement IA (Zéro frais cloud)...")
    try:
        df = fetch_binance_history()
    except Exception as e:
        print(f"❌ Erreur lors de la récupération des données : {e}")
        return

    X, y = build_features(df)
    print(f"📊 Données préparées : {len(X)} échantillons avec 5 caractéristiques.")
    print(f"Distribution des classes : {dict(pd.Series(y).value_counts())}")

    # Split Train / Test chronologique (pas de shuffle pour éviter le data leakage temporel)
    split_index = int(len(X) * 0.8)
    X_train, X_test = X.iloc[:split_index], X.iloc[split_index:]
    y_train, y_test = y.iloc[:split_index], y.iloc[split_index:]

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    print("🧠 Entraînement du modèle RandomForest (Scikit-Learn)...")
    model = RandomForestClassifier(
        n_estimators=100, 
        max_depth=5, 
        min_samples_split=10,
        random_state=42
    )
    model.fit(X_train_scaled, y_train)

    y_pred = model.predict(X_test_scaled)
    acc = accuracy_score(y_test, y_pred)
    print(f"🎯 Précision sur les données de test : {acc * 100:.2f}%")
    print("\nRapport de classification :")
    print(classification_report(y_test, y_pred, zero_division=0))

    # Sauvegarde des artéfacts
    joblib.dump(model, MODEL_PATH)
    joblib.dump(scaler, SCALER_PATH)
    print(f"💾 Modèle sauvegardé avec succès dans : {MODEL_PATH}")
    print(f"💾 Scaler sauvegardé avec succès dans : {SCALER_PATH}")
    print("✨ Le serveur FastAPI chargera automatiquement ce modèle au prochain démarrage !")

if __name__ == "__main__":
    main()
