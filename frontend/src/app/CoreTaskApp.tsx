import { useEffect, useRef } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { toast } from 'sonner';

import { ThemeProvider, useTheme } from '@/components/theme';
import RouterApp from '@/app/router';
import { NotificationProvider } from '@/features/notifications/NotificationProvider';
import { authService } from '@/features/auth/services/auth';
import authStore from '@/features/auth/store/auth';

const queryClient = new QueryClient();

function ToasterProvider() {
  const { theme } = useTheme();

  return (
    <Toaster
      theme={theme}
      position="top-center"
      closeButton
      richColors
      visibleToasts={4}
      toastOptions={{
        classNames: {
          toast: "border-border bg-background text-foreground shadow-lg",
          title: "font-semibold",
          description: "text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-muted text-muted-foreground",
        },
      }}
    />
  );
}

function CoreTaskApp() {
  const sessionRestoreStarted = useRef(false);

  useEffect(() => {
    const markAppReady = () => {
      window.dispatchEvent(new Event('coretask:ready'));
    };

    const restoreSession = () => {
      authStore.getState().startInitialization();
      void authService.restoreSession().catch((error: unknown) => {
        console.error("Could not restore the authenticated session.", error);
        authStore.getState().signOut();
        toast.error("Could not restore your session. Please try again.");
      }).finally(markAppReady);
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        restoreSession();
      }
    };

    window.addEventListener("pageshow", handlePageShow);

    if (!sessionRestoreStarted.current) {
      sessionRestoreStarted.current = true;
      restoreSession();
    }

    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark" storageKey="coretask-ui-theme">
        <NotificationProvider>
          <RouterApp />
        </NotificationProvider>
        <ToasterProvider />
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default CoreTaskApp
