import { HEX_COLOR, THEME_PRESETS, THEME_ROLES, type Theme, type ThemeRole, paletteFrom, themeIssues } from '@bt/shared';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { CategoryChip } from '@/components/CategoryChip';
import { Header } from '@/components/Header';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { StockBadge } from '@/components/StockBadge';
import { Text } from '@/components/Text';
import { TodayCard } from '@/components/TodayCard';
import { errorMessage } from '@/lib/api';
import { useMe, useSaveSettings } from '@/lib/queries';
import { ThemeProvider, makeStyles, useColors } from '@/lib/theme';
import { fonts, radius, space } from '@/theme';

const CAFE = THEME_PRESETS[0]!.theme;

const ROLES: Record<ThemeRole, { label: string; hint: string; swatches: string[] }> = {
  primary: {
    label: 'Primary',
    hint: 'Buttons, links and selected chips',
    swatches: ['#8B5E3C', '#734C30', '#A0522D', '#B4505F', '#9C2F5A', '#7B2D8E', '#5B3FA0', '#3949AB', '#1F5F8B', '#00796B',
      '#2E7D32', '#3F6B3A', '#556B2F', '#8D6E00', '#B8731F', '#C0392B', '#455A64', '#3A3A3A', '#5D4037', '#6D4C41'],
  },
  secondary: {
    label: 'Secondary',
    hint: 'Highlights and the selected tab',
    swatches: ['#C8955F', '#D4A73C', '#E0B872', '#F2B8A8', '#E7A3BC', '#F48FB1', '#CE93D8', '#B39DDB', '#9FA8DA', '#90CAF9',
      '#7FC1DE', '#80CBC4', '#A5D6A7', '#A8C686', '#C5E1A5', '#FFE082', '#FFCC80', '#FFAB91', '#BCAAA4', '#B0BEC5'],
  },
  dark: {
    label: 'Dark',
    hint: "Today's sales card and the tab bar",
    swatches: ['#2B1D14', '#3B1F22', '#2E1320', '#370617', '#4A2C2A', '#3E2723', '#2A1B3D', '#22223B', '#1A1F3C', '#0B132B',
      '#0F2433', '#1B2631', '#2C3E50', '#0D2B2B', '#1F2D1C', '#283618', '#263238', '#1C1C1C', '#212121', '#000000'],
  },
  background: {
    label: 'Background',
    hint: 'Behind every screen',
    swatches: ['#F7F0E6', '#FFFBF5', '#FFFFFF', '#FAFAFA', '#F5F3EE', '#EFEBE9', '#FFF8E1', '#FFF3E0', '#FDF4F2', '#FBF2F5',
      '#FCE4EC', '#F4F0FA', '#EEF2FB', '#E3F2FD', '#EEF4F8', '#ECF7F4', '#F3F5EC', '#F1F8E9', '#E8F5E9', '#ECEFF1'],
  },
  text: {
    label: 'Text',
    hint: 'Headings and body text',
    swatches: ['#2B1D14', '#3E2723', '#4E342E', '#3B1F22', '#2E1320', '#4A148C', '#2A1B3D', '#1A237E', '#1A1F3C', '#0F2433',
      '#1B2631', '#2C3E50', '#004D40', '#1F2D1C', '#33691E', '#37474F', '#263238', '#212121', '#1C1C1C', '#000000'],
  },
};

const same = (a: Theme, b: Theme) => THEME_ROLES.every((r) => a[r].toUpperCase() === b[r].toUpperCase());

