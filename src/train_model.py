"""
Model Training & Evaluation Module
Trains multiple ML models, evaluates them, and saves the best model.
"""

import os
import pickle
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, confusion_matrix, classification_report
)

import sys
sys.path.insert(0, os.path.dirname(__file__))
from preprocess import preprocess, MODELS_DIR

MODELS_DIR_ABS = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'models'))
PLOTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'app', 'static', 'plots'))


def get_models():
    return {
        'Logistic Regression': LogisticRegression(max_iter=1000, random_state=42),
        'Decision Tree': DecisionTreeClassifier(max_depth=10, random_state=42),
        'Random Forest': RandomForestClassifier(n_estimators=150, max_depth=12,
                                                 random_state=42, n_jobs=-1),
        'KNN': KNeighborsClassifier(n_neighbors=7)
    }


def evaluate_model(name, model, X_test, y_test):
    y_pred = model.predict(X_test)
    results = {
        'Model': name,
        'Accuracy': round(accuracy_score(y_test, y_pred) * 100, 2),
        'Precision': round(precision_score(y_test, y_pred) * 100, 2),
        'Recall': round(recall_score(y_test, y_pred) * 100, 2),
        'F1-Score': round(f1_score(y_test, y_pred) * 100, 2),
    }
    return results, y_pred


def plot_comparison(results_df):
    os.makedirs(PLOTS_DIR, exist_ok=True)
    metrics = ['Accuracy', 'Precision', 'Recall', 'F1-Score']
    fig, axes = plt.subplots(1, 2, figsize=(14, 5))
    fig.patch.set_facecolor('#0d1117')

    # Bar chart comparison
    ax = axes[0]
    ax.set_facecolor('#161b22')
    x = np.arange(len(results_df))
    width = 0.2
    colors = ['#00d4ff', '#7c3aed', '#10b981', '#f59e0b']
    for i, metric in enumerate(metrics):
        bars = ax.bar(x + i * width, results_df[metric], width, label=metric, color=colors[i], alpha=0.85)
    ax.set_xlabel('Model', color='white')
    ax.set_ylabel('Score (%)', color='white')
    ax.set_title('Model Comparison', color='white', fontsize=13, fontweight='bold')
    ax.set_xticks(x + width * 1.5)
    ax.set_xticklabels(results_df['Model'], rotation=15, ha='right', color='white', fontsize=9)
    ax.tick_params(colors='white')
    ax.legend(facecolor='#1c2128', labelcolor='white', fontsize=8)
    ax.set_ylim(0, 110)
    ax.spines['bottom'].set_color('#444')
    ax.spines['left'].set_color('#444')
    ax.spines['top'].set_visible(False)
    ax.spines['right'].set_visible(False)

    # F1 Score highlight
    ax2 = axes[1]
    ax2.set_facecolor('#161b22')
    bars2 = ax2.bar(results_df['Model'], results_df['F1-Score'],
                    color=['#00d4ff', '#7c3aed', '#10b981', '#f59e0b'], alpha=0.9, edgecolor='white', linewidth=0.5)
    for bar, val in zip(bars2, results_df['F1-Score']):
        ax2.text(bar.get_x() + bar.get_width() / 2., bar.get_height() + 0.5,
                 f'{val:.1f}%', ha='center', va='bottom', color='white', fontsize=10, fontweight='bold')
    ax2.set_title('F1-Score Comparison', color='white', fontsize=13, fontweight='bold')
    ax2.set_ylabel('F1-Score (%)', color='white')
    ax2.tick_params(colors='white')
    ax2.set_xticklabels(results_df['Model'], rotation=15, ha='right', color='white', fontsize=9)
    ax2.set_ylim(0, 110)
    ax2.spines['bottom'].set_color('#444')
    ax2.spines['left'].set_color('#444')
    ax2.spines['top'].set_visible(False)
    ax2.spines['right'].set_visible(False)

    plt.tight_layout()
    path = os.path.join(PLOTS_DIR, 'model_comparison.png')
    plt.savefig(path, dpi=120, bbox_inches='tight', facecolor='#0d1117')
    plt.close()
    print(f"Comparison chart saved: {path}")


def plot_feature_importance(model, feature_names):
    os.makedirs(PLOTS_DIR, exist_ok=True)
    importances = model.feature_importances_
    indices = np.argsort(importances)[::-1]

    fig, ax = plt.subplots(figsize=(8, 4))
    fig.patch.set_facecolor('#0d1117')
    ax.set_facecolor('#161b22')
    colors = plt.cm.cool(np.linspace(0.2, 0.9, len(feature_names)))
    bars = ax.barh([feature_names[i] for i in indices[::-1]],
                   importances[indices[::-1]], color=colors, edgecolor='none')
    ax.set_title('Feature Importance (Random Forest)', color='white', fontweight='bold')
    ax.set_xlabel('Importance', color='white')
    ax.tick_params(colors='white')
    for spine in ax.spines.values():
        spine.set_color('#444')
    ax.spines['top'].set_visible(False)
    ax.spines['right'].set_visible(False)
    plt.tight_layout()
    path = os.path.join(PLOTS_DIR, 'feature_importance.png')
    plt.savefig(path, dpi=120, bbox_inches='tight', facecolor='#0d1117')
    plt.close()
    print(f"Feature importance chart saved: {path}")


def train_all():
    print("=" * 55)
    print("WEATHER PREDICTION — MODEL TRAINING")
    print("=" * 55)

    X_train, X_test, y_train, y_test, scaler = preprocess()

    models = get_models()
    all_results = []
    trained_models = {}

    for name, model in models.items():
        print(f"\nTraining: {name} ...")
        model.fit(X_train, y_train)
        results, y_pred = evaluate_model(name, model, X_test, y_test)
        all_results.append(results)
        trained_models[name] = model
        print(f"  Accuracy : {results['Accuracy']}%")
        print(f"  Precision: {results['Precision']}%")
        print(f"  Recall   : {results['Recall']}%")
        print(f"  F1-Score : {results['F1-Score']}%")

    results_df = pd.DataFrame(all_results)
    print("\n" + "=" * 55)
    print("RESULTS COMPARISON")
    print("=" * 55)
    print(results_df.to_string(index=False))

    # Save best model (Random Forest)
    best_model = trained_models['Random Forest']
    os.makedirs(MODELS_DIR_ABS, exist_ok=True)
    model_path = os.path.join(MODELS_DIR_ABS, 'model.pkl')
    with open(model_path, 'wb') as f:
        pickle.dump(best_model, f)
    print(f"\nBest model (Random Forest) saved to: {model_path}")

    # Save results CSV
    results_path = os.path.join(MODELS_DIR_ABS, 'results.csv')
    results_df.to_csv(results_path, index=False)

    # Generate plots
    plot_comparison(results_df)
    FEATURES = ['Month', 'Temperature_C', 'Humidity_pct', 'Pressure_hPa', 'Wind_Speed_kmh', 'Cloud_Cover_pct']
    plot_feature_importance(best_model, FEATURES)

    return best_model, results_df


if __name__ == '__main__':
    train_all()
