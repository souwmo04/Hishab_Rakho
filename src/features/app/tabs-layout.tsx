import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';

import { TabBar } from './tab-bar';

function renderTabBar({ state, navigateToTab }: BottomTabBarProps) {
  return (
    <TabBar
      active={state.routes[state.index].name}
      onSelect={(name) => {
        const route = state.routes.find((r) => r.name === name);
        if (route) navigateToTab(route.key);
      }}
    />
  );
}

export function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, animation: 'fade' }} tabBar={renderTabBar}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="money" />
      <Tabs.Screen name="insights" />
    </Tabs>
  );
}
