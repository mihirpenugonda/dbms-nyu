import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, TrendingUp, History, Shield, ArrowRight, CheckCircle2 } from "lucide-react";
import { APP_LOGO, APP_TITLE, getLoginUrl } from "@/const";
import { Link } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Activity className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="container py-16 max-w-6xl">
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-primary text-primary-foreground shadow-lg">
              <Activity className="w-16 h-16" />
            </div>
          </div>
          <h1 className="text-5xl font-bold mb-4 text-foreground">
            {APP_TITLE}
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            AI-powered insurance tier prediction using three machine learning models trained on 230,000+ health records
          </p>
          
          {!isAuthenticated ? (
            <div className="flex justify-center gap-4">
              <Button size="lg" asChild className="shadow-lg">
                <a href={getLoginUrl()}>
                  Get Started <ArrowRight className="ml-2 w-5 h-5" />
                </a>
              </Button>
            </div>
          ) : (
            <div className="flex justify-center gap-4">
              <Button size="lg" asChild className="shadow-lg">
                <Link href="/predict">
                  Get Prediction <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="shadow-lg">
                <Link href="/history">
                  View History
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* Model Performance */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <Card className="shadow-xl border-2 border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-600">
                <Activity className="w-6 h-6" />
                Logistic Regression Model
              </CardTitle>
              <CardDescription>Linear classification approach</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-5xl font-bold text-blue-600 mb-4">79.4%</div>
              <p className="text-muted-foreground mb-4">Accuracy on 45,895 test samples</p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Fast predictions</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Interpretable coefficients</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Probability estimates</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xl border-2 border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-600">
                <TrendingUp className="w-6 h-6" />
                Random Forest Model
              </CardTitle>
              <CardDescription>Ensemble learning approach</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-5xl font-bold text-purple-600 mb-4">86.7%</div>
              <p className="text-muted-foreground mb-4">Accuracy on 45,895 test samples</p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Higher accuracy</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Feature importance analysis</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Robust to outliers</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xl border-2 border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-600">
                <TrendingUp className="w-6 h-6" />
                XGBoost Model
              </CardTitle>
              <CardDescription>Gradient boosting (Highest Accuracy)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-5xl font-bold text-green-600 mb-4">93.6%</div>
              <p className="text-muted-foreground mb-4">Accuracy on 45,895 test samples</p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Highest accuracy</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Advanced gradient boosting</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Production-ready performance</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-8 text-foreground">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="shadow-lg">
              <CardHeader>
                <div className="w-12 h-12 bg-accent flex items-center justify-center mb-4">
                  <Activity className="w-6 h-6 text-accent-foreground" />
                </div>
                <CardTitle>1. Enter Health Data</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Provide 18 health indicators including blood pressure, cholesterol, BMI, lifestyle factors, and demographics
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <div className="w-12 h-12 bg-accent flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-accent-foreground" />
                </div>
                <CardTitle>2. AI Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Both ML models analyze your data and predict the most suitable insurance tier with confidence scores
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <div className="w-12 h-12 bg-accent flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-6 h-6 text-accent-foreground" />
                </div>
                <CardTitle>3. Get Recommendation</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Receive insurance tier recommendations (Basic, Standard, or Premium) with detailed feature importance
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Insurance Tiers */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-8 text-foreground">Insurance Tiers</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="shadow-lg border-2 border-green-200 bg-green-50/50">
              <CardHeader>
                <CardTitle className="text-green-600">Basic Plan</CardTitle>
                <CardDescription>Low risk profile</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Suitable for individuals with minimal health issues and healthy lifestyle habits
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-blue-200 bg-blue-50/50">
              <CardHeader>
                <CardTitle className="text-blue-600">Standard Plan</CardTitle>
                <CardDescription>Medium risk profile</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Recommended for individuals with some health conditions or moderate risk factors
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-purple-200 bg-purple-50/50">
              <CardHeader>
                <CardTitle className="text-purple-600">Premium Plan</CardTitle>
                <CardDescription>High risk profile</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Designed for individuals with multiple health conditions or significant risk factors
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* CTA */}
        {isAuthenticated && (
          <div className="text-center">
            <Card className="shadow-xl bg-primary text-primary-foreground border-0">
              <CardContent className="pt-8 pb-8">
                <h3 className="text-2xl font-bold mb-4">Ready to Get Your Recommendation?</h3>
                <p className="mb-6 opacity-90">
                  Get personalized insurance tier predictions in seconds
                </p>
                <Button size="lg" variant="secondary" asChild>
                  <Link href="/predict">
                    Start Prediction <ArrowRight className="ml-2 w-5 h-5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Admin Link */}
        {user?.role === 'admin' && (
          <div className="text-center mt-8">
            <Button variant="outline" asChild>
              <Link href="/admin">
                <Shield className="w-4 h-4 mr-2" />
                Admin Dashboard
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
