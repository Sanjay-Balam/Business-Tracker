import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { space } from '@/theme';
import { Button } from './Button';
import type { IconName } from './IconButton';
import { Text } from './Text';
import { makeStyles, useColors } from '@/lib/theme';

type Props = {
  icon: IconName;
  title: string;
  message: string;
  actionLabel?: string;
  actionIcon?: IconName;
  onAction?: () => void;
};

export function EmptyState({ icon, title, message, actionLabel, actionIcon = 'add', onAction }: Props) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.wrap}>
      <View style={styles.circle}>
        <Ionicons name={icon} size={30} color={colors.primary} />
      </View>
      <Text variant="title" style={styles.center}>
        {title}
      </Text>
      <Text variant="body" color={colors.textMuted} style={styles.center}>
        {message}
      </Text>
      {actionLabel && onAction ? <Button title={actionLabel} icon={actionIcon} onPress={onAction} style={styles.button} /> : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { alignItems: 'center', gap: space(3), paddingVertical: space(10), paddingHorizontal: space(4) },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  button: { marginTop: space(2), alignSelf: 'stretch' },
}));
