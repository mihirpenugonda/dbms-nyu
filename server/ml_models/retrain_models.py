#!/usr/bin/env python3.11
"""
Model Retraining Script
Enables seamless re-training of ML models upon changes to external data
"""

import sys
import json
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
import xgboost as xgb
import joblib
import os
from datetime import datetime

def map_diabetes_to_insurance(diabetes_binary):
    """
    Map diabetes prediction to insurance tier
    0 (No Diabetes) -> Basic
    1 (Prediabetes/Diabetes) -> Standard or Premium based on risk
    """
    if diabetes_binary == 0:
        return "Basic"
    elif diabetes_binary == 1:
        # For simplicity, we'll use a 50/50 split for Standard/Premium
        # In production, this would be based on additional risk factors
        return np.random.choice(["Standard", "Premium"])
    return "Basic"

def retrain_model(data_path, model_type="all"):
    """
    Retrain specified model(s) with new data
    
    Args:
        data_path: Path to CSV file with training data
        model_type: 'logistic', 'random_forest', 'xgboost', or 'all'
    
    Returns:
        dict with training results
    """
    try:
        # Load data
        print(f"Loading data from {data_path}...")
        df = pd.read_csv(data_path)
        
        # Expected columns (18 features + target)
        feature_columns = [
            'HighBP', 'HighChol', 'BMI', 'Smoker', 'Stroke', 
            'HeartDiseaseorAttack', 'PhysActivity', 'Fruits', 'Veggies',
            'HvyAlcoholConsump', 'GenHlth', 'MentHlth', 'PhysHlth',
            'DiffWalk', 'Sex', 'Age', 'Education', 'Income'
        ]
        
        # Check if data has target column
        if 'Diabetes_binary' in df.columns:
            # Map diabetes binary to insurance tiers
            df['InsuranceTier'] = df['Diabetes_binary'].apply(map_diabetes_to_insurance)
            target_column = 'InsuranceTier'
        elif 'InsuranceTier' in df.columns:
            target_column = 'InsuranceTier'
        else:
            raise ValueError("Data must have either 'Diabetes_binary' or 'InsuranceTier' column")
        
        # Prepare features and target
        X = df[feature_columns]
        y = df[target_column]
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
        
        print(f"Training data size: {len(X_train)}")
        print(f"Test data size: {len(X_test)}")
        print(f"Class distribution: {y.value_counts().to_dict()}")
        
        results = {
            'data_size': len(df),
            'training_date': datetime.now().isoformat(),
            'models': {}
        }
        
        # Get model save directory
        model_dir = os.path.dirname(os.path.abspath(__file__))
        
        # Train Logistic Regression
        if model_type in ['logistic', 'all']:
            print("\nTraining Logistic Regression...")
            lr_model = LogisticRegression(max_iter=1000, random_state=42)
            lr_model.fit(X_train, y_train)
            lr_pred = lr_model.predict(X_test)
            lr_accuracy = accuracy_score(y_test, lr_pred)
            
            # Save model
            lr_path = os.path.join(model_dir, 'logistic_regression_model.pkl')
            joblib.dump(lr_model, lr_path)
            
            results['models']['logistic_regression'] = {
                'accuracy': float(lr_accuracy),
                'model_path': lr_path,
                'report': classification_report(y_test, lr_pred, output_dict=True)
            }
            print(f"Logistic Regression Accuracy: {lr_accuracy:.4f}")
        
        # Train Random Forest
        if model_type in ['random_forest', 'all']:
            print("\nTraining Random Forest...")
            rf_model = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
            rf_model.fit(X_train, y_train)
            rf_pred = rf_model.predict(X_test)
            rf_accuracy = accuracy_score(y_test, rf_pred)
            
            # Save model
            rf_path = os.path.join(model_dir, 'random_forest_model.pkl')
            joblib.dump(rf_model, rf_path)
            
            results['models']['random_forest'] = {
                'accuracy': float(rf_accuracy),
                'model_path': rf_path,
                'report': classification_report(y_test, rf_pred, output_dict=True),
                'feature_importance': dict(zip(feature_columns, rf_model.feature_importances_.tolist()))
            }
            print(f"Random Forest Accuracy: {rf_accuracy:.4f}")
        
        # Train XGBoost
        if model_type in ['xgboost', 'all']:
            print("\nTraining XGBoost...")
            # Encode labels
            label_map = {'Basic': 0, 'Standard': 1, 'Premium': 2}
            y_train_encoded = y_train.map(label_map)
            y_test_encoded = y_test.map(label_map)
            
            xgb_model = xgb.XGBClassifier(
                n_estimators=100,
                max_depth=6,
                learning_rate=0.1,
                random_state=42,
                n_jobs=-1
            )
            xgb_model.fit(X_train, y_train_encoded)
            xgb_pred = xgb_model.predict(X_test)
            
            # Decode predictions
            reverse_map = {0: 'Basic', 1: 'Standard', 2: 'Premium'}
            xgb_pred_decoded = [reverse_map[p] for p in xgb_pred]
            xgb_accuracy = accuracy_score(y_test, xgb_pred_decoded)
            
            # Save model
            xgb_path = os.path.join(model_dir, 'xgboost_model.pkl')
            joblib.dump(xgb_model, xgb_path)
            
            results['models']['xgboost'] = {
                'accuracy': float(xgb_accuracy),
                'model_path': xgb_path,
                'report': classification_report(y_test, xgb_pred_decoded, output_dict=True)
            }
            print(f"XGBoost Accuracy: {xgb_accuracy:.4f}")
        
        return results
        
    except Exception as e:
        return {
            'error': str(e),
            'traceback': sys.exc_info()
        }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: python retrain_models.py <data_path> [model_type]"}))
        sys.exit(1)
    
    data_path = sys.argv[1]
    model_type = sys.argv[2] if len(sys.argv) > 2 else "all"
    
    results = retrain_model(data_path, model_type)
    print(json.dumps(results, indent=2))
