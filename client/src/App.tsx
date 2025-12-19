import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import AdminPlans from "@/pages/AdminPlans";
import AdminRetrain from "@/pages/AdminRetrain";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Predict from "./pages/Predict";
import History from "./pages/History";
import Admin from "./pages/Admin";

function Router() {
  return (
    <Switch>      <Route path={"/"} component={Home} />
      <Route path="/admin/plans" component={AdminPlans} />
      <Route path="/admin/retrain" component={AdminRetrain} />      <Route path="/predict" component={Predict} />
      <Route path="/history" component={History} />
      <Route path="/admin" component={Admin} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
