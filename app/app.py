"""
Weather Prediction Flask App
Handles ML predictions and Open-Meteo accurate weather retrieval.
"""

import os
import sys
import pickle
import numpy as np
import requests
from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app)

BASE_DIR   = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
MODEL_PATH  = os.path.join(BASE_DIR, 'models', 'model.pkl')
SCALER_PATH = os.path.join(BASE_DIR, 'models', 'scaler.pkl')

def load_artifacts():
    if not os.path.exists(MODEL_PATH) or not os.path.exists(SCALER_PATH):
        raise FileNotFoundError("Model or scaler not found. Please run train_model.py first.")
    with open(MODEL_PATH,  'rb') as f: model  = pickle.load(f)
    with open(SCALER_PATH, 'rb') as f: scaler = pickle.load(f)
    return model, scaler

model, scaler = load_artifacts()

WMO_CODES = {
    0: ("Clear Sky", "☀️", "clear"),
    1: ("Mainly Clear", "🌤️", "clear"),
    2: ("Partly Cloudy", "⛅", "clouds"),
    3: ("Overcast", "☁️", "clouds"),
    45: ("Fog", "🌫️", "fog"),
    48: ("Depositing Rime Fog", "🌫️", "fog"),
    51: ("Light Drizzle", "🌦️", "rain"),
    53: ("Moderate Drizzle", "🌦️", "rain"),
    55: ("Dense Drizzle", "🌧️", "rain"),
    56: ("Light Freezing Drizzle", "🌨️", "snow"),
    57: ("Dense Freezing Drizzle", "🌨️", "snow"),
    61: ("Slight Rain", "🌧️", "rain"),
    63: ("Moderate Rain", "🌧️", "rain"),
    65: ("Heavy Rain", "🌧️", "rain"),
    66: ("Light Freezing Rain", "🌨️", "snow"),
    67: ("Heavy Freezing Rain", "🌨️", "snow"),
    71: ("Slight Snow", "❄️", "snow"),
    73: ("Moderate Snow", "❄️", "snow"),
    75: ("Heavy Snow", "❄️", "snow"),
    77: ("Snow Grains", "❄️", "snow"),
    80: ("Slight Rain Showers", "🌦️", "rain"),
    81: ("Moderate Rain Showers", "🌧️", "rain"),
    82: ("Violent Rain Showers", "⛈️", "rain"),
    85: ("Slight Snow Showers", "🌨️", "snow"),
    86: ("Heavy Snow Showers", "🌨️", "snow"),
    95: ("Thunderstorm", "⛈️", "thunderstorm"),
    96: ("Thunderstorm with Slight Hail", "⛈️", "thunderstorm"),
    99: ("Thunderstorm with Heavy Hail", "⛈️", "thunderstorm"),
}

def get_weather_desc(code):
    return WMO_CODES.get(code, ("Unknown", "❓", "clear"))

