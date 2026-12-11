import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { type PropsWithChildren, useState } from 'react'
import { BrowserRouter } from 'react-router-dom'

import { SessionExpiredError } from '@/shared/auth/sessionExpired'
import { clearAuthToken } from '@/shared/auth/token'

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        // A request the server rejected as unauthenticated ends the session: show logged out.
        mutationCache: new MutationCache({
          onError: (error) => {
            if (error instanceof SessionExpiredError) clearAuthToken()
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter
          future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
        >
          {children}
        </BrowserRouter>
      </AuthProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
