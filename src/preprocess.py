"""
Data Preprocessing Module
Handles missing values, encoding, scaling, and train/test splitting.
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import pickle
import os

FEATURES = ['Month', 'Temperature_C', 'Humidity_pct', 'Pressure_hPa',
            'Wind_Speed_kmh', 'Cloud_Cover_pct']
TARGET = 'Rain'
DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', 'real_weather.csv')
MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')


def load_data(path=DATA_PATH):
    df = pd.read_csv(path)
    print(f"Loaded dataset: {df.shape[0]} records, {df.shape[1]} columns")
    return df


def handle_missing(df):
    """Fill missing values with column median (robust to outliers)."""
    before = int(df[FEATURES].isnull().sum().sum())
    for col in FEATURES:
        if df[col].isnull().any():
            median_val = df[col].median()
            df[col] = df[col].fillna(median_val)
    # Safety fallback: drop any remaining rows with NaN in features
    df = df.dropna(subset=FEATURES).reset_index(drop=True)
    after = int(df[FEATURES].isnull().sum().sum())
    print(f"Missing values: {before} -> {after}  |  Rows after clean: {len(df)}")
    return df


def split_and_scale(df, test_size=0.2, random_state=42):
    """Split into train/test and apply StandardScaler."""
    X = df[FEATURES].values
    y = df[TARGET].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    print(f"Train size: {X_train.shape[0]}, Test size: {X_test.shape[0]}")

    # Save scaler
    os.makedirs(MODELS_DIR, exist_ok=True)
    scaler_path = os.path.join(MODELS_DIR, 'scaler.pkl')
    with open(scaler_path, 'wb') as f:
        pickle.dump(scaler, f)
    print(f"Scaler saved to {scaler_path}")

    return X_train_scaled, X_test_scaled, y_train, y_test, scaler


def preprocess(path=DATA_PATH):
    df = load_data(path)
    df = handle_missing(df)
    return split_and_scale(df)


if __name__ == '__main__':
    preprocess()
