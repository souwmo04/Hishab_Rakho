import { create } from 'zustand';

/**
 * Counts how often the user has come to see the app: after the opening scene, after unlocking and on
 * coming back to it. Zero means nothing is visible yet.
 */
export const useOpens = create<{ count: number }>(() => ({ count: 0 }));
export const countOpen = () => useOpens.setState((s) => ({ count: s.count + 1 }));
