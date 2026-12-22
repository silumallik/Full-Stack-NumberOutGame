"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function MotionCard({ className, children }) {
  const reducedMotion = useReducedMotion();
  return <motion.div
    className={className}
    initial={reducedMotion ? false : { opacity: 0, y: 12, rotate: 2.1 }}
    animate={{ opacity: 1, y: 0, rotate: 2.1 }}
    whileHover={reducedMotion ? undefined : { y: -4, rotate: 0 }}
    transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
  >{children}</motion.div>;
}
