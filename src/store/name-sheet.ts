import { create } from 'zustand';

/** The name can be asked for from several places, so its sheet lives above all screens. */
export const useNameSheet = create<{ open: boolean }>(() => ({ open: false }));
export const openNameSheet = () => useNameSheet.setState({ open: true });
export const closeNameSheet = () => useNameSheet.setState({ open: false });