def get_ai_suggestion(features, prediction, probability, real_weather):
    """Generate smart AI insights based on meteorological features, actual weather, and ML output."""
    alerts = []
    suggestion = "Conditions look clear. It's a great day to be outside!"
    xai_explanation = "The weather features are within normal, pleasant ranges."
    
    if features['wind_speed'] > 40:
        alerts.append("High Wind Warning")
    if features['temperature'] > 35:
        alerts.append("Extreme Heat Alert")
        suggestion = "Stay hydrated and avoid prolonged sun exposure."
    elif features['temperature'] < 0:
        alerts.append("Freezing Temperatures")
        suggestion = "Dress in heavy layers to prevent frostbite."
        
    xai_reasons = []
    if features.get('humidity', 0) > 80: xai_reasons.append(f"High humidity ({features['humidity']}%)")
    if features.get('pressure', 1010) < 1010: xai_reasons.append(f"Low pressure ({features['pressure']} hPa)")
    if features.get('cloud_cover', 0) > 70: xai_reasons.append(f"Significant cloud cover ({features['cloud_cover']}%)")
    
    if "snow" in real_weather.lower() or "freezing" in real_weather.lower():
        suggestion = "Snowy or freezing conditions expected. Drive safe and dress warmly."
        alerts.append("Snow / Ice Warning")
        
    if prediction == 1:
        if probability > 80:
            if "snow" not in real_weather.lower():
                suggestion = "Heavy rain is highly probable. Carry a sturdy umbrella and avoid low-lying areas."
            alerts.append("High Precipitation Risk")
            alerts.append("Moderate flood risk")
        else:
            if "snow" not in real_weather.lower():
                suggestion = "Light to moderate rain is possible. Keep a jacket or umbrella handy."
            
        if xai_reasons:
            xai_explanation = "The AI detected high precipitation probability primarily due to: " + ", ".join(xai_reasons) + "."
        else:
            xai_explanation = "A combination of marginal atmospheric factors leaned the model towards predicting precipitation."
    else:
        xai_explanation = "The AI detected low precipitation probability as atmospheric conditions (like humidity and pressure) are stable."
            
    if "storm" in real_weather.lower() or (features['wind_speed'] > 30 and prediction == 1):
         suggestion = "Stormy or highly turbulent conditions expected! Stay indoors if possible."
         if "Storm Alert" not in alerts: alerts.append("Storm Alert")
         xai_explanation = "Extreme wind speeds combined with precipitation indicators strongly suggest a storm."

    return {
        "suggestion": suggestion,
        "alerts": list(set(alerts)),
        "xai_explanation": xai_explanation
    }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json(force=True)
    try:
        features = np.array([[
            float(data['month']),
            float(data['temperature']),
            float(data['humidity']),
            float(data['pressure']),
            float(data['wind_speed']),
            float(data['cloud_cover']),
        ]])
        features_scaled = scaler.transform(features)
        prediction = int(model.predict(features_scaled)[0])
        probability = float(model.predict_proba(features_scaled)[0][1]) * 100

        features_dict = {
            'month': float(data['month']),
            'temperature': float(data['temperature']),
            'humidity': float(data['humidity']),
            'pressure': float(data['pressure']),
            'wind_speed': float(data['wind_speed']),
            'cloud_cover': float(data['cloud_cover']),
        }
        
        real_weather = data.get('real_weather_desc', 'Clear Sky')
        ai_insights = get_ai_suggestion(features_dict, prediction, probability, real_weather)

        return jsonify({
            'prediction': prediction,
            'label': 'Precipitation' if prediction == 1 else 'Clear',
            'confidence': round(probability, 1),
            'ai_insights': ai_insights
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/weather/current')
def current_weather():
    city = request.args.get('city')
    lat = request.args.get('lat')
    lon = request.args.get('lon')

    if not city and not (lat and lon):
        return jsonify({'error': 'City or lat/lon is required'}), 400

    try:
        if city:
            geo_url = f"https://geocoding-api.open-meteo.com/v1/search?name={city}&count=1&language=en&format=json"
            geo_res = requests.get(geo_url).json()
            if not geo_res.get('results'): return jsonify({'error': 'City not found'}), 404
            
            location = geo_res['results'][0]
            lat, lon = location['latitude'], location['longitude']
            city_name = location['name']
            country = location.get('country', '')
        else:
            nominatim_url = f"https://nominatim.openstreetmap.org/reverse?format=json&lat={lat}&lon={lon}"
            headers = {'User-Agent': 'WeatherMLApp/1.0'}
            nom_res = requests.get(nominatim_url, headers=headers).json()
            address = nom_res.get('address', {})
            city_name = address.get('city') or address.get('town') or address.get('village') or address.get('county') or 'Unknown Location'
            country = address.get('country', '')

        weather_url = (f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
                       f"&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,cloud_cover,weather_code"
                       f"&timezone=auto")
        weather_res = requests.get(weather_url).json()
        
        if 'current' not in weather_res: return jsonify({'error': 'Could not fetch weather data'}), 500
        current = weather_res['current']
        
        import datetime
        current_month = datetime.datetime.now().month
        
        desc, icon, state_class = get_weather_desc(current.get('weather_code', 0))

        features_dict = {
            'month': current_month,
            'temperature': current['temperature_2m'],
            'humidity': current['relative_humidity_2m'],
            'pressure': current['surface_pressure'],
            'wind_speed': current['wind_speed_10m'],
            'cloud_cover': current['cloud_cover']
        }
        
        features = np.array([[
            float(features_dict['month']),
            float(features_dict['temperature']),
            float(features_dict['humidity']),
            float(features_dict['pressure']),
            float(features_dict['wind_speed']),
            float(features_dict['cloud_cover']),
        ]])
        features_scaled = scaler.transform(features)
        pred = int(model.predict(features_scaled)[0])
        prob = float(model.predict_proba(features_scaled)[0][1]) * 100
        
        ai_insights = get_ai_suggestion(features_dict, pred, prob, desc)

        return jsonify({
            'city': city_name,
            'country': country,
            'lat': float(lat),
            'lon': float(lon),
            'month': current_month,
            'temperature': features_dict['temperature'],
            'humidity': features_dict['humidity'],
            'pressure': features_dict['pressure'],
            'wind_speed': features_dict['wind_speed'],
            'cloud_cover': features_dict['cloud_cover'],
            'real_weather': {
                'description': desc,
                'icon': icon,
                'state_class': state_class
            },
            'ml_prediction': {
                'rain_probability': round(prob, 1),
                'prediction': pred
            },
            'ai_insights': ai_insights
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/weather/forecast')
def weather_forecast():
    city = request.args.get('city')
    lat = request.args.get('lat')
    lon = request.args.get('lon')

    if not city and not (lat and lon):
        return jsonify({'error': 'City or lat/lon is required'}), 400

    try:
        if city:
            geo_url = f"https://geocoding-api.open-meteo.com/v1/search?name={city}&count=1&language=en&format=json"
            geo_res = requests.get(geo_url).json()
            if not geo_res.get('results'): return jsonify({'error': 'City not found'}), 404
            
            location = geo_res['results'][0]
            lat, lon = location['latitude'], location['longitude']
            city_name = location['name']
        else:
            nominatim_url = f"https://nominatim.openstreetmap.org/reverse?format=json&lat={lat}&lon={lon}"
            headers = {'User-Agent': 'WeatherMLApp/1.0'}
            nom_res = requests.get(nominatim_url, headers=headers).json()
            address = nom_res.get('address', {})
            city_name = address.get('city') or address.get('town') or 'Unknown Location'
            
        weather_url = (f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
                       f"&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max"
                       f"&timezone=auto")
                       
        weather_res = requests.get(weather_url).json()
        if 'daily' not in weather_res: return jsonify({'error': 'Could not fetch hourly weather data'}), 500

        daily = weather_res['daily']
        forecast_result = []
        for i, date in enumerate(daily['time']):
            desc, icon, state_class = get_weather_desc(daily['weather_code'][i])
            forecast_result.append({
                'date': date,
                'temperature': round((daily['temperature_2m_max'][i] + daily['temperature_2m_min'][i]) / 2, 1),
                'precipitation_prob': daily.get('precipitation_probability_max', [0]*len(daily['time']))[i],
                'wind_speed': daily['wind_speed_10m_max'][i],
                'real_weather': {
                    'description': desc,
                    'icon': icon,
                    'state_class': state_class
                }
            })
                
        return jsonify({
            'city': city_name,
            'forecast': forecast_result[:7]
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.get_json(force=True)
    message = data.get('message', '').lower()
    context = data.get('weather_context', {})
    
    response = "I'm your Weather AI. I can answer questions about the current weather conditions!"
    
    if 'rain' in message or 'umbrella' in message or 'wet' in message or 'water' in message:
         prob = context.get('ml_prediction', {}).get('rain_probability', 0)
         if prob > 50: response = f"Yes, the ML model predicts a {prob}% chance of precipitation. Better pack an umbrella!"
         else: response = f"Precipitation probability is low ({prob}%). You probably won't need an umbrella."
    elif 'hot' in message or 'temperature' in message or 'heat' in message or 'cold' in message:
        temp = context.get('temperature')
        desc = context.get('real_weather', {}).get('description', '')
        if temp is not None:
            if temp > 30: response = f"It's quite hot at {temp}°C! Current condition: {desc}."
            elif temp < 10: response = f"It's chilly at {temp}°C. Current condition: {desc}."
            else: response = f"The temperature is a comfortable {temp}°C."
    elif 'wind' in message or 'breeze' in message:
        wind = context.get('wind_speed')
        if wind is not None and wind > 30: response = f"Yes, it's quite windy ({wind} km/h). Hold onto your hat!"
        else: response = "The wind is relatively calm right now."
        
    return jsonify({'response': response})

@app.route('/api/weather/historical')
def historical_weather():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    days = int(request.args.get('days', 7))
    if not lat or not lon: return jsonify({'error': 'lat and lon required'}), 400
    try:
        import datetime
        end_date = datetime.datetime.now().date() - datetime.timedelta(days=1)
        start_date = end_date - datetime.timedelta(days=days-1)
        hist_url = (f"https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}"
                    f"&start_date={start_date}&end_date={end_date}"
                    f"&daily=temperature_2m_max,temperature_2m_min,precipitation_sum"
                    f"&timezone=auto")
        res = requests.get(hist_url).json()
        if 'daily' not in res: return jsonify({'error': 'Failed to fetch historical data.'}), 500
             
        daily = res['daily']
        historical_data = []
        for i, date in enumerate(daily['time']):
            historical_data.append({
                'date': date,
                'temp_max': daily['temperature_2m_max'][i],
                'temp_min': daily['temperature_2m_min'][i],
                'precipitation': daily['precipitation_sum'][i]
            })
        return jsonify({'historical': historical_data})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/plots/<filename>')
def plots(filename):
    plots_dir = os.path.join(app.static_folder, 'plots')
    return send_from_directory(plots_dir, filename)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
