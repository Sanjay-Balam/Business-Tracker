import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type RefreshControlProps, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { space } from '@/theme';
import { makeStyles } from '@/lib/theme';

type Props = {
  children: ReactNode;
  /** Wrap content in a ScrollView (forms, long pages). */
  scroll?: boolean;
  /** Pinned below the content, above the keyboard (e.g. a Save button). */
  footer?: ReactNode;
  edges?: Edge[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  contentStyle?: StyleProp<ViewStyle>;
};

export function Screen({ children, scroll, footer, edges = ['top', 'bottom'], refreshControl, contentStyle }: Props) {
  const styles = useStyles();
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.fill} edges={edges}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {content}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space(5), gap: space(5), flexGrow: 1 },
  footer: { paddingHorizontal: space(5), paddingTop: space(3), paddingBottom: space(3), backgroundColor: colors.bg },
}));
