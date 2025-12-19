import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { APP_TITLE, getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Upload, RefreshCw, CheckCircle, XCircle, Clock, Activity } from "lucide-react";
import { useState } from "react";
import { Redirect } from "wouter";
import { toast } from "sonner";
// Storage upload will be handled via tRPC

export default function AdminRetrain() {
  const { user, loading } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [modelType, setModelType] = useState<"LogisticRegression" | "RandomForest" | "XGBoost" | "all">("all");
  const [uploading, setUploading] = useState(false);

  const { data: retrainingJobs, refetch } = trpc.admin.getAllRetrainingJobs.useQuery(undefined, {
    enabled: user?.role === "admin",
    refetchInterval: 5000, // Poll every 5 seconds
  });

  const startRetraining = trpc.admin.startRetraining.useMutation({
    onSuccess: () => {
      toast.success("Model retraining started successfully");
      setSelectedFile(null);
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to start retraining: ${error.message}`);
    },
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    window.location.href = getLoginUrl();
    return null;
  }

  if (user.role !== "admin") {
    return <Redirect to="/" />;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUploadAndRetrain = async () => {
    if (!selectedFile) {
      toast.error("Please select a CSV file");
      return;
    }

    setUploading(true);

    try {
      // For now, use a placeholder path
      // In production, this would upload to S3 first
      const dataPath = `/tmp/${selectedFile.name}`;

      // Start retraining
      await startRetraining.mutateAsync({
        modelType,
        dataPath,
        dataSize: selectedFile.size,
      });

      setUploading(false);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to start retraining");
      setUploading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge>;
      case "failed":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      case "running":
        return <Badge className="bg-blue-600"><Activity className="h-3 w-3 mr-1 animate-pulse" />Running</Badge>;
      default:
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">{APP_TITLE} - Model Retraining</h1>
            <Button variant="outline" onClick={() => window.location.href = "/admin"}>
              Back to Admin
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6">
          {/* Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle>Upload Training Data</CardTitle>
              <CardDescription>
                Upload a CSV file with new health data to retrain the machine learning models.
                The file must contain the same 18 features plus a target column (Diabetes_binary or InsuranceTier).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="file" className="mb-2">Training Data File (CSV)</Label>
                  <Input
                    id="file"
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    disabled={uploading}
                  />
                  {selectedFile && (
                    <p className="text-sm text-muted-foreground">
                      Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
                    </p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="modelType" className="mb-2">Model to Retrain</Label>
                  <Select value={modelType} onValueChange={(value: any) => setModelType(value)}>
                    <SelectTrigger id="modelType">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Models</SelectItem>
                      <SelectItem value="LogisticRegression">Logistic Regression</SelectItem>
                      <SelectItem value="RandomForest">Random Forest</SelectItem>
                      <SelectItem value="XGBoost">XGBoost</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  onClick={handleUploadAndRetrain}
                  disabled={!selectedFile || uploading}
                  className="w-full"
                >
                  {uploading ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Uploading and Starting Retraining...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload and Start Retraining
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Retraining Jobs History */}
          <Card>
            <CardHeader>
              <CardTitle>Retraining History</CardTitle>
              <CardDescription>
                Track the status and results of model retraining jobs
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!retrainingJobs || retrainingJobs.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No retraining jobs yet. Upload training data to get started.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Old Accuracy</TableHead>
                      <TableHead>New Accuracy</TableHead>
                      <TableHead>Improvement</TableHead>
                      <TableHead>Data Size</TableHead>
                      <TableHead>Started</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {retrainingJobs.map((job) => {
                      const improvement = job.newAccuracy && job.oldAccuracy
                        ? ((job.newAccuracy - job.oldAccuracy) * 100).toFixed(2)
                        : null;

                      return (
                        <TableRow key={job.id}>
                          <TableCell className="font-mono">#{job.id}</TableCell>
                          <TableCell>{job.modelType}</TableCell>
                          <TableCell>{getStatusBadge(job.status)}</TableCell>
                          <TableCell>
                            {job.oldAccuracy ? `${(job.oldAccuracy * 100).toFixed(2)}%` : "N/A"}
                          </TableCell>
                          <TableCell>
                            {job.newAccuracy ? `${(job.newAccuracy * 100).toFixed(2)}%` : "N/A"}
                          </TableCell>
                          <TableCell>
                            {improvement ? (
                              <span className={parseFloat(improvement) > 0 ? "text-green-600" : "text-red-600"}>
                                {parseFloat(improvement) > 0 ? "+" : ""}{improvement}%
                              </span>
                            ) : "N/A"}
                          </TableCell>
                          <TableCell>{job.dataSize ? `${(job.dataSize / 1024).toFixed(2)} KB` : "N/A"}</TableCell>
                          <TableCell>
                            {job.createdAt ? new Date(job.createdAt).toLocaleString() : "N/A"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
