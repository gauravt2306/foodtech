import { useEffect } from 'react';
import { useRouter, usePathname } from 'expo-router';
import { useAuthStore } from '../store/authStore';

export const RootNavigator = () => {
  const { user, isAuthenticated, isInitialized } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isInitialized) return;

    const currentPath = pathname || '/';

    if (isAuthenticated && user) {
      const role = user.role?.toLowerCase();
      const targetGroup =
        role === 'superadmin' ? '/superadmin' : role === 'vendor' ? '/vendor' : '/employee';

      // Only redirect if user is on root, auth screens, or wrong role group
      const inCorrectGroup = currentPath.startsWith(targetGroup);
      if (!inCorrectGroup) {
        const defaultRoute =
          role === 'superadmin'
            ? '/superadmin/dashboard'
            : role === 'vendor'
            ? '/vendor/dashboard'
            : '/employee/(tabs)/home';
        router.replace(defaultRoute as any);
      }
    } else if (!isAuthenticated) {
      const inAuthGroup =
        currentPath.startsWith('/Login') ||
        currentPath.startsWith('/Register') ||
        currentPath.startsWith('/RoleSelect') ||
        currentPath.startsWith('/(auth)');
      if (!inAuthGroup) {
        router.replace('/(auth)/Login' as any);
      }
    }
  }, [isInitialized, isAuthenticated, user, pathname, router]);

  return null;
};
