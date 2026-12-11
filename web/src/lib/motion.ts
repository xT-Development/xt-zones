// Banner enter and exit transitions: fade, or a 12px slide toward the anchor edge, collapsed under reduced motion.
import { cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';
import { anchorOf } from './settings';
import type { Animation, Position } from './types';

const SLIDE_PX = 12;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function motionMs(ms: number): number {
  return reducedMotion.matches ? 0 : ms;
}

export interface MotionParams {
  animation: Animation;
  position: Position;
}

function towardEdge(position: Position): [number, number] {
  const { vertical, horizontal } = anchorOf(position);

  if (horizontal === 'left') return [-1, 0];
  if (horizontal === 'right') return [1, 0];

  return [0, vertical === 'top' ? -1 : 1];
}

function transition(params: MotionParams, ms: number, from: number): TransitionConfig {
  const [x, y] = towardEdge(params.position);
  const duration = motionMs(params.animation === 'none' ? 0 : ms);

  if (params.animation !== 'slide') {
    return { duration, easing: cubicOut, css: (t) => `opacity: ${String(t)}` };
  }

  return {
    duration,
    easing: cubicOut,
    css: (t, u) => `opacity: ${String(t)}; transform: translate(${String(x * from * u)}px, ${String(y * from * u)}px)`,
  };
}

export function bannerIn(_node: Element, params: MotionParams): TransitionConfig {
  return transition(params, 180, -SLIDE_PX);
}

export function bannerOut(_node: Element, params: MotionParams): TransitionConfig {
  return transition(params, 150, SLIDE_PX);
}
