#!/usr/bin/env python3
"""
ML Prediction Service for Insurance Recommendation
Loads trained models (LR, RF, XGBoost) and provides prediction functionality
"""
import json
import sys
import os
import joblib
import numpy as np

# Get the directory where this script is located
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# Load all three models and metadata
lr_model = joblib.load(os.path.join(SCRIPT_DIR, 'logistic_regression_model.pkl'))
rf_model = joblib.load(os.path.join(SCRIPT_DIR, 'random_forest_model.pkl'))
xgb_model = joblib.load(os.path.join(SCRIPT_DIR, 'xgboost_model.pkl'))
scaler = joblib.load(os.path.join(SCRIPT_DIR, 'feature_scaler.pkl'))

with open(os.path.join(SCRIPT_DIR, 'model_metadata.json'), 'r') as f:
    metadata = json.load(f)

FEATURE_NAMES = metadata['feature_names']
# Map tier numbers to plan names without spaces
INSURANCE_TIER_MAP = {
    0: 'Basic',
    1: 'Standard',
    2: 'Premium'
}

def predict(features_dict):
    """
    Make predictions using all three models
    
    Args:
        features_dict: Dictionary with feature names as keys
        
    Returns:
        Dictionary with predictions from all three models
    """
    # Convert features dict to array in correct order
    features = np.array([[features_dict[name] for name in FEATURE_NAMES]])
    
    # Scale features
    features_scaled = scaler.transform(features)
    
    # Logistic Regression prediction
    lr_pred = lr_model.predict(features_scaled)[0]
    lr_proba = lr_model.predict_proba(features_scaled)[0]
    lr_confidence = float(np.max(lr_proba))
    
    # Random Forest prediction
    rf_pred = rf_model.predict(features)[0]
    rf_proba = rf_model.predict_proba(features)[0]
    rf_confidence = float(np.max(rf_proba))
    
    # XGBoost prediction
    xgb_pred = xgb_model.predict(features)[0]
    xgb_proba = xgb_model.predict_proba(features)[0]
    xgb_confidence = float(np.max(xgb_proba))
    
    # Get feature importance from Random Forest
    feature_importance = {
        name: float(importance) 
        for name, importance in zip(FEATURE_NAMES, rf_model.feature_importances_)
    }
    
    # Sort by importance
    feature_importance = dict(sorted(feature_importance.items(), 
                                    key=lambda x: x[1], 
                                    reverse=True))
    
    return {
        'logistic_regression': {
            'prediction': INSURANCE_TIER_MAP[lr_pred],
            'confidence': lr_confidence,
            'probabilities': {
                'Basic': float(lr_proba[0]),
                'Standard': float(lr_proba[1]),
                'Premium': float(lr_proba[2])
            }
        },
        'random_forest': {
            'prediction': INSURANCE_TIER_MAP[rf_pred],
            'confidence': rf_confidence,
            'probabilities': {
                'Basic': float(rf_proba[0]),
                'Standard': float(rf_proba[1]),
                'Premium': float(rf_proba[2])
            }
        },
        'xgboost': {
            'prediction': INSURANCE_TIER_MAP[xgb_pred],
            'confidence': xgb_confidence,
            'probabilities': {
                'Basic': float(xgb_proba[0]),
                'Standard': float(xgb_proba[1]),
                'Premium': float(xgb_proba[2])
            }
        },
        'feature_importance': feature_importance,
        'model_info': metadata['model_info']
    }

if __name__ == '__main__':
    # Read input from stdin (JSON format)
    input_data = json.loads(sys.stdin.read())
    
    # Make prediction
    result = predict(input_data)
    
    # Output result as JSON
    print(json.dumps(result))
