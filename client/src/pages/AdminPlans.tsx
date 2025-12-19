import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Plus, Edit, Trash2, TrendingUp } from "lucide-react";
import { useLocation } from "wouter";

export default function AdminPlans() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [adjustmentDialogOpen, setAdjustmentDialogOpen] = useState(false);
  const [selectedPlanForAdjustment, setSelectedPlanForAdjustment] = useState<any>(null);

  const { data: plans, isLoading, refetch } = trpc.admin.getAllPlans.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const createPlan = trpc.admin.createPlan.useMutation({
    onSuccess: () => {
      toast.success("Plan created successfully");
      refetch();
      setIsDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Failed to create plan: ${error.message}`);
    },
  });

  const updatePlan = trpc.admin.updatePlan.useMutation({
    onSuccess: () => {
      toast.success("Plan updated successfully");
      refetch();
      setIsDialogOpen(false);
      setEditingPlan(null);
    },
    onError: (error) => {
      toast.error(`Failed to update plan: ${error.message}`);
    },
  });

  const deactivatePlan = trpc.admin.deactivatePlan.useMutation({
    onSuccess: () => {
      toast.success("Plan deactivated successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to deactivate plan: ${error.message}`);
    },
  });

  const adjustPlanPricing = trpc.admin.adjustPlanPricing.useMutation({
    onSuccess: () => {
      toast.success("Plan pricing adjusted successfully");
      refetch();
      setAdjustmentDialogOpen(false);
      setSelectedPlanForAdjustment(null);
    },
    onError: (error) => {
      toast.error(`Failed to adjust pricing: ${error.message}`);
    },
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    setLocation("/");
    return null;
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const planData = {
      planName: formData.get("planName") as "Basic" | "Standard" | "Premium",
      monthlyPremium: parseFloat(formData.get("monthlyPremium") as string),
      annualPremium: parseFloat(formData.get("annualPremium") as string),
      deductible: parseFloat(formData.get("deductible") as string),
      coverageLimit: parseFloat(formData.get("coverageLimit") as string),
      description: formData.get("description") as string,
      features: formData.get("features") as string,
    };

    if (editingPlan) {
      updatePlan.mutate({ id: editingPlan.id, ...planData });
    } else {
      createPlan.mutate(planData);
    }
  };

  const handleAdjustPricing = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const adjustmentPercentage = parseFloat(formData.get("adjustmentPercentage") as string);
    const newPremium = selectedPlanForAdjustment.monthlyPremium * (1 + adjustmentPercentage / 100);

    adjustPlanPricing.mutate({
      planId: selectedPlanForAdjustment.id,
      newPremium,
      adjustmentReason: formData.get("adjustmentReason") as string,
      externalDataSource: formData.get("externalDataSource") as string,
      adjustmentPercentage,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-8 max-w-7xl">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Insurance Plans Management</h1>
            <p className="text-muted-foreground mt-2">Manage insurance tiers and pricing strategy</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setEditingPlan(null)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Plan
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingPlan ? "Edit Plan" : "Create New Plan"}</DialogTitle>
                <DialogDescription>
                  {editingPlan ? "Update plan details" : "Add a new insurance plan"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label className="mb-2">Plan Name</Label>
                  <select
                    name="planName"
                    defaultValue={editingPlan?.planName || "Basic"}
                    className="w-full p-2 border rounded"
                    required
                  >
                    <option value="Basic">Basic</option>
                    <option value="Standard">Standard</option>
                    <option value="Premium">Premium</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="mb-2">Monthly Premium ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      name="monthlyPremium"
                      defaultValue={editingPlan?.monthlyPremium}
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-2">Annual Premium ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      name="annualPremium"
                      defaultValue={editingPlan?.annualPremium}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="mb-2">Deductible ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      name="deductible"
                      defaultValue={editingPlan?.deductible}
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-2">Coverage Limit ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      name="coverageLimit"
                      defaultValue={editingPlan?.coverageLimit}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label className="mb-2">Description</Label>
                  <Textarea
                    name="description"
                    defaultValue={editingPlan?.description}
                    rows={3}
                    required
                  />
                </div>

                <div>
                  <Label className="mb-2">Features (JSON array as string)</Label>
                  <Textarea
                    name="features"
                    defaultValue={editingPlan?.features || '["Feature 1", "Feature 2", "Feature 3"]'}
                    rows={3}
                    placeholder='["Feature 1", "Feature 2"]'
                    required
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createPlan.isPending || updatePlan.isPending}>
                    {(createPlan.isPending || updatePlan.isPending) && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {editingPlan ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans?.map((plan) => {
              const features = JSON.parse(plan.features);
              return (
                <Card key={plan.id} className={plan.isActive ? "" : "opacity-50"}>
                  <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                      {plan.planName}
                      {!plan.isActive && (
                        <span className="text-sm font-normal text-muted-foreground">(Inactive)</span>
                      )}
                    </CardTitle>
                    <CardDescription>{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Monthly Premium:</span>
                        <span className="font-semibold">${plan.monthlyPremium.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Annual Premium:</span>
                        <span className="font-semibold">${plan.annualPremium.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Deductible:</span>
                        <span className="font-semibold">${plan.deductible.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Coverage Limit:</span>
                        <span className="font-semibold">${plan.coverageLimit.toLocaleString()}</span>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-medium mb-2">Features:</p>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {features.map((feature: string, idx: number) => (
                          <li key={idx}>• {feature}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setEditingPlan(plan);
                          setIsDialogOpen(true);
                        }}
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSelectedPlanForAdjustment(plan);
                          setAdjustmentDialogOpen(true);
                        }}
                      >
                        <TrendingUp className="mr-2 h-4 w-4" />
                        Adjust
                      </Button>
                      {plan.isActive && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Deactivate ${plan.planName} plan?`)) {
                              deactivatePlan.mutate(plan.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pricing Adjustment Dialog */}
        <Dialog open={adjustmentDialogOpen} onOpenChange={setAdjustmentDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adjust Plan Pricing</DialogTitle>
              <DialogDescription>
                Adjust pricing based on external data analysis (Strategic Component)
              </DialogDescription>
            </DialogHeader>
            {selectedPlanForAdjustment && (
              <form onSubmit={handleAdjustPricing} className="space-y-4">
                <div>
                  <Label className="mb-2">Current Monthly Premium</Label>
                  <Input
                    value={`$${selectedPlanForAdjustment.monthlyPremium.toFixed(2)}`}
                    disabled
                  />
                </div>

                <div>
                  <Label className="mb-2">Adjustment Percentage (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    name="adjustmentPercentage"
                    placeholder="e.g., 5 for 5% increase, -3 for 3% decrease"
                    required
                  />
                </div>

                <div>
                  <Label className="mb-2">Adjustment Reason</Label>
                  <Textarea
                    name="adjustmentReason"
                    placeholder="e.g., Increased diabetes prevalence in CDC 2024 data"
                    rows={3}
                    required
                  />
                </div>

                <div>
                  <Label className="mb-2">External Data Source</Label>
                  <Input
                    name="externalDataSource"
                    placeholder="e.g., CDC Diabetes Dataset 2024"
                    required
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAdjustmentDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={adjustPlanPricing.isPending}>
                    {adjustPlanPricing.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Apply Adjustment
                  </Button>
                </div>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
