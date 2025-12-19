import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, History as HistoryIcon } from "lucide-react";

export default function History() {
  const { data: predictions, isLoading } = trpc.insurance.myHistory.useQuery();

  const getPlanBadgeVariant = (plan: string) => {
    switch (plan) {
      case "Basic": return "default";
      case "Standard": return "secondary";
      case "Premium": return "destructive";
      default: return "outline";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
            <HistoryIcon className="w-10 h-10 text-blue-600" />
            My Prediction History
          </h1>
          <p className="text-gray-600">View your past insurance recommendations</p>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Past Predictions</CardTitle>
            <CardDescription>All your insurance tier predictions</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : predictions && predictions.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>LR Prediction</TableHead>
                      <TableHead>LR Confidence</TableHead>
                      <TableHead>RF Prediction</TableHead>
                      <TableHead>RF Confidence</TableHead>
                      <TableHead>BMI</TableHead>
                      <TableHead>Age</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {predictions.map((pred) => (
                      <TableRow key={pred.id}>
                        <TableCell className="font-medium">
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
                        <TableCell>{pred.bmi.toFixed(1)}</TableCell>
                        <TableCell>{pred.age}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center text-gray-500 py-12">
                <HistoryIcon className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium mb-2">No Predictions Yet</p>
                <p className="text-sm">Make your first prediction to see it here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
