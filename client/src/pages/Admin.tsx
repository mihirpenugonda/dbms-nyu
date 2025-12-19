import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Users, TrendingUp, Activity, BarChart3, Shield } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Redirect } from "wouter";

export default function Admin() {
  const { user, loading: authLoading } = useAuth();
  const { data: stats, isLoading: statsLoading } = trpc.admin.stats.useQuery();
  const { data: predictions, isLoading: predictionsLoading } = trpc.admin.allPredictions.useQuery();

  // Check if user is admin
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return <Redirect to="/" />;
  }

  const getPlanBadgeVariant = (plan: string) => {
    switch (plan) {
      case "Basic": return "default";
      case "Standard": return "secondary";
      case "Premium": return "destructive";
      default: return "outline";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="container py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
            <Shield className="w-10 h-10 text-blue-600" />
            Admin Dashboard
          </h1>
          <p className="text-gray-600">Monitor system performance and user predictions</p>
        </div>

        {/* Statistics Cards */}
        {statsLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : stats ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="shadow-lg border-l-4 border-l-blue-600">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Total Predictions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">
                  {stats.totalPredictions}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-l-4 border-l-green-600">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Basic Plans
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">
                  {stats.basicCount}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.totalPredictions > 0 ? ((stats.basicCount / stats.totalPredictions) * 100).toFixed(1) : 0}% of total
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-l-4 border-l-blue-600">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Standard Plans
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">
                  {stats.standardCount}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.totalPredictions > 0 ? ((stats.standardCount / stats.totalPredictions) * 100).toFixed(1) : 0}% of total
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-l-4 border-l-purple-600">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Premium Plans
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600">
                  {stats.premiumCount}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.totalPredictions > 0 ? ((stats.premiumCount / stats.totalPredictions) * 100).toFixed(1) : 0}% of total
                </p>
              </CardContent>
            </Card>
          </div>
        ) : null}

        {/* Model Performance */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-600" />
                  Logistic Regression Model
                </CardTitle>
                <CardDescription>Average confidence across all predictions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-blue-600 mb-2">
                  {(stats.avgLrConfidence * 100).toFixed(1)}%
                </div>
                <p className="text-sm text-gray-600">Model Accuracy: 79.4%</p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                  Random Forest Model
                </CardTitle>
                <CardDescription>Average confidence across all predictions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-purple-600 mb-2">
                  {(stats.avgRfConfidence * 100).toFixed(1)}%
                </div>
                <p className="text-sm text-gray-600">Model Accuracy: 86.7%</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Recent Predictions Table */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Recent Predictions</CardTitle>
            <CardDescription>Latest 100 insurance recommendations</CardDescription>
          </CardHeader>
          <CardContent>
            {predictionsLoading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : predictions && predictions.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>LR Prediction</TableHead>
                      <TableHead>LR Conf.</TableHead>
                      <TableHead>RF Prediction</TableHead>
                      <TableHead>RF Conf.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {predictions.map((pred) => (
                      <TableRow key={pred.id}>
                        <TableCell className="font-medium">#{pred.id}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div className="font-medium">{pred.userName || 'Unknown'}</div>
                            <div className="text-gray-500 text-xs">{pred.userEmail || 'N/A'}</div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(pred.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getPlanBadgeVariant(pred.lrPrediction)}>
                            {pred.lrPrediction}
                          </Badge>
                        </TableCell>
                        <TableCell>{(pred.lrConfidence * 100).toFixed(1)}%</TableCell>
                        <TableCell>
                          <Badge variant={getPlanBadgeVariant(pred.rfPrediction)}>
                            {pred.rfPrediction}
                          </Badge>
                        </TableCell>
                        <TableCell>{(pred.rfConfidence * 100).toFixed(1)}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center text-gray-500 py-12">
                <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium mb-2">No Predictions Yet</p>
                <p className="text-sm">Predictions will appear here once users start using the system</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
