from flask import Flask, jsonify
from flask_cors import CORS
import yfinance as yf
from datetime import datetime
import traceback

app = Flask(__name__)
CORS(app) 

@app.route('/api/market-data')
def get_market_data():
    try:
        # interval="1m" ensures we get LIVE minute-by-minute data, not yesterday's close
        tickers = yf.download(
            tickers="^NSEI ^BSESN INR=X GC=F SI=F PL=F CL=F", 
            period="5d", 
            interval="1m",
            progress=False
        )

        if not tickers.empty:
            # Get the absolute most recent valid minute of trading
            closes = tickers['Close'].ffill()
            latest = closes.iloc[-1]

            usd_inr = float(latest['INR=X'])
            
            # Raw International Prices (USD per Ounce)
            gold_usd_ounce = float(latest['GC=F'])
            silver_usd_ounce = float(latest['SI=F'])
            plat_usd_ounce = float(latest['PL=F'])
            crude_usd_barrel = float(latest['CL=F'])

            # --- INDIA RETAIL MARKET MATH ---
            # International Price + 15% Import Duty + 3% GST + Local Bangalore Premium
            # Total Bangalore markup is roughly 18.5% over the international spot price
            INDIA_TAX_MULTIPLIER = 1.185 
            
            # 1 Troy Ounce = 31.1035 grams
            gold_1g_inr = ((gold_usd_ounce / 31.1035) * usd_inr) * INDIA_TAX_MULTIPLIER
            silver_1g_inr = ((silver_usd_ounce / 31.1035) * usd_inr) * INDIA_TAX_MULTIPLIER
            plat_1g_inr = ((plat_usd_ounce / 31.1035) * usd_inr) * INDIA_TAX_MULTIPLIER

            data = {
                "timestamp": datetime.now().strftime("%I:%M %p"),
                "usd_inr": round(usd_inr, 2),
                "nifty": round(float(latest['^NSEI']), 2),
                "sensex": round(float(latest['^BSESN']), 2),
                "gold_24k_1g": round(gold_1g_inr, 2),
                "gold_22k_1g": round(gold_1g_inr * 0.916, 2), # 22k is 91.6% purity
                "silver_1g": round(silver_1g_inr, 2),
                "platinum_1g": round(plat_1g_inr, 2),
                "crude": round(crude_usd_barrel * usd_inr, 2),
                "fuel": { "petrol": 102.86, "diesel": 88.94, "cng": 82.50, "lpg": 80.55 }
            }
            return jsonify(data)

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": "Failed to fetch live data"}), 500

if __name__ == '__main__':
    app.run(port=5000, debug=False)