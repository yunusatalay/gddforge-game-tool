import { MotionConfig } from "motion/react";
import { Toaster } from "@/components/ui/toaster";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { detectLang } from "@/lib/i18n";
import { isHomePath } from "@/lib/route";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";

// Before the first render, so labels taken from <html lang> are right from the start.
document.documentElement.lang = detectLang();

// Animations follow the system "reduce motion" setting.
const App = () => (
  <MotionConfig reducedMotion="user">
    <Toaster />
    <ErrorBoundary>
      {isHomePath(window.location.pathname, import.meta.env.BASE_URL) ? <Index /> : <NotFound />}
    </ErrorBoundary>
  </MotionConfig>
);

export default App;
