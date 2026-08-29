"""
Real historical weather data fetcher using Open-Meteo API.
Fetches 3 years of daily aggregated weather data for 5 diverse global cities 
to train a robust, real-world Machine Learning model.
"""

import os
import pandas as pd
import requests

# Coordinates for diverse global cities
CITIES = {
    'London': {'lat': 51.5074, 'lon': -0.1278},
    'New York': {'lat': 40.7128, 'lon': -74.0060},
    'Mumbai': {'lat': 19.0760, 'lon': 72.8777},
    'Sydney': {'lat': -33.8688, 'lon': 151.2093},
    'Tokyo': {'lat': 35.6762, 'lon': 139.6503}
}

START_DATE = '2021-01-01'
END_DATE = '2024-01-01'

def fetch_city_data(city_name, lat, lon):
    print(f"Fetching historical data for {city_name}...")
    url = (f"https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}"
           f"&start_date={START_DATE}&end_date={END_DATE}"
           f"&hourly=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,cloud_cover,precipitation"
           f"&timezone=auto")
    
    response = requests.get(url)
    if response.status_code != 200:
        print(f"Error fetching data for {city_name}: {response.status_code}")
        return pd.DataFrame()
    
    data = response.json()
    hourly = data.get('hourly', {})
    if not hourly:
        return pd.DataFrame()

    df = pd.DataFrame(hourly)
    df['time'] = pd.to_datetime(df['time'])
    
    # Extract date for aggregation
    df['date'] = df['time'].dt.date
    df['Month'] = df['time'].dt.month

    # Aggregate hourly to daily
    daily_df = df.groupby('date').agg({
        'Month': 'first',
        'temperature_2m': 'mean',
        'relative_humidity_2m': 'mean',
        'surface_pressure': 'mean',
        'wind_speed_10m': 'mean',
        'cloud_cover': 'mean',
        'precipitation': 'sum'
    }).reset_index()

    # Rename columns to match existing model expectation
    daily_df = daily_df.rename(columns={
        'temperature_2m': 'Temperature_C',
        'relative_humidity_2m': 'Humidity_pct',
        'surface_pressure': 'Pressure_hPa',
        'wind_speed_10m': 'Wind_Speed_kmh',
        'cloud_cover': 'Cloud_Cover_pct',
        'precipitation': 'Rainfall_mm'
    })
    
    # Determine the target variable: Rain (1 if > 1mm precipitation, else 0)
    daily_df['Rain'] = (daily_df['Rainfall_mm'] > 1.0).astype(int)
    daily_df['City'] = city_name
    
    return daily_df

def main():
    print("Beginning real world weather data ingestion via Open-Meteo...")
    dfs = []
    for city, coords in CITIES.items():
        city_df = fetch_city_data(city, coords['lat'], coords['lon'])
        if not city_df.empty:
            dfs.append(city_df)
            
    if not dfs:
        raise ValueError("Failed to retrieve any data.")
        
    final_df = pd.concat(dfs, ignore_index=True)
    
    # Drop NaNs that could have been returned from API
    final_df = final_df.dropna()
    
    # Save the dataframe
    out_dir = os.path.dirname(__file__)
    out_path = os.path.join(out_dir, 'real_weather.csv')
    final_df.to_csv(out_path, index=False)
    
    print("\n" + "="*50)
    print(f"Dataset securely saved to: {out_path}")
    print(f"Total Rows: {len(final_df)}")
    print("Class Distribution:")
    print(final_df['Rain'].value_counts())
    print("="*50)

if __name__ == '__main__':
    main()
