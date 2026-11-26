/**
 * Module d'intelligence artificielle locale (Point 4)
 * 
 * PRINCIPE : Au lieu d'utiliser des API payantes comme OpenAI, l'idée est de faire
 * tourner un petit serveur Python en local (ex: FastAPI ou Flask) sur votre machine.
 * Ce serveur Python charge un modèle de Machine Learning léger (ex: scikit-learn, 
 * Random Forest ou un petit réseau de neurones PyTorch) préalablement entraîné
 * sur les données de Binance.
 * 
 * Le bot Node.js se contente d'envoyer les prix récents à ce serveur via une simple
 * requête HTTP, et reçoit en retour un signal (ACHAT/VENTE/NEUTRE).
 * 
 * AVANTAGES : 
 * - 0 frais (tourne sur localhost).
 * - Modèle privé et sécurisé.
 * - Le bot Node.js reste léger et performant.
 */

export async function getLocalMLSignal(priceHistory) {
    try {
        // Envoi des X dernières bougies à notre API Python locale (Port 5000 par défaut)
        // L'API Python n'existe pas encore dans ce repo, donc cette fonction
        // renverra 'null' silencieusement pour le moment.
        const response = await fetch("http://127.0.0.1:5000/predict", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                features: priceHistory // On envoie les 250 derniers prix
            }),
            signal: AbortSignal.timeout(2000) // Timeout de 2s max pour ne pas bloquer le bot
        });

        if (!response.ok) return null;

        const data = await response.json();
        // data.signal devrait être "ACHAT", "VENTE", ou "NEUTRE"
        return data.signal;

    } catch (error) {
        // Si le serveur Python n'est pas lancé, on ignore l'erreur pour que 
        // le bot continue d'utiliser ses indicateurs classiques (EMA/RSI).
        return null; 
    }
}
