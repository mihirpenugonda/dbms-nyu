import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import * as db from "./db";
import { calculateAllTierPricing, type HealthProfile } from "./pricing";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function to call Python ML prediction service
async function callMLPredictor(features: Record<string, number>): Promise<any> {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, 'ml_models', 'predict.py');
    console.log('[ML Predictor] Using script path:', pythonScript);
    // Clear PYTHONPATH to prevent loading wrong Python version libraries
    const cleanEnv = { ...process.env };
    delete cleanEnv.PYTHONPATH;
    delete cleanEnv.PYTHONHOME;
    
    const python = spawn('/usr/bin/python3.11', [pythonScript], {
      env: cleanEnv
    });
    
    let stdout = '';
    let stderr = '';
    
    python.stdout.on('data', (data) => {
      stdout += data.toString();
    });
    
    python.stderr.on('data', (data) => {
      stderr += data.toString();
    });
    
    python.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Python script failed: ${stderr}`));
      } else {
        try {
          // Extract JSON from stdout (ignore warnings)
          const lines = stdout.split('\n');
          const jsonLine = lines.find(line => line.trim().startsWith('{'));
          if (jsonLine) {
            resolve(JSON.parse(jsonLine));
          } else {
            reject(new Error('No JSON output from prediction script'));
          }
        } catch (error) {
          reject(new Error(`Failed to parse prediction result: ${error}`));
        }
      }
    });
    
    // Send input data to Python script
    python.stdin.write(JSON.stringify(features));
    python.stdin.end();
  });
}

const healthInputSchema = z.object({
  highBP: z.number().int().min(0).max(1),
  highChol: z.number().int().min(0).max(1),
  bmi: z.number().min(10).max(60),
  smoker: z.number().int().min(0).max(1),
  stroke: z.number().int().min(0).max(1),
  heartDiseaseOrAttack: z.number().int().min(0).max(1),
  physActivity: z.number().int().min(0).max(1),
  fruits: z.number().int().min(0).max(1),
  veggies: z.number().int().min(0).max(1),
  hvyAlcoholConsump: z.number().int().min(0).max(1),
  genHlth: z.number().int().min(1).max(5),
  mentHlth: z.number().int().min(0).max(30),
  physHlth: z.number().int().min(0).max(30),
  diffWalk: z.number().int().min(0).max(1),
  sex: z.number().int().min(0).max(1),
  age: z.number().int().min(1).max(13),
  education: z.number().int().min(1).max(6),
  income: z.number().int().min(1).max(8),
});

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  insurance: router({
    // Get insurance prediction from both models
    predict: publicProcedure // Allow anonymous users to get predictions
      .input(healthInputSchema)
      .mutation(async ({ ctx, input }) => {
        // Convert camelCase to match Python feature names
        const features = {
          HighBP: input.highBP,
          HighChol: input.highChol,
          BMI: input.bmi,
          Smoker: input.smoker,
          Stroke: input.stroke,
          HeartDiseaseorAttack: input.heartDiseaseOrAttack,
          PhysActivity: input.physActivity,
          Fruits: input.fruits,
          Veggies: input.veggies,
          HvyAlcoholConsump: input.hvyAlcoholConsump,
          GenHlth: input.genHlth,
          MentHlth: input.mentHlth,
          PhysHlth: input.physHlth,
          DiffWalk: input.diffWalk,
          Sex: input.sex,
          Age: input.age,
          Education: input.education,
          Income: input.income,
        };

        // Call ML prediction service
        const prediction = await callMLPredictor(features);

        // Save prediction to database
        const dbResult = await db.createPrediction({
          userId: ctx.user?.id || null, // Support anonymous users
          highBP: input.highBP,
          highChol: input.highChol,
          bmi: input.bmi,
          smoker: input.smoker,
          stroke: input.stroke,
          heartDiseaseOrAttack: input.heartDiseaseOrAttack,
          physActivity: input.physActivity,
          fruits: input.fruits,
          veggies: input.veggies,
          hvyAlcoholConsump: input.hvyAlcoholConsump,
          genHlth: input.genHlth,
          mentHlth: input.mentHlth,
          physHlth: input.physHlth,
          diffWalk: input.diffWalk,
          sex: input.sex,
          age: input.age,
          education: input.education,
          income: input.income,
          lrPrediction: prediction.logistic_regression.prediction as "Basic" | "Standard" | "Premium",
          lrConfidence: prediction.logistic_regression.confidence,
          rfPrediction: prediction.random_forest.prediction as "Basic" | "Standard" | "Premium",
          rfConfidence: prediction.random_forest.confidence,
          xgbPrediction: prediction.xgboost.prediction as "Basic" | "Standard" | "Premium",
          xgbConfidence: prediction.xgboost.confidence,
        });

        // Calculate personalized pricing for each model's prediction
        const healthProfile: HealthProfile = {
          highBP: input.highBP,
          highChol: input.highChol,
          bmi: input.bmi,
          smoker: input.smoker,
          stroke: input.stroke,
          heartDiseaseOrAttack: input.heartDiseaseOrAttack,
          physActivity: input.physActivity,
          fruits: input.fruits,
          veggies: input.veggies,
          hvyAlcoholConsump: input.hvyAlcoholConsump,
          genHlth: input.genHlth,
          mentHlth: input.mentHlth,
          physHlth: input.physHlth,
          diffWalk: input.diffWalk,
          sex: input.sex,
          age: input.age,
          education: input.education,
          income: input.income,
        };

        // Calculate pricing for each model
        const lrPricing = calculateAllTierPricing(
          healthProfile,
          prediction.logistic_regression.prediction as "Basic" | "Standard" | "Premium",
          prediction.logistic_regression.confidence
        );

        const rfPricing = calculateAllTierPricing(
          healthProfile,
          prediction.random_forest.prediction as "Basic" | "Standard" | "Premium",
          prediction.random_forest.confidence
        );

        const xgbPricing = calculateAllTierPricing(
          healthProfile,
          prediction.xgboost.prediction as "Basic" | "Standard" | "Premium",
          prediction.xgboost.confidence
        );

        // Return prediction with database ID and personalized pricing
        const insertId = dbResult ? (dbResult as any)[0]?.insertId : null;
        return {
          ...prediction,
          id: insertId,
          pricing: {
            logistic_regression: lrPricing,
            random_forest: rfPricing,
            xgboost: xgbPricing,
          },
        };
      }),

    // Get user's prediction history
    myHistory: protectedProcedure.query(async ({ ctx }) => {
      return await db.getPredictionsByUserId(ctx.user.id);
    }),
  }),

  admin: router({
    // Get all predictions (admin only)
    allPredictions: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }
      return await db.getAllPredictions(100);
    }),

    // Get prediction statistics
    stats: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }
      return await db.getPredictionStats();
    }),

    // Get active model metadata
    models: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }
      return await db.getActiveModels();
    }),

    // Insurance Plans Management
    getAllPlans: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }
      return await db.getAllPlans();
    }),

    getActivePlans: publicProcedure.query(async () => {
      return await db.getActivePlans();
    }),

    createPlan: protectedProcedure
      .input(z.object({
        planName: z.enum(["Basic", "Standard", "Premium"]),
        monthlyPremium: z.number(),
        annualPremium: z.number(),
        deductible: z.number(),
        coverageLimit: z.number(),
        description: z.string(),
        features: z.string(), // JSON string
      }))
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        return await db.createPlan(input);
      }),

    updatePlan: protectedProcedure
      .input(z.object({
        id: z.number(),
        planName: z.enum(["Basic", "Standard", "Premium"]).optional(),
        monthlyPremium: z.number().optional(),
        annualPremium: z.number().optional(),
        deductible: z.number().optional(),
        coverageLimit: z.number().optional(),
        description: z.string().optional(),
        features: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        const { id, ...updates } = input;
        return await db.updatePlan(id, updates);
      }),

    deactivatePlan: protectedProcedure
      .input(z.number())
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        return await db.deactivatePlan(input);
      }),

    adjustPlanPricing: protectedProcedure
      .input(z.object({
        planId: z.number(),
        newPremium: z.number(),
        adjustmentReason: z.string(),
        externalDataSource: z.string(),
        adjustmentPercentage: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        
        // Get current plan
        const plan = await db.getPlanById(input.planId);
        if (!plan) {
          throw new Error('Plan not found');
        }

        // Update plan pricing
        await db.updatePlan(input.planId, {
          monthlyPremium: input.newPremium,
          annualPremium: input.newPremium * 12 * 0.9, // 10% discount for annual
        });

        // Record adjustment
        await db.recordPlanAdjustment({
          planId: input.planId,
          adjustedBy: ctx.user.id,
          previousPremium: plan.monthlyPremium,
          newPremium: input.newPremium,
          adjustmentReason: input.adjustmentReason,
          externalDataSource: input.externalDataSource,
          adjustmentPercentage: input.adjustmentPercentage,
        });

        return { success: true };
      }),

    getPlanAdjustments: protectedProcedure
      .input(z.number().optional())
      .query(async ({ ctx, input }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        return await db.getPlanAdjustments(input);
      }),

    // Model Retraining
    getAllRetrainingJobs: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }
      return await db.getAllRetrainingJobs();
    }),

    startRetraining: protectedProcedure
      .input(z.object({
        modelType: z.enum(["LogisticRegression", "RandomForest", "XGBoost", "all"]),
        dataPath: z.string(),
        dataSize: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }

        // Get current model accuracy
        const models = await db.getActiveModels();
        const oldModel = models.find(m => m.modelType === input.modelType);

        // Create retraining job
        const jobResult = await db.createRetrainingJob({
          modelType: input.modelType,
          triggeredBy: ctx.user.id,
          status: "pending",
          dataSource: input.dataPath,
          dataSize: input.dataSize,
          oldAccuracy: oldModel?.accuracy,
        });

        // Start retraining in background
        const jobId = (jobResult as any).insertId;
        
        // Update job to running
        await db.updateRetrainingJob(jobId, {
          status: "running",
          startedAt: new Date(),
        });

        // Call Python retraining script
        try {
          const retrainScript = path.join(__dirname, 'ml_models', 'retrain_models.py');
          const cleanEnv = { ...process.env };
          delete cleanEnv.PYTHONPATH;
          delete cleanEnv.PYTHONHOME;

          const python = spawn('/usr/bin/python3.11', [
            retrainScript,
            input.dataPath,
            input.modelType === "all" ? "all" : input.modelType.toLowerCase().replace("logisticregression", "logistic").replace("randomforest", "random_forest").replace("xgboost", "xgboost")
          ], { env: cleanEnv });

          let stdout = '';
          let stderr = '';

          python.stdout.on('data', (data) => {
            stdout += data.toString();
          });

          python.stderr.on('data', (data) => {
            stderr += data.toString();
          });

          python.on('close', async (code) => {
            if (code !== 0) {
              await db.updateRetrainingJob(jobId, {
                status: "failed",
                errorMessage: stderr,
                completedAt: new Date(),
              });
            } else {
              try {
                const result = JSON.parse(stdout);
                const newAccuracy = result.models[Object.keys(result.models)[0]]?.accuracy;

                await db.updateRetrainingJob(jobId, {
                  status: "completed",
                  newAccuracy,
                  completedAt: new Date(),
                });

                // Update model metadata
                if (newAccuracy) {
                  await db.createModelMetadata({
                    modelName: input.modelType,
                    modelType: input.modelType,
                    version: new Date().toISOString(),
                    accuracy: newAccuracy,
                    trainingDate: new Date(),
                    trainingDataSize: input.dataSize,
                    isActive: 1,
                  });
                }
              } catch (error) {
                await db.updateRetrainingJob(jobId, {
                  status: "failed",
                  errorMessage: `Failed to parse results: ${error}`,
                  completedAt: new Date(),
                });
              }
            }
          });

          return { jobId, status: "running" };
        } catch (error) {
          await db.updateRetrainingJob(jobId, {
            status: "failed",
            errorMessage: String(error),
            completedAt: new Date(),
          });
          throw error;
        }
      }),

    getRetrainingJob: protectedProcedure
      .input(z.number())
      .query(async ({ ctx, input }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        return await db.getRetrainingJobById(input);
      }),
  }),

  // Plan selection procedures
  planSelection: router({
    selectPlan: publicProcedure // Allow anonymous users to select plans
      .input(z.object({
        predictionId: z.number(),
        planId: z.number(),
        selectedPlan: z.enum(["Basic", "Standard", "Premium"]),
        recommendedPlan: z.enum(["Basic", "Standard", "Premium"]),
        monthlyPremium: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        const selection = await db.createPlanSelection({
          userId: ctx.user?.id || null, // Optional - null for anonymous users
          predictionId: input.predictionId,
          planId: input.planId,
          selectedPlan: input.selectedPlan,
          recommendedPlan: input.recommendedPlan,
          monthlyPremium: input.monthlyPremium,
          status: "active",
        });
        return selection;
      }),

    getUserSelections: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getPlanSelectionsByUserId(ctx.user.id);
      }),

    updateSelectionStatus: protectedProcedure
      .input(z.object({
        selectionId: z.number(),
        status: z.enum(["pending", "active", "cancelled"]),
      }))
      .mutation(async ({ ctx, input }) => {
        return await db.updatePlanSelectionStatus(input.selectionId, input.status);
      }),
  }),
});

export type AppRouter = typeof appRouter;
