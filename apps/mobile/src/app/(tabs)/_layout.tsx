import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

const icon = (glyph: string) => ({ color }: { color: string }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function TabsLayout() {
  const { m } = useI18n();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.sea,
        headerStyle: { backgroundColor: colors.sand },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.sand },
      }}
    >
      <Tabs.Screen name="index" options={{ title: m.tabs.explore, headerShown: false, tabBarIcon: icon('〰') }} />
      <Tabs.Screen name="bookings" options={{ title: m.tabs.bookings, tabBarIcon: icon('▤') }} />
      <Tabs.Screen name="account" options={{ title: m.tabs.account, tabBarIcon: icon('◉') }} />
    </Tabs>
  );
}
