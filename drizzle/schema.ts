import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, float } from "drizzle-orm/mysql-core";

/**
 * MySQL schema for Insurance Recommendation System
 * Updated to include XGBoost model predictions (third model)
 */

/**
 * Core user table backing auth flow.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Predictions table storing health indicators and ML model outputs from all three models
 */
export const predictions = mysqlTable("predictions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").references(() => users.id), // Optional - null for anonymous users
  
  // Health indicators (18 features)
  highBP: int("highBP").notNull(), // 0 or 1
  highChol: int("highChol").notNull(), // 0 or 1
  bmi: float("bmi").notNull(), // Body Mass Index
  smoker: int("smoker").notNull(), // 0 or 1
  stroke: int("stroke").notNull(), // 0 or 1
  heartDiseaseOrAttack: int("heartDiseaseOrAttack").notNull(), // 0 or 1
  physActivity: int("physActivity").notNull(), // 0 or 1
  fruits: int("fruits").notNull(), // 0 or 1
  veggies: int("veggies").notNull(), // 0 or 1
  hvyAlcoholConsump: int("hvyAlcoholConsump").notNull(), // 0 or 1
  genHlth: int("genHlth").notNull(), // 1-5 scale
  mentHlth: int("mentHlth").notNull(), // 0-30 days
  physHlth: int("physHlth").notNull(), // 0-30 days
  diffWalk: int("diffWalk").notNull(), // 0 or 1
  sex: int("sex").notNull(), // 0=female, 1=male
  age: int("age").notNull(), // 1-13 scale
  education: int("education").notNull(), // 1-6 scale
  income: int("income").notNull(), // 1-8 scale
  
  // Predictions from Logistic Regression
  lrPrediction: mysqlEnum("lrPrediction", ["Basic", "Standard", "Premium"]).notNull(),
  lrConfidence: float("lrConfidence").notNull(),
  
  // Predictions from Random Forest
  rfPrediction: mysqlEnum("rfPrediction", ["Basic", "Standard", "Premium"]).notNull(),
  rfConfidence: float("rfConfidence").notNull(),
  
  // Predictions from XGBoost
  xgbPrediction: mysqlEnum("xgbPrediction", ["Basic", "Standard", "Premium"]).notNull(),
  xgbConfidence: float("xgbConfidence").notNull(),
  
  // Metadata
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Prediction = typeof predictions.$inferSelect;
export type InsertPrediction = typeof predictions.$inferInsert;

/**
 * Model metadata table for tracking ML model versions and performance
 */
export const modelMetadata = mysqlTable("modelMetadata", {
  id: int("id").autoincrement().primaryKey(),
  modelName: varchar("modelName", { length: 100 }).notNull(),
  modelType: varchar("modelType", { length: 50 }).notNull(), // 'LogisticRegression', 'RandomForest', or 'XGBoost'
  version: varchar("version", { length: 20 }).notNull(),
  accuracy: float("accuracy").notNull(),
  trainingDate: timestamp("trainingDate").notNull(),
  trainingDataSize: int("trainingDataSize").notNull(),
  isActive: int("isActive").notNull().default(1), // 1=active, 0=inactive
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ModelMetadata = typeof modelMetadata.$inferSelect;
export type InsertModelMetadata = typeof modelMetadata.$inferInsert;

/**
 * Insurance plans table for managing available insurance tiers
 * Admins can CRUD plans and adjust pricing based on predictions
 */
export const insurancePlans = mysqlTable("insurancePlans", {
  id: int("id").autoincrement().primaryKey(),
  planName: mysqlEnum("planName", ["Basic", "Standard", "Premium"]).notNull().unique(),
  monthlyPremium: float("monthlyPremium").notNull(),
  annualPremium: float("annualPremium").notNull(),
  deductible: float("deductible").notNull(),
  coverageLimit: float("coverageLimit").notNull(),
  description: text("description").notNull(),
  features: text("features").notNull(), // JSON string of features array
  isActive: int("isActive").notNull().default(1), // 1=active, 0=inactive
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InsurancePlan = typeof insurancePlans.$inferSelect;
export type InsertInsurancePlan = typeof insurancePlans.$inferInsert;

/**
 * Plan adjustments table for tracking pricing changes based on predictions
 * Strategic component: tracks how external data affects business decisions
 */
export const planAdjustments = mysqlTable("planAdjustments", {
  id: int("id").autoincrement().primaryKey(),
  planId: int("planId").notNull().references(() => insurancePlans.id),
  adjustedBy: int("adjustedBy").notNull().references(() => users.id),
  previousPremium: float("previousPremium").notNull(),
  newPremium: float("newPremium").notNull(),
  adjustmentReason: text("adjustmentReason").notNull(), // e.g., "Increased diabetes prevalence in external data"
  externalDataSource: varchar("externalDataSource", { length: 255 }), // e.g., "CDC Diabetes Dataset 2024"
  adjustmentPercentage: float("adjustmentPercentage").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PlanAdjustment = typeof planAdjustments.$inferSelect;
export type InsertPlanAdjustment = typeof planAdjustments.$inferInsert;

/**
 * Retraining jobs table for tracking model updates
 * Enables seamless re-training upon changes to external data
 */
export const retrainingJobs = mysqlTable("retrainingJobs", {
  id: int("id").autoincrement().primaryKey(),
  modelType: varchar("modelType", { length: 50 }).notNull(), // 'LogisticRegression', 'RandomForest', 'XGBoost'
  triggeredBy: int("triggeredBy").notNull().references(() => users.id),
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).notNull().default("pending"),
  dataSource: varchar("dataSource", { length: 255 }).notNull(), // Path or URL to training data
  dataSize: int("dataSize").notNull(), // Number of records
  oldAccuracy: float("oldAccuracy"),
  newAccuracy: float("newAccuracy"),
  errorMessage: text("errorMessage"),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RetrainingJob = typeof retrainingJobs.$inferSelect;
export type InsertRetrainingJob = typeof retrainingJobs.$inferInsert;

/**
 * Plan selections table for tracking user insurance plan purchases
 * Links predictions to selected plans (tactical component)
 */
export const planSelections = mysqlTable("planSelections", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").references(() => users.id), // Optional - null for anonymous users
  predictionId: int("predictionId").notNull().references(() => predictions.id),
  planId: int("planId").notNull().references(() => insurancePlans.id),
  selectedPlan: mysqlEnum("selectedPlan", ["Basic", "Standard", "Premium"]).notNull(),
  recommendedPlan: mysqlEnum("recommendedPlan", ["Basic", "Standard", "Premium"]).notNull(),
  monthlyPremium: float("monthlyPremium").notNull(), // Snapshot of price at time of selection
  status: mysqlEnum("status", ["pending", "active", "cancelled"]).notNull().default("pending"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PlanSelection = typeof planSelections.$inferSelect;
export type InsertPlanSelection = typeof planSelections.$inferInsert;
