import { eq, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, predictions, InsertPrediction, modelMetadata, InsertModelMetadata, insurancePlans, InsertInsurancePlan, planAdjustments, InsertPlanAdjustment, retrainingJobs, InsertRetrainingJob, planSelections, InsertPlanSelection } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Prediction functions
export async function createPrediction(prediction: InsertPrediction) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create prediction: database not available");
    return;
  }

  try {
    const result = await db.insert(predictions).values(prediction);
    return result; // Return the insert result with insertId
  } catch (error) {
    console.error("[Database] Failed to create prediction:", error);
    throw error;
  }
}

export async function getPredictionsByUserId(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get predictions: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(predictions)
      .where(eq(predictions.userId, userId))
      .orderBy(desc(predictions.createdAt))
      .limit(limit);
    
    return result;
  } catch (error) {
    console.error("[Database] Failed to get predictions:", error);
    return [];
  }
}

export async function getAllPredictions(limit: number = 100) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get predictions: database not available");
    return [];
  }

  try {
    const result = await db
      .select({
        id: predictions.id,
        userId: predictions.userId,
        userName: users.name,
        userEmail: users.email,
        highBP: predictions.highBP,
        highChol: predictions.highChol,
        bmi: predictions.bmi,
        lrPrediction: predictions.lrPrediction,
        lrConfidence: predictions.lrConfidence,
        rfPrediction: predictions.rfPrediction,
        rfConfidence: predictions.rfConfidence,
        xgbPrediction: predictions.xgbPrediction,
        xgbConfidence: predictions.xgbConfidence,
        createdAt: predictions.createdAt,
      })
      .from(predictions)
      .leftJoin(users, eq(predictions.userId, users.id))
      .orderBy(desc(predictions.createdAt))
      .limit(limit);
    
    return result;
  } catch (error) {
    console.error("[Database] Failed to get all predictions:", error);
    return [];
  }
}

export async function getPredictionStats() {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get stats: database not available");
    return {
      totalPredictions: 0,
      basicCount: 0,
      standardCount: 0,
      premiumCount: 0,
      avgLrConfidence: 0,
      avgRfConfidence: 0,
      avgXgbConfidence: 0,
    };
  }

  try {
    const result = await db
      .select({
        totalPredictions: sql<number>`count(*)`,
        basicCount: sql<number>`sum(case when ${predictions.rfPrediction} = 'Basic' then 1 else 0 end)`,
        standardCount: sql<number>`sum(case when ${predictions.rfPrediction} = 'Standard' then 1 else 0 end)`,
        premiumCount: sql<number>`sum(case when ${predictions.rfPrediction} = 'Premium' then 1 else 0 end)`,
        avgLrConfidence: sql<number>`avg(${predictions.lrConfidence})`,
        avgRfConfidence: sql<number>`avg(${predictions.rfConfidence})`,
        avgXgbConfidence: sql<number>`avg(${predictions.xgbConfidence})`,
      })
      .from(predictions);
    
    return result[0] || {
      totalPredictions: 0,
      basicCount: 0,
      standardCount: 0,
      premiumCount: 0,
      avgLrConfidence: 0,
      avgRfConfidence: 0,
      avgXgbConfidence: 0,
    };
  } catch (error) {
    console.error("[Database] Failed to get prediction stats:", error);
    return {
      totalPredictions: 0,
      basicCount: 0,
      standardCount: 0,
      premiumCount: 0,
      avgLrConfidence: 0,
      avgRfConfidence: 0,
      avgXgbConfidence: 0,
    };
  }
}

// Model metadata functions
export async function getActiveModels() {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get models: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(modelMetadata)
      .where(eq(modelMetadata.isActive, 1))
      .orderBy(desc(modelMetadata.createdAt));
    
    return result;
  } catch (error) {
    console.error("[Database] Failed to get active models:", error);
    return [];
  }
}

export async function createModelMetadata(metadata: InsertModelMetadata): Promise<void> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create model metadata: database not available");
    return;
  }

  try {
    await db.insert(modelMetadata).values(metadata);
  } catch (error) {
    console.error("[Database] Failed to create model metadata:", error);
    throw error;
  }
}


// ==================== Insurance Plans Management ====================

/**
 * Get all active insurance plans
 */
export async function getActivePlans() {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get plans: database not available");
    return [];
  }

  const result = await db.select().from(insurancePlans).where(eq(insurancePlans.isActive, 1));
  return result;
}

/**
 * Get all insurance plans (including inactive)
 */
export async function getAllPlans() {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get plans: database not available");
    return [];
  }

  const result = await db.select().from(insurancePlans);
  return result;
}

/**
 * Get plan by ID
 */