/** The draft colors on a small copy of Home, so the owner sees them before applying. */
function Preview({ name, currency }: { name: string; currency?: string }) {
  const styles = usePreviewStyles();
  const colors = useColors();
  return (
    <View style={styles.frame} pointerEvents="none" accessibilityLabel="Preview of the app with these colors">
      <View style={styles.titleRow}>
        <Text variant="heading" numberOfLines={1} style={styles.name}>
          {name}
        </Text>
        <IconButton icon="add" label="Add item" variant="primary" size={36} onPress={() => {}} />
      </View>
      <TodayCard revenue={1940} units={14} currency={currency} />
      <View style={styles.row}>
        <CategoryChip label="All" selected onPress={() => {}} />
        <CategoryChip label="Cakes" selected={false} onPress={() => {}} />
        <StockBadge stock={12} lowStockThreshold={3} />
      </View>
      <View style={styles.tabBar}>
        <View style={styles.tabActive}>
          <Ionicons name="home" size={16} color={colors.onSecondary} />
          <Text style={styles.tabLabel}>Home</Text>
        </View>
        {(['grid-outline', 'bar-chart-outline', 'person-circle-outline'] as const).map((icon) => (
          <Ionicons key={icon} name={icon} size={18} color={`${colors.textOnDark}9E`} />
        ))}
      </View>
    </View>
  );
}

