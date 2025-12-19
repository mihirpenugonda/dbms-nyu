/**
 * Seed script to populate insurance plans in the database
 * Run with: tsx seed-plans.mjs
 */

import { drizzle } from "drizzle-orm/mysql2";
import { insurancePlans } from "./drizzle/schema.ts";

const db = drizzle(process.env.DATABASE_URL);

const plans = [
  {
    planName: "Basic",
    monthlyPremium: 150,
    annualPremium: 1800,
    deductible: 5000,
    coverageLimit: 50000,
    description: "Affordable coverage for low-risk individuals with minimal health issues",
    features: "Annual checkup, Emergency care, Generic prescriptions, Preventive care",
    isActive: 1,
  },
  {
    planName: "Standard",
    monthlyPremium: 300,
    annualPremium: 3600,
    deductible: 2500,
    coverageLimit: 150000,
    description: "Comprehensive coverage for individuals with moderate health conditions",
    features: "All Basic features, Specialist visits, Brand-name prescriptions, Mental health services, Physical therapy",
    isActive: 1,
  },
  {
    planName: "Premium",
    monthlyPremium: 500,
    annualPremium: 6000,
    deductible: 1000,
    coverageLimit: 500000,
    description: "Full coverage for high-risk individuals with multiple health conditions",
    features: "All Standard features, Chronic disease management, Home healthcare, Advanced diagnostics, Dental and vision, 24/7 telehealth",
    isActive: 1,
  },
];

async function seedPlans() {
  try {
    console.log("Seeding insurance plans...");
    
    for (const plan of plans) {
      try {
        await db.insert(insurancePlans).values(plan);
        console.log(`✓ Created ${plan.planName} plan`);
      } catch (error) {
        if (error.message.includes("Duplicate entry")) {
          console.log(`- ${plan.planName} plan already exists, skipping`);
        } else {
          throw error;
        }
      }
    }
    
    console.log("\n✓ Insurance plans seeded successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding plans:", error);
    process.exit(1);
  }
}

seedPlans();