export async function getPlanById(id: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get plan: database not available");
    return undefined;
  }

  const result = await db.select().from(insurancePlans).where(eq(insurancePlans.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/**
 * Create new insurance plan
 */
export async function createPlan(plan: InsertInsurancePlan) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create plan: database not available");
    return;
  }

  try {
    const result = await db.insert(insurancePlans).values(plan);
    return result;
  } catch (error) {
    console.error("[Database] Failed to create plan:", error);
    throw error;
  }
}

/**
 * Update insurance plan
 */
export async function updatePlan(id: number, updates: Partial<InsertInsurancePlan>) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update plan: database not available");
    return;
  }

  try {
    await db.update(insurancePlans).set(updates).where(eq(insurancePlans.id, id));
  } catch (error) {
    console.error("[Database] Failed to update plan:", error);
    throw error;
  }
}

/**
 * Delete (deactivate) insurance plan
 */
export async function deactivatePlan(id: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot deactivate plan: database not available");
    return;
  }

  try {
    await db.update(insurancePlans).set({ isActive: 0 }).where(eq(insurancePlans.id, id));
  } catch (error) {
    console.error("[Database] Failed to deactivate plan:", error);
    throw error;
  }
}

/**
 * Record plan adjustment (price change based on external data)
 */
export async function recordPlanAdjustment(adjustment: InsertPlanAdjustment) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot record adjustment: database not available");
    return;
  }

  try {
    await db.insert(planAdjustments).values(adjustment);
  } catch (error) {
    console.error("[Database] Failed to record adjustment:", error);
    throw error;
  }
}

/**
 * Get plan adjustment history
 */
export async function getPlanAdjustments(planId?: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get adjustments: database not available");
    return [];
  }

  if (planId) {
    const result = await db.select().from(planAdjustments).where(eq(planAdjustments.planId, planId));
    return result;
  } else {
    const result = await db.select().from(planAdjustments);
    return result;
  }
}


// ==================== Model Retraining Management ====================

/**
 * Create new retraining job
 */
export async function createRetrainingJob(job: InsertRetrainingJob) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create retraining job: database not available");
    return;
  }

  try {
    const result = await db.insert(retrainingJobs).values(job);
    return result;
  } catch (error) {
    console.error("[Database] Failed to create retraining job:", error);
    throw error;
  }
}

/**
 * Update retraining job status
 */
export async function updateRetrainingJob(id: number, updates: Partial<InsertRetrainingJob>) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update retraining job: database not available");
    return;
  }

  try {
    await db.update(retrainingJobs).set(updates).where(eq(retrainingJobs.id, id));
  } catch (error) {
    console.error("[Database] Failed to update retraining job:", error);
    throw error;
  }
}

/**
 * Get retraining job by ID
 */
export async function getRetrainingJobById(id: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get retraining job: database not available");
    return undefined;
  }

  const result = await db.select().from(retrainingJobs).where(eq(retrainingJobs.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/**
 * Get all retraining jobs (most recent first)
 */
export async function getAllRetrainingJobs(limit: number = 50) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get retraining jobs: database not available");
    return [];
  }

  const result = await db.select().from(retrainingJobs).orderBy(desc(retrainingJobs.createdAt)).limit(limit);
  return result;
}

/**
 * Get retraining jobs by status
 */
export async function getRetrainingJobsByStatus(status: "pending" | "running" | "completed" | "failed") {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get retraining jobs: database not available");
    return [];
  }

  const result = await db.select().from(retrainingJobs).where(eq(retrainingJobs.status, status));
  return result;
}


// ==================== Plan Selections Management ====================

/**
 * Create a new plan selection (user purchasing a plan)
 */
export async function createPlanSelection(selection: InsertPlanSelection) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create plan selection: database not available");
    return;
  }

  try {
    const result = await db.insert(planSelections).values(selection);
    return result;
  } catch (error) {
    console.error("[Database] Error creating plan selection:", error);
    throw error;
  }
}

/**
 * Get plan selections by user ID
 */
export async function getPlanSelectionsByUserId(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get plan selections: database not available");
    return [];
  }

  const result = await db.select().from(planSelections).where(eq(planSelections.userId, userId)).orderBy(desc(planSelections.createdAt));
  return result;
}

/**
 * Get plan selection by ID
 */
export async function getPlanSelectionById(id: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get plan selection: database not available");
    return undefined;
  }

  const result = await db.select().from(planSelections).where(eq(planSelections.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/**
 * Update plan selection status
 */
export async function updatePlanSelectionStatus(id: number, status: "pending" | "active" | "cancelled") {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update plan selection: database not available");
    return;
  }

  try {
    const result = await db.update(planSelections).set({ status }).where(eq(planSelections.id, id));
    return result;
  } catch (error) {
    console.error("[Database] Error updating plan selection:", error);
    throw error;
  }
}
