import { describe, it, expect } from "vitest";
import { 
  calculateRiskMultiplier, 
  calculateConfidenceAdjustment,
  calculatePersonalizedPremium,
  calculateAllTierPricing,
  type HealthProfile 
} from "./pricing";

describe("Risk-Based Pricing", () => {
  // Low-risk profile: young, healthy, active lifestyle
  const lowRiskProfile: HealthProfile = {
    highBP: 0,
    highChol: 0,
    smoker: 0,
    stroke: 0,
    heartDiseaseOrAttack: 0,
    diffWalk: 0,
    hvyAlcoholConsump: 0,
    physActivity: 1,
    fruits: 1,
    veggies: 1,
    bmi: 22, // Normal BMI
    age: 3, // 30-34 age bracket
    genHlth: 1, // Excellent health
    mentHlth: 0,
    physHlth: 0,
    sex: 0,
    education: 6,
    income: 8,
  };

  // High-risk profile: older, multiple chronic conditions, poor lifestyle
  const highRiskProfile: HealthProfile = {
    highBP: 1,
    highChol: 1,
    smoker: 1,
    stroke: 1,
    heartDiseaseOrAttack: 1,
    diffWalk: 1,
    hvyAlcoholConsump: 1,
    physActivity: 0,
    fruits: 0,
    veggies: 0,
    bmi: 36, // Obese class II
    age: 12, // 75-79 age bracket
    genHlth: 5, // Poor health
    mentHlth: 20,
    physHlth: 25,
    sex: 1,
    education: 2,
    income: 2,
  };

  // Medium-risk profile: moderate age, some risk factors
  const mediumRiskProfile: HealthProfile = {
    highBP: 1,
    highChol: 0,
    smoker: 0,
    stroke: 0,
    heartDiseaseOrAttack: 0,
    diffWalk: 0,
    hvyAlcoholConsump: 0,
    physActivity: 1,
    fruits: 1,
    veggies: 1,
    bmi: 27, // Overweight
    age: 7, // 50-54 age bracket
    genHlth: 3, // Good health
    mentHlth: 5,
    physHlth: 3,
    sex: 0,
    education: 4,
    income: 5,
  };

  describe("calculateRiskMultiplier", () => {
    it("should calculate low risk multiplier for healthy profile", () => {
      const multiplier = calculateRiskMultiplier(lowRiskProfile);
      expect(multiplier).toBeLessThan(1.0);
      expect(multiplier).toBeGreaterThanOrEqual(0.7);
    });

    it("should calculate high risk multiplier for unhealthy profile", () => {
      const multiplier = calculateRiskMultiplier(highRiskProfile);
      expect(multiplier).toBeGreaterThan(2.0);
      expect(multiplier).toBeLessThanOrEqual(2.5);
    });

    it("should calculate medium risk multiplier for moderate profile", () => {
      const multiplier = calculateRiskMultiplier(mediumRiskProfile);
      expect(multiplier).toBeGreaterThanOrEqual(1.0);
      expect(multiplier).toBeLessThanOrEqual(1.5);
    });

    it("should cap risk multiplier at 2.5 maximum", () => {
      const multiplier = calculateRiskMultiplier(highRiskProfile);
      expect(multiplier).toBeLessThanOrEqual(2.5);
    });

    it("should cap risk multiplier at 0.7 minimum", () => {
      const multiplier = calculateRiskMultiplier(lowRiskProfile);
      expect(multiplier).toBeGreaterThanOrEqual(0.7);
    });
  });

  describe("calculateConfidenceAdjustment", () => {
    it("should return 1.0 for very high confidence", () => {
      expect(calculateConfidenceAdjustment(0.95)).toBe(1.0);
      expect(calculateConfidenceAdjustment(0.99)).toBe(1.0);
    });

    it("should return 1.05 for moderate confidence", () => {
      expect(calculateConfidenceAdjustment(0.85)).toBe(1.05);
      expect(calculateConfidenceAdjustment(0.75)).toBe(1.05);
    });

    it("should return 1.10 for low confidence", () => {
      expect(calculateConfidenceAdjustment(0.65)).toBe(1.10);
      expect(calculateConfidenceAdjustment(0.50)).toBe(1.10);
    });
  });

  describe("calculatePersonalizedPremium", () => {
    it("should calculate lower premium for low-risk profile", () => {
      const result = calculatePersonalizedPremium("Basic", lowRiskProfile, 0.95);
      expect(result.monthlyPremium).toBeLessThan(150); // Less than base price
      expect(result.basePrice).toBe(150);
      expect(result.riskMultiplier).toBeLessThan(1.0);
    });

    it("should calculate higher premium for high-risk profile", () => {
      const result = calculatePersonalizedPremium("Basic", highRiskProfile, 0.95);
      expect(result.monthlyPremium).toBeGreaterThan(150); // More than base price
      expect(result.basePrice).toBe(150);
      expect(result.riskMultiplier).toBeGreaterThan(2.0);
    });

    it("should scale premiums proportionally across tiers", () => {
      const basic = calculatePersonalizedPremium("Basic", mediumRiskProfile, 0.95);
      const standard = calculatePersonalizedPremium("Standard", mediumRiskProfile, 0.95);
      const premium = calculatePersonalizedPremium("Premium", mediumRiskProfile, 0.95);

      expect(standard.monthlyPremium).toBeGreaterThan(basic.monthlyPremium);
      expect(premium.monthlyPremium).toBeGreaterThan(standard.monthlyPremium);
      
      // Verify base prices match expected tiers
      expect(basic.basePrice).toBe(150);
      expect(standard.basePrice).toBe(300);
      expect(premium.basePrice).toBe(500);
      
      // Standard should be 2x Basic
      expect(standard.basePrice).toBe(basic.basePrice * 2);
      // Premium should be 3.33x Basic (500/150 = 3.33)
      expect(premium.basePrice / basic.basePrice).toBeCloseTo(3.33, 1);
    });

    it("should include breakdown of risk factors", () => {
      const result = calculatePersonalizedPremium("Basic", mediumRiskProfile, 0.95);
      expect(result.breakdown).toBeDefined();
      expect(result.breakdown.chronicConditions).toBeGreaterThan(0); // Has high BP
      expect(result.breakdown.lifestyle).toBeLessThan(0); // Positive lifestyle factors
      expect(result.breakdown.bmi).toBeGreaterThan(0); // Overweight
    });

    it("should apply confidence adjustment for low confidence predictions", () => {
      const highConfResult = calculatePersonalizedPremium("Basic", mediumRiskProfile, 0.95);
      const lowConfResult = calculatePersonalizedPremium("Basic", mediumRiskProfile, 0.65);
      
      expect(lowConfResult.monthlyPremium).toBeGreaterThan(highConfResult.monthlyPremium);
      expect(lowConfResult.confidenceAdjustment).toBe(1.10);
      expect(highConfResult.confidenceAdjustment).toBe(1.0);
    });
  });

  describe("calculateAllTierPricing", () => {
    it("should return pricing for all three tiers", () => {
      const result = calculateAllTierPricing(mediumRiskProfile, "Basic", 0.95);
      
      expect(result.Basic).toBeDefined();
      expect(result.Standard).toBeDefined();
      expect(result.Premium).toBeDefined();
      expect(result.recommended).toBe("Basic");
    });

    it("should use same risk multiplier across all tiers for same profile", () => {
      const result = calculateAllTierPricing(mediumRiskProfile, "Standard", 0.85);
      
      expect(result.Basic.riskMultiplier).toBe(result.Standard.riskMultiplier);
      expect(result.Standard.riskMultiplier).toBe(result.Premium.riskMultiplier);
    });

    it("should maintain tier price relationships", () => {
      const result = calculateAllTierPricing(lowRiskProfile, "Basic", 0.95);
      
      expect(result.Standard.monthlyPremium).toBeGreaterThan(result.Basic.monthlyPremium);
      expect(result.Premium.monthlyPremium).toBeGreaterThan(result.Standard.monthlyPremium);
    });
  });

  describe("Real-world scenarios", () => {
    it("should give discount to young healthy individual", () => {
      const youngHealthy: HealthProfile = {
        ...lowRiskProfile,
        age: 1, // 18-24
        bmi: 21,
        genHlth: 1,
      };
      
      const result = calculatePersonalizedPremium("Basic", youngHealthy, 0.95);
      expect(result.monthlyPremium).toBeLessThan(150);
      expect(result.riskMultiplier).toBeLessThan(0.85);
    });

    it("should charge premium for smoker with high BMI", () => {
      const smokerObese: HealthProfile = {
        ...mediumRiskProfile,
        smoker: 1,
        bmi: 35,
        physActivity: 0,
      };
      
      const result = calculatePersonalizedPremium("Basic", smokerObese, 0.95);
      expect(result.monthlyPremium).toBeGreaterThan(200);
      expect(result.riskMultiplier).toBeGreaterThan(1.5);
    });

    it("should charge significantly more for elderly with multiple conditions", () => {
      const elderlyHighRisk: HealthProfile = {
        ...highRiskProfile,
        age: 13, // 80+
        highBP: 1,
        highChol: 1,
        heartDiseaseOrAttack: 1,
        stroke: 1,
      };
      
      const result = calculatePersonalizedPremium("Premium", elderlyHighRisk, 0.95);
      expect(result.monthlyPremium).toBeGreaterThan(1000);
      expect(result.riskMultiplier).toBeGreaterThan(2.0);
    });

    it("should give moderate pricing for middle-aged with controlled conditions", () => {
      const middleAgedControlled: HealthProfile = {
        ...mediumRiskProfile,
        age: 8, // 55-59
        highBP: 1,
        bmi: 26,
        physActivity: 1,
        genHlth: 2, // Very good
      };
      
      const result = calculatePersonalizedPremium("Standard", middleAgedControlled, 0.95);
      expect(result.monthlyPremium).toBeGreaterThan(300);
      expect(result.monthlyPremium).toBeLessThan(450);
    });
  });
});
