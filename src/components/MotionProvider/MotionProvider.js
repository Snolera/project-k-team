"use client";

import { MotionConfig } from "motion/react";

// reducedMotion="user": se o sistema pedir menos movimento, o Motion desliga
// as animações de deslocamento sozinho (HANDOFF 7).
export default function MotionProvider({ children }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