function ColorRow({ role, value, open, onToggle, onPick }: {
  role: ThemeRole;
  value: string;
  open: boolean;
  onToggle: () => void;
  onPick: (hex: string) => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  const { label, hint, swatches } = ROLES[role];
  const [typed, setTyped] = useState(value);
  const typedValid = HEX_COLOR.test(typed);

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${label}, ${value}. ${hint}`}
        style={({ pressed }) => [styles.roleRow, pressed && { opacity: 0.7 }]}
      >
        <View style={[styles.swatch, { backgroundColor: value }]} />
        <View style={styles.roleText}>
          <Text style={styles.roleLabel}>{label}</Text>
          <Text variant="caption">{hint}</Text>
        </View>
        <Text variant="label">{value.toUpperCase()}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <View style={styles.picker}>
          <View style={styles.grid}>
            {swatches.map((hex) => {
              const on = hex.toUpperCase() === value.toUpperCase();
              return (
                <Pressable
                  key={hex}
                  onPress={() => {
                    setTyped(hex);
                    onPick(hex);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={hex}
                  style={[styles.dot, { backgroundColor: hex }, on && { borderColor: colors.text, borderWidth: 3 }]}
                />
              );
            })}
          </View>
          <View style={styles.hexRow}>
            <TextInput
              value={typed}
              onChangeText={(text) => {
                const hex = text.startsWith('#') ? text : `#${text}`;
                setTyped(hex);
                if (HEX_COLOR.test(hex)) onPick(hex.toUpperCase());
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
              accessibilityLabel={`${label} color code`}
              placeholder="#8B5E3C"
              placeholderTextColor={colors.textMuted}
              style={[styles.hexInput, !typedValid && { borderColor: colors.danger }]}
            />
            <Text variant="caption" color={typedValid ? colors.textMuted : colors.danger} style={styles.hexHint}>
              {typedValid ? 'Or type a color code' : 'Use 6 digits, like #8B5E3C'}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Profile → App colors: pick the business's five colors, preview them, apply or reset. */
export default function ThemeScreen() {
  const styles = useStyles();
  const colors = useColors();
  const me = useMe();
  const save = useSaveSettings();
  const saved = me.data?.theme ?? null;
  const [draft, setDraft] = useState<Theme>(() => saved ?? CAFE);
  const [open, setOpen] = useState<ThemeRole | null>(null);
  const palette = useMemo(() => paletteFrom(draft), [draft]);
  const issues = themeIssues(draft);
  const changed = !same(draft, saved ?? CAFE);

  const apply = () =>
    save.mutate(
      // The Café preset is the default look: store "no theme" so it stays exactly the built-in palette.
      { theme: same(draft, CAFE) ? null : draft },
      { onSuccess: () => router.back(), onError: (error) => Alert.alert("Couldn't save the colors", errorMessage(error)) },
    );

  const reset = () =>
    Alert.alert('Reset to the default colors?', 'The app goes back to the original Café look on every phone of this business.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          setDraft(CAFE);
          save.mutate({ theme: null }, { onError: (error) => Alert.alert("Couldn't reset the colors", errorMessage(error)) });
        },
      },
    ]);

  return (
    <Screen
      contentStyle={styles.content}
      footer={
        <View style={styles.footer}>
          <Button
            title={changed ? 'Apply to app' : 'These colors are in use'}
            icon="checkmark"
            onPress={apply}
            disabled={!changed || issues.length > 0}
            loading={save.isPending}
          />
          {saved ? <Button title="Reset to default" variant="ghost" icon="refresh" onPress={reset} /> : null}
        </View>
      }
    >
      <View style={styles.pad}>
        <Header title="App colors" leading="close" />
      </View>

      <View style={styles.pad}>
        <ThemeProvider palette={palette}>
          <Preview name={me.data?.name ?? 'Your business'} currency={me.data?.currency} />
        </ThemeProvider>
      </View>

      <ScrollView contentContainerStyle={styles.controls} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {issues.length ? (
          <View style={styles.issues} accessibilityLiveRegion="polite">
            {issues.map((issue) => (
              <View key={issue} style={styles.issue}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={styles.issueText}>{issue}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text variant="heading">Start from a theme</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presets}>
          {THEME_PRESETS.map((preset) => {
            const on = same(draft, preset.theme);
            return (
              <Pressable
                key={preset.name}
                onPress={() => {
                  setDraft(preset.theme);
                  setOpen(null);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${preset.name} theme`}
                style={[styles.preset, on && { borderColor: colors.primary }]}
              >
                <View style={styles.presetDots}>
                  {THEME_ROLES.map((r) => (
                    <View key={r} style={[styles.presetDot, { backgroundColor: preset.theme[r] }]} />
                  ))}
                </View>
                <Text variant="label" color={colors.text}>
                  {preset.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text variant="heading">Your colors</Text>
        {THEME_ROLES.map((role) => (
          <ColorRow
            // Remount on preset change so the typed code follows the new color.
            key={`${role}-${draft[role]}`}
            role={role}
            value={draft[role]}
            open={open === role}
            onToggle={() => setOpen(open === role ? null : role)}
            onPick={(hex) => setDraft((d) => ({ ...d, [role]: hex }))}
          />
        ))}
        <Text variant="caption">Green, orange and red stay the same in every theme, so stock warnings always stand out.</Text>
      </ScrollView>
    </Screen>
  );
}

const usePreviewStyles = makeStyles((colors) => ({
  frame: { gap: space(3), padding: space(4), borderRadius: radius.xl, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  name: { flex: 1, fontFamily: fonts.display, fontSize: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(2), flexWrap: 'wrap' },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 6,
    paddingRight: space(5),
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.espresso,
  },
  tabActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: space(4),
    borderRadius: radius.pill,
    backgroundColor: colors.caramel,
  },
  tabLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.onSecondary },
}));

const useStyles = makeStyles((colors) => ({
  content: { gap: space(3) },
  pad: { paddingHorizontal: space(5) },
  controls: { padding: space(5), paddingTop: space(2), gap: space(3) },
  footer: { gap: space(1) },
  issues: { gap: space(2), padding: space(4), borderRadius: radius.lg, backgroundColor: colors.dangerBg },
  issue: { flexDirection: 'row', gap: space(2) },
  issueText: { flex: 1, color: colors.danger },
  presets: { gap: space(3) },
  preset: {
    gap: space(2),
    padding: space(3),
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
  },
  presetDots: { flexDirection: 'row' },
  presetDot: { width: 20, height: 20, borderRadius: 10, marginHorizontal: -2, borderWidth: 2, borderColor: colors.card },
  card: { borderRadius: radius.lg, backgroundColor: colors.card, paddingHorizontal: space(4) },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(3) },
  swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  roleText: { flex: 1, gap: 2 },
  roleLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  picker: { gap: space(3), paddingBottom: space(4) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  dot: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  hexRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  hexInput: {
    width: 120,
    height: 44,
    paddingHorizontal: space(3),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.text,
  },
  hexHint: { flex: 1 },
}));
