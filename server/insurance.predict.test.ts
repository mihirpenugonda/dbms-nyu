import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("insurance.predict", () => {
  beforeAll(async () => {
    // Create test user in database
    await db.upsertUser({
      openId: "test-user",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
    });
  });
  it("accepts valid health data and returns prediction", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const healthData = {
      highBP: 1,
      highChol: 1,
      bmi: 28.5,
      smoker: 0,
      stroke: 0,
      heartDiseaseOrAttack: 0,
      physActivity: 1,
      fruits: 1,
      veggies: 1,
      hvyAlcoholConsump: 0,
      genHlth: 3,
      mentHlth: 5,
      physHlth: 2,
      diffWalk: 0,
      sex: 1,
      age: 7,
      education: 4,
      income: 5,
    };

    const result = await caller.insurance.predict(healthData);

    // Verify response structure
    expect(result).toHaveProperty("logistic_regression");
    expect(result).toHaveProperty("random_forest");
    expect(result).toHaveProperty("feature_importance");
    expect(result).toHaveProperty("model_info");

    // Verify logistic regression prediction
    expect(result.logistic_regression).toHaveProperty("prediction");
    expect(result.logistic_regression).toHaveProperty("confidence");
    expect(result.logistic_regression).toHaveProperty("probabilities");
    expect(["Basic", "Standard", "Premium"]).toContain(result.logistic_regression.prediction);
    expect(result.logistic_regression.confidence).toBeGreaterThan(0);
    expect(result.logistic_regression.confidence).toBeLessThanOrEqual(1);

    // Verify random forest prediction
    expect(result.random_forest).toHaveProperty("prediction");
    expect(result.random_forest).toHaveProperty("confidence");
    expect(result.random_forest).toHaveProperty("probabilities");
    expect(["Basic", "Standard", "Premium"]).toContain(result.random_forest.prediction);
    expect(result.random_forest.confidence).toBeGreaterThan(0);
    expect(result.random_forest.confidence).toBeLessThanOrEqual(1);

    // Verify probabilities sum to 1
    const lrProbSum = Object.values(result.logistic_regression.probabilities).reduce((a: number, b: number) => a + b, 0);
    const rfProbSum = Object.values(result.random_forest.probabilities).reduce((a: number, b: number) => a + b, 0);
    expect(lrProbSum).toBeCloseTo(1, 2);
    expect(rfProbSum).toBeCloseTo(1, 2);

    // Verify feature importance
    expect(Object.keys(result.feature_importance).length).toBeGreaterThan(0);
    
    // Verify model info
    expect(result.model_info.logistic_regression.accuracy).toBe(0.7940952173439373);
    expect(result.model_info.random_forest.accuracy).toBe(0.8670443403420852);
  }, 30000); // Increase timeout for ML prediction

  it("rejects invalid BMI values", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const invalidData = {
      highBP: 1,
      highChol: 1,
      bmi: 100, // Invalid - too high
      smoker: 0,
      stroke: 0,
      heartDiseaseOrAttack: 0,
      physActivity: 1,
      fruits: 1,
      veggies: 1,
      hvyAlcoholConsump: 0,
      genHlth: 3,
      mentHlth: 5,
      physHlth: 2,
      diffWalk: 0,
      sex: 1,
      age: 7,
      education: 4,
      income: 5,
    };

    await expect(caller.insurance.predict(invalidData)).rejects.toThrow();
  });

  it("rejects invalid general health values", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const invalidData = {
      highBP: 1,
      highChol: 1,
      bmi: 28.5,
      smoker: 0,
      stroke: 0,
      heartDiseaseOrAttack: 0,
      physActivity: 1,
      fruits: 1,
      veggies: 1,
      hvyAlcoholConsump: 0,
      genHlth: 6, // Invalid - must be 1-5
      mentHlth: 5,
      physHlth: 2,
      diffWalk: 0,
      sex: 1,
      age: 7,
      education: 4,
      income: 5,
    };

    await expect(caller.insurance.predict(invalidData)).rejects.toThrow();
  });
});
