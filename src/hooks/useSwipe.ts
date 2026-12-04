"use client";

import { useRef } from "react";

export interface SwipeHandlers {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchEnd: (e: React.TouchEvent) => void;
  onMouseDown: (e: React.MouseEvent) => void;
  onMouseUp: (e: React.MouseEvent) => void;
  onMouseLeave: (e: React.MouseEvent) => void;
}

/**
 * Detects a LEFT swipe / leftward drag on the bound element.
 *  - Mobile: touchstart -> touchend, horizontal displacement > threshold.
 *  - Desktop: mousedown -> mouseup drag, horizontal displacement > threshold.
 * Vertical movement beyond `maxVertical` is ignored so scroll still works.
 */
export function useSwipeLeft(
  onSwipeLeft: () => void,
  threshold = 100,
  maxVertical = 80,
): SwipeHandlers {
  const startX = useRef(0);
  const startY = useRef(0);
  const dragging = useRef(false);

  const begin = (x: number, y: number) => {
    startX.current = x;
    startY.current = y;
    dragging.current = true;
  };

  const end = (x: number, y: number) => {
    if (!dragging.current) return;
    dragging.current = false;
    const dx = x - startX.current;
    const dy = y - startY.current;
    if (dx < -threshold && Math.abs(dy) < maxVertical) {
      onSwipeLeft();
    }
  };

  return {
    onTouchStart: (e) => begin(e.touches[0].clientX, e.touches[0].clientY),
    onTouchEnd: (e) => end(e.changedTouches[0].clientX, e.changedTouches[0].clientY),
    onMouseDown: (e) => begin(e.clientX, e.clientY),
    onMouseUp: (e) => end(e.clientX, e.clientY),
    onMouseLeave: () => {
      dragging.current = false;
    },
  };
                          }
