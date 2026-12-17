import { Tabs } from 'expo-router';
import { BottomNavigation } from '@/components/ui/BottomNavigation';

export default function EmployeeTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
      tabBar={() => <BottomNavigation />}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="cart" options={{ title: 'Bag' }} />
      <Tabs.Screen name="profile" options={{ title: 'Account' }} />
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="concierge" options={{ href: null }} />
    </Tabs>
  );
}
