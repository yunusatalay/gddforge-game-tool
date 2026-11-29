import { MotionConfig } from "motion/react";
import { Toaster } from "@/components/ui/toaster";
import { isHomePath } from "@/lib/route";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";

// Animations follow the system "reduce motion" setting.
const App = () => (
  <MotionConfig reducedMotion="user">
    <Toaster />
    {isHomePath(window.location.pathname, import.meta.env.BASE_URL) ? <Index /> : <NotFound />}
  </MotionConfig>
);

export default App;
