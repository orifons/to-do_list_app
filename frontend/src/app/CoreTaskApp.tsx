import { useEffect, useRef } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster, toast } from "react-hot-toast";

import { ThemeProvider } from '@/components/theme';
import RouterApp from '@/app/router';
import { NotificationProvider } from '@/features/notifications/NotificationProvider';
import { authService } from '@/features/auth/services/auth';
import authStore from '@/features/auth/store/auth';

const queryClient = new QueryClient();

function ToasterProvider() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={12}
      toastOptions={{
        duration: 4000,
        style: {
          background: 'var(--popover)',
          color: 'var(--popover-foreground)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          boxShadow: '0 12px 32px rgb(0 0 0 / 0.16)',
          fontFamily: 'var(--font-sans)',
          fontSize: '0.875rem',
          lineHeight: 1.5,
          maxWidth: 'min(420px, calc(100vw - 32px))',
          minWidth: 0,
          overflowWrap: 'anywhere',
          padding: '14px 16px',
        },
        success: {
          duration: 3000,
          style: { borderLeft: '3px solid var(--toast-success-accent)' },
          iconTheme: {
            primary: 'var(--toast-success-accent)',
            secondary: 'var(--popover)',
          },
        },
        error: {
          duration: 5000,
          style: { borderLeft: '3px solid var(--destructive)' },
          iconTheme: {
            primary: 'var(--destructive)',
            secondary: 'var(--popover)',
          },
        },
        loading: { duration: Infinity },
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
