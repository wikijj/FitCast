import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { S } from '../../strings';
import { C } from '../../ui/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.muted,
        headerStyle: { backgroundColor: C.bg },
        headerShadowVisible: false,
        headerTintColor: C.text,
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: S.tabHome,
          headerTitle: S.appName,
          tabBarIcon: ({ color, size }) => <Ionicons name="partly-sunny-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{
          title: S.tabWardrobe,
          tabBarIcon: ({ color, size }) => <Ionicons name="shirt-outline" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
