import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';
import { TabBar, TabButton } from '@/components/TabBar';

/** Custom floating tab bar (expo-router/ui headless tabs) so it looks the same on Android and iOS. */
export default function TabsLayout() {
  return (
    <Tabs style={styles.fill}>
      <TabSlot />
      <TabList asChild>
        <TabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton label="Home" icon="home-outline" iconFocused="home" />
          </TabTrigger>
          <TabTrigger name="categories" href="/categories" asChild>
            <TabButton label="Categories" icon="grid-outline" iconFocused="grid" />
          </TabTrigger>
          <TabTrigger name="activity" href="/activity" asChild>
            <TabButton label="Activity" icon="stats-chart-outline" iconFocused="stats-chart" />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton label="Profile" icon="person-circle-outline" iconFocused="person-circle" />
          </TabTrigger>
        </TabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
