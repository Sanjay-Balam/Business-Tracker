import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { colors, fonts, radius, shadow, space } from '@/theme';

/** Two small preview cards floating over the hero, hinting at what the app does. */
function PreviewCard({ icon, title, detail, style }: { icon: 'cube-outline' | 'trending-up'; title: string; detail: string; style: object }) {
  return (
    <View style={[styles.preview, style]}>
      <View style={styles.previewIcon}>
        <Ionicons name={icon} size={16} color={colors.primary} />
      </View>
      <View>
        <Text style={styles.previewTitle}>{title}</Text>
        <Text variant="caption">{detail}</Text>
      </View>
    </View>
  );
}

export default function Welcome() {
  return (
    <View style={styles.fill}>
      <View style={styles.hero}>
        <SafeAreaView edges={['top']} style={styles.heroInner}>
          <View style={styles.ringOuter}>
            <View style={styles.ringInner}>
              <MaterialCommunityIcons name="cupcake" size={84} color={colors.caramel} />
            </View>
          </View>
          <PreviewCard icon="cube-outline" title="Biscoff Cheesecake" detail="12 in stock" style={styles.previewLeft} />
          <PreviewCard icon="trending-up" title="Sold today" detail="₹4,250 · 17 items" style={styles.previewRight} />
        </SafeAreaView>
      </View>

      <SafeAreaView edges={['bottom']} style={styles.body}>
        <View style={styles.copy}>
          <Text variant="label" color={colors.caramel} style={styles.kicker}>
            WELCOME TO
          </Text>
          <Text variant="display" style={styles.title}>
            Business Tracker
          </Text>
          <Text color={colors.textMuted}>
            Your menu, stock and sales in one place. Made for cake and dessert businesses.
          </Text>
        </View>
        <View style={styles.actions}>
          <Button title="Get started" onPress={() => router.push('/sign-up')} />
          <Button title="I already have an account" variant="ghost" onPress={() => router.push('/sign-in')} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  hero: {
    flex: 1.1,
    backgroundColor: colors.espresso,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  heroInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ringOuter: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(200,149,95,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(200,149,95,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    ...shadow,
  },
  previewLeft: { left: space(5), bottom: '22%' },
  previewRight: { right: space(5), top: '24%' },
  previewIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  body: { padding: space(6), gap: space(6) },
  copy: { gap: space(2) },
  kicker: { letterSpacing: 2 },
  title: { fontSize: 38, lineHeight: 46 },
  actions: { gap: space(1) },
});
