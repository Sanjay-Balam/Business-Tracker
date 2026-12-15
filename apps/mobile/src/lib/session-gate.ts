import { Alert } from 'react-native';
import { errorMessage } from './api';
import { useCurrentSession, useMe, useStartSession } from './queries';

/**
 * With daily sessions on, selling and stock changes need an open session. Wraps such an action:
 * runs it, or explains why not and offers to start the session first.
 * The server refuses these changes anyway; this only explains it before the owner fills a bill.
 */
export function useSessionGate() {
  const me = useMe();
  const enabled = !!me.data?.sessionsEnabled;
  const current = useCurrentSession(enabled);
  const start = useStartSession();
  // While the session is still loading, let the action through: the server has the final say.
  const blocked = enabled && current.data === null;

  return (action: () => void) => {
    if (!blocked) return action();
    Alert.alert("Start today's session first", 'Selling and stock changes work once the session is started.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Start now',
        onPress: () =>
          start.mutate(undefined, {
            onSuccess: action,
            onError: (error) => Alert.alert("Couldn't start the session", errorMessage(error)),
          }),
      },
    ]);
  };
}
