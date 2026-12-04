import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { colors } from '@/theme';
import { useI18n } from '@/lib/i18n';

type IconName = ComponentProps<typeof Ionicons>['name'];
const icon = (active: IconName, idle: IconName) =>
  ({ color, focused }: { color: string; focused: boolean }) => <Ionicons name={focused ? active : idle} size={24} color={color} />;

export default function TabsLayout() {
  const { m } = useI18n();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.sea,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: colors.sand },
        headerTitleStyle: { fontWeight: '700', color: colors.ink },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.sand },
      }}
    >
      <Tabs.Screen name="index" options={{ title: m.tabs.explore, headerShown: false, tabBarIcon: icon('compass', 'compass-outline') }} />
      <Tabs.Screen name="bookings" options={{ title: m.tabs.bookings, tabBarIcon: icon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="account" options={{ title: m.tabs.account, tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
