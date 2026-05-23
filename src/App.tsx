import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import PatioDetail from "./pages/PatioDetail";
import Report from "./pages/Report";
import Admin from "./pages/Admin";
import HappyHours from "./pages/HappyHours";
import Onboarding from "./pages/Onboarding";
import BetaWelcome from "./pages/BetaWelcome";
import Feedback from "./pages/Feedback";
import AdminFeedback from "./pages/AdminFeedback";
import AdminHappyHours from "./pages/AdminHappyHours";
import NotFound from "./pages/NotFound";
import Saved from "./pages/Saved";
import SavedList from "./pages/SavedList";
import { FeedbackFloatingButton } from "./components/FeedbackFloatingButton";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/beta-welcome" element={<BetaWelcome />} />
          <Route path="/beta-notes" element={<BetaWelcome />} />
          <Route path="/patio/:id" element={<PatioDetail />} />
          <Route path="/report" element={<Report />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/feedback" element={<AdminFeedback />} />
          <Route path="/admin/happy-hours" element={<AdminHappyHours />} />
          <Route path="/happy-hours" element={<HappyHours />} />
          <Route path="/feedback" element={<Feedback />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/saved/:listId" element={<SavedList />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        <FeedbackFloatingButton />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

