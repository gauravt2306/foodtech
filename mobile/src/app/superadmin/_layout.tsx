import { Tabs } from 'expo-router';
import { SuperAdminBottomNavigation } from '@/components/superadmin/SuperAdminBottomNavigation';

export default function SuperAdminLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
      tabBar={() => <SuperAdminBottomNavigation />}
    >
      <Tabs.Screen name="dashboard" options={{ title: 'Overview' }} />
      <Tabs.Screen name="vendors" options={{ title: 'Vendors' }} />
      <Tabs.Screen name="users" options={{ title: 'Users' }} />
      <Tabs.Screen name="analytics" options={{ title: 'Analytics' }} />
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="vendor-detail" options={{ title: 'Vendor Details' }} />
    </Tabs>
  );
}
