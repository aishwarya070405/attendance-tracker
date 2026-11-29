import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const LEAVES = [
  { id: 1, x: -48, y: -64, rotate: -32, scale: 0.9, delay: 0 },
  { id: 2, x: -18, y: -82, rotate: 18, scale: 1.05, delay: 0.04 },
  { id: 3, x: 12, y: -76, rotate: -14, scale: 0.95, delay: 0.02 },
  { id: 4, x: 42, y: -68, rotate: 28, scale: 1, delay: 0.06 },
  { id: 5, x: -30, y: -48, rotate: 40, scale: 0.8, delay: 0.08 },
  { id: 6, x: 28, y: -52, rotate: -42, scale: 0.85, delay: 0.05 },
];

export default function LeafBurst({ burstKey }) {
  const shouldReduceMotion = useReducedMotion();

  if (!burstKey || shouldReduceMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-12 z-30 flex justify-center"
    >
      <AnimatePresence>
        {LEAVES.map((leaf) => (
          <motion.svg
            key={`${burstKey}-${leaf.id}`}
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            initial={{ opacity: 0.95, x: 0, y: 0, rotate: 0, scale: 0.5 }}
            animate={{
              opacity: 0,
              x: leaf.x,
              y: leaf.y,
              rotate: leaf.rotate,
              scale: leaf.scale,
            }}
            transition={{
              duration: 0.62,
              delay: leaf.delay,
              ease: 'easeOut',
            }}
            className="absolute"
          >
            <path
              d="M19 5C11 5 6 10 6 18C14 18 19 13 19 5Z"
              fill="#2E9E4F"
            />
          </motion.svg>
        ))}
      </AnimatePresence>
    </div>
  );
}
