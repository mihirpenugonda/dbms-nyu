import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Activity, TrendingUp, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

// Plan Selection Component
function PlanSelection({ 
  recommendedPlan, 
  predictionId, 
  personalizedPricing, 
  modelName 
}: { 
  recommendedPlan: string; 
  predictionId?: number;
  personalizedPricing?: any;
  modelName?: string;
}) {
  const { data: plans } = trpc.admin.getActivePlans.useQuery();
  const selectPlanMutation = trpc.planSelection.selectPlan.useMutation();
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);

  if (!plans || plans.length === 0) {
    return null;
  }

  // Get personalized price for a specific plan tier
  const getPersonalizedPrice = (planName: string) => {
    if (!personalizedPricing) return null;
    return personalizedPricing[planName];
  };

  const handleSelectPlan = async (plan: any) => {
    if (!predictionId) {
      toast.error("Please complete a prediction first before selecting a plan");
      return;
    }

    try {
      setSelectedPlanId(plan.id);
      // Use personalized pricing if available, otherwise use base plan pricing
      const monthlyPremium = personalizedPricing 
        ? getPersonalizedPrice(plan.planName)?.monthlyPremium 
        : plan.monthlyPremium;
      
      await selectPlanMutation.mutateAsync({
        predictionId,
        planId: plan.id,
        selectedPlan: plan.planName,
        recommendedPlan: recommendedPlan as "Basic" | "Standard" | "Premium",
        monthlyPremium,
      });
      toast.success(`Successfully selected ${plan.planName} plan at $${monthlyPremium}/month!`);
    } catch (error) {
      toast.error("Failed to select plan. Please try again.");
      setSelectedPlanId(null);
    }
  };

  const getPlanBadge = (planName: string) => {
    if (planName === recommendedPlan) {
      return <span className="ml-2 text-xs bg-green-600 text-white px-2 py-1 rounded">Recommended</span>;
    }
    return null;
  };

  return (
    <Card className="shadow-lg border-2 border-blue-300">
      <CardHeader>
        <CardTitle>Select Your Insurance Plan</CardTitle>
        <CardDescription>
          Choose from our available plans. The {recommendedPlan} plan is recommended based on your health profile.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.id} className={`cursor-pointer transition-all hover:shadow-lg ${plan.planName === recommendedPlan ? 'border-2 border-green-500' : ''}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {plan.planName}
                  {getPlanBadge(plan.planName)}
                </CardTitle>
                <CardDescription className="space-y-1">
                  {personalizedPricing ? (
                    <>
                      <div className="text-3xl font-bold text-foreground">
                        ${getPersonalizedPrice(plan.planName)?.monthlyPremium}/mo
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Base: ${getPersonalizedPrice(plan.planName)?.basePrice} × Risk: {getPersonalizedPrice(plan.planName)?.riskMultiplier}×
                      </div>
                      {modelName && (
                        <div className="text-xs font-medium text-blue-600">
                          {modelName} Model Pricing
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-2xl font-bold">
                      ${plan.monthlyPremium}/month
                    </div>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><strong>Coverage Limit:</strong> ${plan.coverageLimit.toLocaleString()}</p>
                  <p><strong>Deductible:</strong> ${plan.deductible.toLocaleString()}</p>
                  <div className="mt-4">
                    <p className="font-semibold mb-2">Features:</p>
                    <ul className="list-disc list-inside text-xs space-y-1">
                      {plan.features.split(',').map((feature, idx) => (
                        <li key={idx}>{feature.trim()}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <Button 
                  className="w-full mt-4" 
                  variant={plan.planName === recommendedPlan ? "default" : "outline"}
                  onClick={() => handleSelectPlan(plan)}
                  disabled={selectPlanMutation.isPending || selectedPlanId === plan.id}
                >
                  {selectedPlanId === plan.id && selectPlanMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Selecting...
                    </>
                  ) : selectedPlanId === plan.id ? (
                    "Selected ✓"
                  ) : (
                    `Select ${plan.planName}`
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface HealthData {
  highBP: number;
  highChol: number;
  bmi: number;
  smoker: number;
  stroke: number;
  heartDiseaseOrAttack: number;
  physActivity: number;
  fruits: number;
  veggies: number;
  hvyAlcoholConsump: number;
  genHlth: number;
  mentHlth: number;
  physHlth: number;
  diffWalk: number;
  sex: number;
  age: number;
  education: number;
  income: number;
}

export default function Predict() {
  const [formData, setFormData] = useState<HealthData>({
    highBP: 0,
    highChol: 0,
    bmi: 25,
    smoker: 0,
    stroke: 0,
    heartDiseaseOrAttack: 0,
    physActivity: 1,
    fruits: 1,
    veggies: 1,
    hvyAlcoholConsump: 0,
    genHlth: 3,
    mentHlth: 0,
    physHlth: 0,
    diffWalk: 0,
    sex: 0,
    age: 7,
    education: 4,
    income: 5,
  });

  const [prediction, setPrediction] = useState<any>(null);

  const predictMutation = trpc.insurance.predict.useMutation({
    onSuccess: (data) => {
      setPrediction(data);
      toast.success("Prediction completed successfully!");
    },
    onError: (error) => {
      toast.error(`Prediction failed: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    predictMutation.mutate(formData);
  };

  const updateField = (field: keyof HealthData, value: number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case "Basic": return "text-green-600 bg-green-50 border-green-200";
      case "Standard": return "text-blue-600 bg-blue-50 border-blue-200";
      case "Premium": return "text-purple-600 bg-purple-50 border-purple-200";
      default: return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container py-8 max-w-7xl">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-2 text-foreground">
            Insurance Recommendation System
          </h1>
          <p className="text-gray-600">AI-powered insurance tier prediction using dual ML models</p>
          <div className="flex justify-center gap-6 mt-4 text-sm">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <span>Logistic Regression: <strong>79.4%</strong> accuracy</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-600" />
              <span>Random Forest: <strong>86.7%</strong> accuracy</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Form */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Health Information</CardTitle>
              <CardDescription>Enter your health indicators for insurance recommendation</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Binary Health Conditions */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="mb-2">High Blood Pressure</Label>
                    <Select value={formData.highBP.toString()} onValueChange={(v) => updateField('highBP', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2">High Cholesterol</Label>
                    <Select value={formData.highChol.toString()} onValueChange={(v) => updateField('highChol', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="mb-2">Smoker</Label>
                    <Select value={formData.smoker.toString()} onValueChange={(v) => updateField('smoker', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2">Stroke History</Label>
                    <Select value={formData.stroke.toString()} onValueChange={(v) => updateField('stroke', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label className="mb-2">Heart Disease or Attack</Label>
                  <Select value={formData.heartDiseaseOrAttack.toString()} onValueChange={(v) => updateField('heartDiseaseOrAttack', parseInt(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">No</SelectItem>
                      <SelectItem value="1">Yes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Lifestyle */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="mb-2">Physical Activity</Label>
                    <Select value={formData.physActivity.toString()} onValueChange={(v) => updateField('physActivity', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2">Difficulty Walking</Label>
                    <Select value={formData.diffWalk.toString()} onValueChange={(v) => updateField('diffWalk', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="mb-2">Eat Fruits Daily</Label>
                    <Select value={formData.fruits.toString()} onValueChange={(v) => updateField('fruits', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2">Eat Veggies Daily</Label>
                    <Select value={formData.veggies.toString()} onValueChange={(v) => updateField('veggies', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2">Heavy Alcohol</Label>
                    <Select value={formData.hvyAlcoholConsump.toString()} onValueChange={(v) => updateField('hvyAlcoholConsump', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No</SelectItem>
                        <SelectItem value="1">Yes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Numeric Inputs */}
                <div>
                  <Label className="mb-2">BMI (Body Mass Index)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="10"
                    max="60"
                    value={formData.bmi}
                    onChange={(e) => updateField('bmi', parseFloat(e.target.value))}
                  />
                </div>

                <div>
                  <Label className="mb-2">General Health (1=Excellent, 5=Poor)</Label>
                  <Select value={formData.genHlth.toString()} onValueChange={(v) => updateField('genHlth', parseInt(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 - Excellent</SelectItem>
                      <SelectItem value="2">2 - Very Good</SelectItem>
                      <SelectItem value="3">3 - Good</SelectItem>
                      <SelectItem value="4">4 - Fair</SelectItem>
                      <SelectItem value="5">5 - Poor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="mb-2">Mental Health (bad days/month)</Label>
                    <Input
                      type="number"
                      min="0"
                      max="30"
                      value={formData.mentHlth}
                      onChange={(e) => updateField('mentHlth', parseInt(e.target.value))}
                    />
                  </div>
                  <div>
                    <Label className="mb-2">Physical Health (bad days/month)</Label>
                    <Input
                      type="number"
                      min="0"
                      max="30"
                      value={formData.physHlth}
                      onChange={(e) => updateField('physHlth', parseInt(e.target.value))}
                    />
                  </div>
                </div>

                {/* Demographics */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="mb-2">Sex</Label>
                    <Select value={formData.sex.toString()} onValueChange={(v) => updateField('sex', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">Female</SelectItem>
                        <SelectItem value="1">Male</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2">Age Category (1-13)</Label>
                    <Select value={formData.age.toString()} onValueChange={(v) => updateField('age', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">18-24</SelectItem>
                        <SelectItem value="2">25-29</SelectItem>
                        <SelectItem value="3">30-34</SelectItem>
                        <SelectItem value="4">35-39</SelectItem>
                        <SelectItem value="5">40-44</SelectItem>
                        <SelectItem value="6">45-49</SelectItem>
                        <SelectItem value="7">50-54</SelectItem>
                        <SelectItem value="8">55-59</SelectItem>
                        <SelectItem value="9">60-64</SelectItem>
                        <SelectItem value="10">65-69</SelectItem>
                        <SelectItem value="11">70-74</SelectItem>
                        <SelectItem value="12">75-79</SelectItem>
                        <SelectItem value="13">80+</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="mb-2">Education Level (1-6)</Label>
                    <Select value={formData.education.toString()} onValueChange={(v) => updateField('education', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Never attended</SelectItem>
                        <SelectItem value="2">Elementary</SelectItem>
                        <SelectItem value="3">Some high school</SelectItem>
                        <SelectItem value="4">High school graduate</SelectItem>
                        <SelectItem value="5">Some college</SelectItem>
                        <SelectItem value="6">College graduate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2">Income Level (1-8)</Label>
                    <Select value={formData.income.toString()} onValueChange={(v) => updateField('income', parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">&lt;$10k</SelectItem>
                        <SelectItem value="2">$10k-$15k</SelectItem>
                        <SelectItem value="3">$15k-$20k</SelectItem>
                        <SelectItem value="4">$20k-$25k</SelectItem>
                        <SelectItem value="5">$25k-$35k</SelectItem>
                        <SelectItem value="6">$35k-$50k</SelectItem>
                        <SelectItem value="7">$50k-$75k</SelectItem>
                        <SelectItem value="8">&gt;$75k</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={predictMutation.isPending}>
                  {predictMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    "Get Insurance Recommendation"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Prediction Results */}
          <div className="space-y-6">
            {prediction ? (
              <>
                {/* Model Predictions */}
                <Card className="shadow-lg border-2 border-blue-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-blue-600" />
                      Logistic Regression Model
                    </CardTitle>
                    <CardDescription>Accuracy: 79.4%</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className={`p-4 rounded-lg border-2 ${getPlanColor(prediction.logistic_regression.prediction)}`}>
                      <div className="text-2xl font-bold mb-2">{prediction.logistic_regression.prediction} Plan</div>
                      <div className="text-sm mb-3">Confidence: {(prediction.logistic_regression.confidence * 100).toFixed(1)}%</div>
                      <Progress value={prediction.logistic_regression.confidence * 100} className="h-2" />
                    </div>
                    <div className="mt-4 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Basic Plan:</span>
                        <strong>{(prediction.logistic_regression.probabilities.Basic * 100).toFixed(1)}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Standard Plan:</span>
                        <strong>{(prediction.logistic_regression.probabilities.Standard * 100).toFixed(1)}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Premium Plan:</span>
                        <strong>{(prediction.logistic_regression.probabilities.Premium * 100).toFixed(1)}%</strong>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-lg border-2 border-purple-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-purple-600" />
                      Random Forest Model
                    </CardTitle>
                    <CardDescription>Accuracy: 86.7% (Recommended)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className={`p-4 rounded-lg border-2 ${getPlanColor(prediction.random_forest.prediction)}`}>
                      <div className="text-2xl font-bold mb-2">{prediction.random_forest.prediction} Plan</div>
                      <div className="text-sm mb-3">Confidence: {(prediction.random_forest.confidence * 100).toFixed(1)}%</div>
                      <Progress value={prediction.random_forest.confidence * 100} className="h-2" />
                    </div>
                    <div className="mt-4 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Basic Plan:</span>
                        <strong>{(prediction.random_forest.probabilities.Basic * 100).toFixed(1)}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Standard Plan:</span>
                        <strong>{(prediction.random_forest.probabilities.Standard * 100).toFixed(1)}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Premium Plan:</span>
                        <strong>{(prediction.random_forest.probabilities.Premium * 100).toFixed(1)}%</strong>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-lg border-2 border-green-200">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-green-600" />
                      XGBoost Model
                    </CardTitle>
                    <CardDescription>Accuracy: 93.6% (Highest Accuracy)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className={`p-4 rounded-lg border-2 ${getPlanColor(prediction.xgboost.prediction)}`}>
                      <div className="text-2xl font-bold mb-2">{prediction.xgboost.prediction} Plan</div>
                      <div className="text-sm mb-3">Confidence: {(prediction.xgboost.confidence * 100).toFixed(1)}%</div>
                      <Progress value={prediction.xgboost.confidence * 100} className="h-2" />
                    </div>
                    <div className="mt-4 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Basic Plan:</span>
                        <strong>{(prediction.xgboost.probabilities.Basic * 100).toFixed(1)}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Standard Plan:</span>
                        <strong>{(prediction.xgboost.probabilities.Standard * 100).toFixed(1)}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Premium Plan:</span>
                        <strong>{(prediction.xgboost.probabilities.Premium * 100).toFixed(1)}%</strong>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Feature Importance */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertCircle className="w-5 h-5" />
                      Top Risk Factors
                    </CardTitle>
                    <CardDescription>Most important features in the prediction</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(prediction.feature_importance).slice(0, 5).map(([feature, importance]: [string, any]) => (
                        <div key={feature}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="font-medium">{feature}</span>
                            <span className="text-gray-600">{(importance * 100).toFixed(1)}%</span>
                          </div>
                          <Progress value={importance * 100} className="h-2" />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Insurance Plan Selection - Using XGBoost Model Pricing (Highest Accuracy) */}
                <PlanSelection 
                  recommendedPlan={prediction.xgboost.prediction} 
                  predictionId={prediction.id}
                  personalizedPricing={prediction.pricing?.xgboost}
                  modelName="XGBoost"
                />
              </>
            ) : (
              <Card className="shadow-lg">
                <CardContent className="pt-6">
                  <div className="text-center text-gray-500 py-12">
                    <Activity className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium mb-2">No Prediction Yet</p>
                    <p className="text-sm">Fill out the form and click "Get Insurance Recommendation" to see results</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
