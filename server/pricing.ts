/**
 * Risk-based pricing calculation for insurance plans
 * Calculates personalized premiums based on individual health risk factors
 */

export interface HealthProfile {
  // Binary risk factors (0 or 1)
  highBP: number;
  highChol: number;
  smoker: number;
  stroke: number;
  heartDiseaseOrAttack: number;
  diffWalk: number;
  hvyAlcoholConsump: number;
  
  // Lifestyle factors
  physActivity: number;
  fruits: number;
  veggies: number;
  
  // Continuous factors
  bmi: number;
  age: number; // 1-13 scale
  genHlth: number; // 1-5 scale
  mentHlth: number; // 0-30 days
  physHlth: number; // 0-30 days
  
  // Demographics
  sex: number; // 0=female, 1=male
  education: number; // 1-6 scale
  income: number; // 1-8 scale
}

export interface PlanTier {
  tier: "Basic" | "Standard" | "Premium";
  basePrice: number;
}

// Base monthly premiums for each tier
const BASE_PRICES: Record<string, number> = {
  Basic: 150,
  Standard: 300,
  Premium: 500,
};

/**
 * Calculate risk multiplier based on health profile
 * Returns a value between 0.7 (low risk) and 2.5 (very high risk)
 */
export function calculateRiskMultiplier(profile: HealthProfile): number {
  let riskScore = 1.0; // Start at baseline
  
  // Major chronic conditions (high impact)
  if (profile.highBP === 1) riskScore += 0.15;
  if (profile.highChol === 1) riskScore += 0.15;
  if (profile.heartDiseaseOrAttack === 1) riskScore += 0.35;
  if (profile.stroke === 1) riskScore += 0.30;
  if (profile.diffWalk === 1) riskScore += 0.10;
  
  // Lifestyle risk factors
  if (profile.smoker === 1) riskScore += 0.25;
  if (profile.hvyAlcoholConsump === 1) riskScore += 0.15;
  
  // Positive lifestyle factors (reduce risk)
  if (profile.physActivity === 1) riskScore -= 0.08;
  if (profile.fruits === 1) riskScore -= 0.05;
  if (profile.veggies === 1) riskScore -= 0.05;
  
  // BMI risk (underweight or obese)
  if (profile.bmi < 18.5) {
    riskScore += 0.10;
  } else if (profile.bmi >= 25 && profile.bmi < 30) {
    riskScore += 0.10; // Overweight
  } else if (profile.bmi >= 30 && profile.bmi < 35) {
    riskScore += 0.20; // Obese class I
  } else if (profile.bmi >= 35) {
    riskScore += 0.35; // Obese class II+
  }
  
  // Age factor (1-13 scale, where 13 is 80+)
  // Age 1-4 (18-39): slight discount
  // Age 5-8 (40-64): baseline
  // Age 9-13 (65+): increasing premium
  if (profile.age <= 4) {
    riskScore -= 0.15;
  } else if (profile.age >= 9) {
    riskScore += (profile.age - 8) * 0.10; // +0.10 per age bracket above 65
  }
  
  // General health (1=excellent, 5=poor)
  if (profile.genHlth === 1) {
    riskScore -= 0.10;
  } else if (profile.genHlth === 4) {
    riskScore += 0.15;
  } else if (profile.genHlth === 5) {
    riskScore += 0.25;
  }
  
  // Mental and physical health days (0-30)
  // More than 15 days of poor health is significant
  if (profile.mentHlth > 15) riskScore += 0.10;
  if (profile.physHlth > 15) riskScore += 0.15;
  
  // Cap the multiplier between 0.7 and 2.5
  return Math.max(0.7, Math.min(2.5, riskScore));
}

/**
 * Calculate confidence adjustment
 * Higher confidence = more accurate pricing, lower confidence = add safety margin
 */
export function calculateConfidenceAdjustment(confidence: number): number {
  // If confidence is very high (>0.9), no adjustment
  if (confidence >= 0.9) return 1.0;
  
  // If confidence is moderate (0.7-0.9), small safety margin
  if (confidence >= 0.7) return 1.05;
  
  // If confidence is low (<0.7), larger safety margin
  return 1.10;
}

/**
 * Calculate personalized monthly premium for a specific plan tier
 */
export function calculatePersonalizedPremium(
  tier: "Basic" | "Standard" | "Premium",
  profile: HealthProfile,
  confidence: number
): {
  monthlyPremium: number;
  basePrice: number;
  riskMultiplier: number;
  confidenceAdjustment: number;
  breakdown: {
    chronicConditions: number;
    lifestyle: number;
    bmi: number;
    age: number;
    health: number;
  };
} {
  const basePrice = BASE_PRICES[tier];
  const riskMultiplier = calculateRiskMultiplier(profile);
  const confidenceAdjustment = calculateConfidenceAdjustment(confidence);
  
  // Calculate final premium
  const monthlyPremium = Math.round(basePrice * riskMultiplier * confidenceAdjustment);
  
  // Breakdown for transparency
  const breakdown = {
    chronicConditions: 
      (profile.highBP + profile.highChol + profile.heartDiseaseOrAttack + profile.stroke) * 0.15,
    lifestyle: 
      (profile.smoker * 0.25) + (profile.hvyAlcoholConsump * 0.15) - 
      (profile.physActivity * 0.08) - (profile.fruits * 0.05) - (profile.veggies * 0.05),
    bmi: profile.bmi >= 30 ? 0.20 : (profile.bmi >= 25 ? 0.10 : 0),
    age: profile.age >= 9 ? (profile.age - 8) * 0.10 : (profile.age <= 4 ? -0.15 : 0),
    health: profile.genHlth >= 4 ? 0.15 : (profile.genHlth === 1 ? -0.10 : 0),
  };
  
  return {
    monthlyPremium,
    basePrice,
    riskMultiplier: Math.round(riskMultiplier * 100) / 100,
    confidenceAdjustment: Math.round(confidenceAdjustment * 100) / 100,
    breakdown,
  };
}

/**
 * Calculate pricing for all three tiers based on health profile and model prediction
 */
export function calculateAllTierPricing(
  profile: HealthProfile,
  predictedTier: "Basic" | "Standard" | "Premium",
  confidence: number
) {
  // Calculate pricing for all tiers
  const basicPricing = calculatePersonalizedPremium("Basic", profile, confidence);
  const standardPricing = calculatePersonalizedPremium("Standard", profile, confidence);
  const premiumPricing = calculatePersonalizedPremium("Premium", profile, confidence);
  
  return {
    Basic: basicPricing,
    Standard: standardPricing,
    Premium: premiumPricing,
    recommended: predictedTier,
  };
}
