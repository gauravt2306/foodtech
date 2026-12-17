import { Tabs } from 'expo-router';
import { VendorBottomNavigation } from '@/components/vendor/VendorBottomNavigation';

export default function VendorLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
      tabBar={() => <VendorBottomNavigation />}
    >
      <Tabs.Screen name="dashboard" options={{ title: 'Orders' }} />
      <Tabs.Screen name="menu" options={{ title: 'Menu' }} />
      <Tabs.Screen name="profile" options={{ title: 'Store' }} />
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="menu-form" options={{ title: 'Menu Item' }} />
      <Tabs.Screen name="order-detail" options={{ title: 'Order Details' }} />
      <Tabs.Screen name="qr-scanner" options={{ title: 'QR Scanner' }} />
    </Tabs>
  );
}
