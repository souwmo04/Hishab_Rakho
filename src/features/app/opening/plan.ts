/** What the opening scene shows. The hour paints the sky, the month brings rain, and every open sends another traveller. */
export type DayPart = 'dawn' | 'day' | 'dusk' | 'night';
export type Traveller = 'boat' | 'rickshaw' | 'kites';

export interface ScenePlan {
  part: DayPart;
  traveller: Traveller;
  rain: boolean;
}

const BY_DAY: Traveller[] = ['boat', 'rickshaw', 'kites'];
/** Nobody flies kites in the dark. */
const BY_NIGHT: Traveller[] = ['boat', 'rickshaw'];

export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 16) return 'day';
  if (hour >= 16 && hour < 19) return 'dusk';
  return 'night';
}

export function planScene(now: Date, opens: number): ScenePlan {
  const part = dayPart(now.getHours());
  const rain = now.getMonth() >= 5 && now.getMonth() <= 7;
  const list = part === 'night' || rain ? BY_NIGHT : BY_DAY;
  return { part, rain, traveller: list[opens % list.length] };
}

export const PALETTES = {
  dawn: { sky: ['#EE8E8A', '#F9BE8F', '#FFF0CF'], far: '#A98F8C', near: '#6F8271', river: '#F3C5A6', shine: '#FFF4DC', bank: '#35583F', bankTop: '#4B7450', ink: '#4A0E1C', coin: ['#FFE08A', '#F2A72E'], rim: '#C77A12', rays: '#FFF3C9' },
  day: { sky: ['#3E9BD3', '#8CCDEB', '#E9F7F1'], far: '#7FB3A0', near: '#4E9268', river: '#6FBAD6', shine: '#E8FBFF', bank: '#246B40', bankTop: '#35854F', ink: '#0B2E44', coin: ['#FFE27A', '#F6B02B'], rim: '#C98210', rays: '#FFFBE0' },
  dusk: { sky: ['#6E1539', '#D8452F', '#FBB24C'], far: '#7A2B3B', near: '#4A1A2E', river: '#E57B42', shine: '#FFD58A', bank: '#210E1B', bankTop: '#36162A', ink: '#FFFFFF', coin: ['#FFE08A', '#F79A2A'], rim: '#B9520F', rays: '#FFC766' },
  night: { sky: ['#080D22', '#18204B', '#3B4384'], far: '#222B5C', near: '#141B40', river: '#1E2857', shine: '#C9D4FF', bank: '#070B1C', bankTop: '#10173A', ink: '#FFFFFF', coin: ['#FFFBEA', '#D9DDEE'], rim: '#9AA3C7', rays: '#AEBBFF' },
} as const satisfies Record<DayPart, object>;

export type Palette = (typeof PALETTES)[DayPart];
