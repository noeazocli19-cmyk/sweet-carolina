import { motion, useReducedMotion, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

const ease = [0.22, 1, 0.36, 1] as const;

export function Reveal({ children, delay = 0, y = 28, className, once = true, amount = 0.25 }: { children: ReactNode; delay?: number; y?: number; className?: string; once?: boolean; amount?: number }) {
  const reduce = useReducedMotion();
  const variants: Variants = {
    hidden: { opacity: 0, y: reduce ? 0 : y },
    show: { opacity: 1, y: 0, transition: { duration: 0.9, delay, ease } },
  };
  return (
    <motion.div className={className} initial="hidden" whileInView="show" viewport={{ once, amount }} variants={variants}>
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className, delay = 0, gap = 0.08 }: { children: ReactNode; className?: string; delay?: number; gap?: number }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.15 }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function Item({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} variants={{ hidden: { opacity: 0, y: reduce ? 0 : 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease } } }}>
      {children}
    </motion.div>
  );
}
