import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, Switch, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import type { IconName } from '@/components/IconButton';
import { LoadError } from '@/components/LoadError';
import { Screen } from '@/components/Screen';
import { Bone, Busy } from '@/components/Skeleton';
import { Text } from '@/components/Text';
import { errorMessage } from '@/lib/api';
import { pickImage } from '@/lib/pick-image';
import { usePrinterSettings } from '@/lib/printer';
import { type Settings, useCategories, useItems, useMe, useRefresh, useSaveSettings, useUpdateProfile } from '@/lib/queries';
import { supabase } from '@/lib/supabase';
import { fonts, radius, shadow, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

function Row({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.rowLabel, { color }]}>{label}</Text>
      {danger ? null : <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
    </Pressable>
  );
}

type SettingProps = { icon: IconName; label: string; caption: string; value: boolean; onChange: (on: boolean) => void };

/** One on/off business setting: icon, label, explanation and a switch. */
function SettingSwitch({ icon, label, caption, value, onChange }: SettingProps) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={20} color={colors.text} />
      <View style={styles.switchText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text variant="caption">{caption}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.caramel }}
        thumbColor={value ? colors.primary : colors.white}
        accessibilityLabel={label}
      />
    </View>
  );
}

function Meter({ label, used, max }: { label: string; used: number; max: number }) {
  const styles = useStyles();
  const colors = useColors();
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
  const styles = useStyles();
  const colors = useColors();
  const me = useMe();
  const categories = useCategories();
  const items = useItems();
  const update = useUpdateProfile();
  const saveSettings = useSaveSettings();
  const printer = usePrinterSettings();
  const refresh = useRefresh(me);

  if (me.isPending) {
    return (
      <Screen scroll edges={['top']}>
        <Busy style={styles.skeleton}>
          <View style={styles.hero}>
            <Bone width={104} height={104} radius={52} />
            <Bone width={180} height={24} style={styles.centerText} />
            <Bone width={150} height={12} />
            <Bone width={110} height={12} />
          </View>
          <View style={styles.card}>
            <Bone width={110} height={18} />
            {[0, 1].map((i) => (
              <View key={i} style={styles.meter}>
                <Bone width="60%" height={12} />
                <Bone height={8} radius={radius.pill} />
              </View>
            ))}
          </View>
          <View style={styles.card}>
            <Bone width="70%" height={18} />
            <Bone width="40%" height={18} />
          </View>
        </Busy>
      </Screen>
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

  const save = (settings: Settings) =>
    saveSettings.mutate(settings, { onError: (error) => Alert.alert("Couldn't save the setting", errorMessage(error)) });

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
            {update.isPending ? <ActivityIndicator size="small" color={colors.onPrimary} /> : <Ionicons name="camera" size={16} color={colors.onPrimary} />}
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
        <SettingSwitch
          icon="print-outline"
          label="Print receipts"
          caption="After every bill, on a Bluetooth receipt printer."
          value={business.printReceipts}
          onChange={(printReceipts) => save({ printReceipts })}
        />
        {business.printReceipts ? (
          <>
            <View style={styles.divider} />
            <Row
              icon="bluetooth-outline"
              label={printer.data?.address ? `Printer: ${printer.data.name ?? printer.data.address}` : 'Choose your printer'}
              onPress={() => router.push('/printer')}
            />
          </>
        ) : null}
      </View>

      <View style={styles.card}>
        <SettingSwitch
          icon="time-outline"
          label="Daily sessions"
          caption="Start and end each day from Home. Selling and stock changes work only while a session is open."
          value={business.sessionsEnabled}
          onChange={(sessionsEnabled) => save({ sessionsEnabled })}
        />
        {business.sessionsEnabled ? (
          <>
            <View style={styles.divider} />
            <SettingSwitch
              icon="trash-bin-outline"
              label="Clear leftovers when the session ends"
              caption={
                business.clearLeftovers
                  ? 'Unsold stock is recorded, then set to 0. The next session starts from 0.'
                  : 'Unsold stock is recorded and carries over to the next session.'
              }
              value={business.clearLeftovers}
              onChange={(clearLeftovers) => save({ clearLeftovers })}
            />
          </>
        ) : null}
      </View>

      <View style={styles.card}>
        <Row icon="create-outline" label="Edit business details" onPress={() => router.push('/profile-edit')} />
        <View style={styles.divider} />
        <Row icon="color-palette-outline" label="App colors" onPress={() => router.push('/theme')} />
        <View style={styles.divider} />
        <Row icon="log-out-outline" label="Sign out" onPress={signOut} danger />
      </View>

      <Text variant="caption" style={styles.centerText}>
        Salesbook v{Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  skeleton: { gap: space(5) },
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
  switchText: { flex: 1, gap: 2 },
  divider: { height: 1, backgroundColor: colors.border },
}));
