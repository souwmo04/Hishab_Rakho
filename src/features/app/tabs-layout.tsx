import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';

import { GuideCard } from '@/features/guide/guide-card';

import { TabBar } from './tab-bar';

function renderTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const active = state.routes[state.index].name;
  const select = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (route) navigateToTab(route.key);
  };
  return (
    <>
      <GuideCard active={active} onSelect={select} />
      <TabBar active={active} onSelect={select} />
    </>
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
