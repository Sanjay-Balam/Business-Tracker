import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import type { IconName } from '@/components/IconButton';
import { LoadError } from '@/components/LoadError';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { errorMessage } from '@/lib/api';
import { pickImage } from '@/lib/pick-image';
import { useCategories, useItems, useMe, useRefresh, useUpdateProfile } from '@/lib/queries';
import { supabase } from '@/lib/supabase';
import { colors, fonts, radius, shadow, space } from '@/theme';

function Row({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.rowLabel, { color }]}>{label}</Text>
      {danger ? null : <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
    </Pressable>
  );
}

function Meter({ label, used, max }: { label: string; used: number; max: number }) {
  return (
    <View style={styles.meter} accessibilityLabel={`${label}: ${used} of ${max}`}>
      <View style={styles.meterTop}>
        <Text variant="label">{label}</Text>
        <Text variant="label" color={colors.text}>
          {used} / {max}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fillBar, { width: `${Math.min(100, (used / max) * 100)}%` }]} />
      </View>
    </View>
  );
}

export default function Profile() {
  const me = useMe();
  const categories = useCategories();
  const items = useItems();
  const update = useUpdateProfile();
  const refresh = useRefresh(me);

  if (me.isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (me.isError) {
    return (
      <Screen>
        <LoadError error={me.error} onRetry={refresh.onRefresh} />
      </Screen>
    );
  }

  const business = me.data;
  const counts = new Map<string, number>();
  for (const i of items.data ?? []) counts.set(i.categoryId, (counts.get(i.categoryId) ?? 0) + 1);
  const fullest = Math.max(0, ...counts.values());

  const changeLogo = async () => {
    const uri = await pickImage([1, 1]);
    if (!uri) return;
    try {
      const { photoError } = await update.mutateAsync({ logoUri: uri });
      if (photoError) Alert.alert("Logo didn't upload", photoError);
    } catch (error) {
      Alert.alert("Logo didn't upload", errorMessage(error));
    }
  };

  const signOut = () =>
    Alert.alert('Sign out?', 'You can sign back in at any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void supabase.auth.signOut() },
    ]);

  return (
    <Screen scroll edges={['top']}>
      <View style={styles.hero}>
        <Pressable onPress={changeLogo} accessibilityRole="button" accessibilityLabel="Change logo">
          <Avatar name={business.name} uri={business.logoUrl} size={104} />
          <View style={styles.editBadge}>
            {update.isPending ? <ActivityIndicator size="small" color={colors.white} /> : <Ionicons name="camera" size={16} color={colors.white} />}
          </View>
        </Pressable>
        <Text variant="title" style={styles.centerText}>
          {business.name}
        </Text>
        <Text variant="label">{business.email}</Text>
        <Text variant="label">{business.phone}</Text>
      </View>

      <View style={styles.card}>
        <Text variant="heading">Your limits</Text>
        <Meter label="Categories" used={categories.data?.length ?? 0} max={business.limits.maxCategories} />
        <Meter label="Items in your fullest category" used={fullest} max={business.limits.maxItemsPerCategory} />
        <Text variant="caption">Limits keep your menu tidy and your sales reports easy to read.</Text>
      </View>

      <View style={styles.card}>
        <Row icon="create-outline" label="Edit business details" onPress={() => router.push('/profile-edit')} />
        <View style={styles.divider} />
        <Row icon="log-out-outline" label="Sign out" onPress={signOut} danger />
      </View>

      <Text variant="caption" style={styles.centerText}>
        Business Tracker v{Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  hero: { alignItems: 'center', gap: space(1), paddingTop: space(4) },
  editBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.bg,
  },
  centerText: { textAlign: 'center', marginTop: space(2) },
  card: { padding: space(5), gap: space(4), borderRadius: radius.xl, backgroundColor: colors.card, ...shadow },
  meter: { gap: space(2) },
  meterTop: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.muted, overflow: 'hidden' },
  fillBar: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3), minHeight: 44 },
  rowLabel: { flex: 1, fontFamily: fonts.medium, fontSize: 16 },
  divider: { height: 1, backgroundColor: colors.border },
});
