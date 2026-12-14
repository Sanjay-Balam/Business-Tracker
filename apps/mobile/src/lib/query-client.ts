import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import { ApiError } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {

      staleTime: 5 * 60_000,
      // Keep data for screens you left, so coming back shows it instantly instead of a skeleton.
      gcTime: 30 * 60_000,
      // Retry network hiccups and server errors, never "not found" / "not allowed" style answers.
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
});

AppState.addEventListener('change', (status) => {
  if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
});
