import Ionicons from '@expo/vector-icons/Ionicons';
import { parseISO, isToday } from 'date-fns';
import { router } from 'expo-router';
import { Alert, View } from 'react-native';
import { errorMessage } from '@/lib/api';
import { dayLabel, timeOfDay } from '@/lib/format';
import { useCurrentSession, useEndSession, useMe, useStartSession } from '@/lib/queries';
import { radius, shadow, space } from '@/theme';
import { Button } from './Button';
import { Bone } from './Skeleton';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

/** "Started at 9:10 am", or "Started Yesterday, 9:10 am" for a session left open overnight. */
const startedLabel = (iso: string) =>
  isToday(parseISO(iso)) ? `Started at ${timeOfDay(iso)}` : `Started ${dayLabel(iso)}, ${timeOfDay(iso)}`;

/** Home card for daily sessions: start today's session, or end the open one. */
export function SessionCard() {
  const styles = useStyles();
  const colors = useColors();
  const me = useMe();
  const current = useCurrentSession(true);
  const start = useStartSession();
  const end = useEndSession();

  if (current.isPending) return <Bone height={124} radius={radius.xl} />;
  if (current.isError) {
    return (
      <View style={styles.card}>
        <Text variant="caption" color={colors.danger}>
          {errorMessage(current.error)}
        </Text>
        <Button title="Try again" variant="secondary" icon="refresh" onPress={() => void current.refetch()} />
      </View>
    );
  }

  const session = current.data;
  const onStart = () => start.mutate(undefined, { onError: (error) => Alert.alert("Couldn't start the session", errorMessage(error)) });

  const confirmEnd = () =>
    Alert.alert(
      'End the session?',
      me.data?.clearLeftovers
        ? "Every item's stock is recorded, then leftovers are set to 0."
        : "Every item's stock is recorded. Leftovers carry over to the next session.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End session',
          style: 'destructive',
          onPress: () =>
            end.mutate(undefined, {
              onSuccess: (ended) => router.push({ pathname: '/session/[id]', params: { id: ended.id } }),
              onError: (error) => Alert.alert("Couldn't end the session", errorMessage(error)),
            }),
        },
      ],
    );

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.dot, session ? styles.dotOpen : styles.dotClosed]}>
          <Ionicons name={session ? 'time' : 'moon-outline'} size={18} color={session ? colors.success : colors.textMuted} />
        </View>
        <View style={styles.text}>
          <Text variant="heading">{session ? 'Session open' : 'No session open'}</Text>
          <Text variant="caption">
            {session ? startedLabel(session.openedAt) : 'Start it to sell and change stock.'}
          </Text>
        </View>
      </View>
      {session ? (
        <Button title="End session" variant="secondary" icon="stop-circle-outline" onPress={confirmEnd} loading={end.isPending} />
      ) : (
        <Button title="Start today's session" icon="play" onPress={onStart} loading={start.isPending} />
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { padding: space(5), gap: space(4), borderRadius: radius.xl, backgroundColor: colors.card, ...shadow },
  top: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  dotOpen: { backgroundColor: colors.successBg },
  dotClosed: { backgroundColor: colors.muted },
  text: { flex: 1, gap: 2 },
}));
