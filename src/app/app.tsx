import { PageContextProvider } from "@/context/page-context";
import Router from "./router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import ThemeProvider from "@/components/containers/theme-provider";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Toasts from "@/components/containers/toasts";
import BrandingTitle from "@/components/containers/branding-title";
import "./styles.css";

const App = () => {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <PageContextProvider>
      <QueryClientProvider client={queryClient}>
        <Router />
        <BrandingTitle />
      </QueryClientProvider>
      <Toasts />
      <ConfirmDialog />
      <ThemeProvider />
    </PageContextProvider>
  );
};

export default App;
