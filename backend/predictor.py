"""
Prediction module for Tax Bracket using trained ML model
"""

import pickle
import numpy as np
import os

class TaxBracketPredictor:
    """Predict income bracket and tax category using trained ML model."""
    
    def __init__(self, model_path='models/tax_bracket_model.pkl',
                 scaler_path='models/scaler.pkl',
                 features_path='models/feature_names.pkl'):
        """Initialize predictor with trained model."""
        self.model = None
        self.scaler = None
        self.feature_names = None
        self.load_model(model_path, scaler_path, features_path)
    
    def load_model(self, model_path, scaler_path, features_path):
        """Load trained model, scaler, and feature names."""
        if not os.path.exists(model_path):
            print(f"[WARNING] Model not found at {model_path}")
            return False
        
        try:
            with open(model_path, 'rb') as f:
                self.model = pickle.load(f)
            with open(scaler_path, 'rb') as f:
                self.scaler = pickle.load(f)
            with open(features_path, 'rb') as f:
                self.feature_names = pickle.load(f)
            print("[INFO] ML model loaded successfully")
            return True
        except Exception as e:
            print(f"[ERROR] Failed to load model: {e}")
            return False
    
    def predict_bracket(self, age, education_num, hours_per_week, capital_gain, capital_loss):
        """
        Predict tax bracket category.
        
        Args:
            age: Age of the person
            education_num: Education level (numeric)
            hours_per_week: Work hours per week
            capital_gain: Capital gains
            capital_loss: Capital losses
        
        Returns:
            dict with prediction and confidence
        """
        if self.model is None or self.scaler is None:
            return {
                "error": "Model not loaded",
                "bracket": "Unknown",
                "confidence": 0
            }
        
        try:
            # Create feature array
            features = np.array([[age, education_num, hours_per_week, capital_gain, capital_loss]])
            
            # Scale features
            features_scaled = self.scaler.transform(features)
            
            # Make prediction
            prediction = self.model.predict(features_scaled)[0]
            confidence = self.model.predict_proba(features_scaled)[0]
            
            bracket = ">50K" if prediction == 1 else "<=50K"
            confidence_score = max(confidence) * 100
            
            return {
                "bracket": bracket,
                "confidence": round(confidence_score, 2),
                "probability": {
                    "<=50K": round(confidence[0] * 100, 2),
                    ">50K": round(confidence[1] * 100, 2)
                }
            }
        except Exception as e:
            return {
                "error": str(e),
                "bracket": "Unknown",
                "confidence": 0
            }
    
    def predict_from_dict(self, features_dict):
        """
        Predict from dictionary of features.
        
        Args:
            features_dict: Dictionary with keys matching feature names
        
        Returns:
            dict with prediction
        """
        try:
            age = features_dict.get('age', 30)
            education_num = features_dict.get('education_num', 10)
            hours_per_week = features_dict.get('hours_per_week', 40)
            capital_gain = features_dict.get('capital_gain', 0)
            capital_loss = features_dict.get('capital_loss', 0)
            
            return self.predict_bracket(age, education_num, hours_per_week, capital_gain, capital_loss)
        except Exception as e:
            return {"error": str(e)}


# Global predictor instance
predictor = TaxBracketPredictor()

def get_predictor():
    """Get the global predictor instance."""
    return predictor
