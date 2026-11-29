import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Potted-plant SVG with terracotta pot (#D9784A) and 4 growth stages:
 * 1: Wilted and drooping (danger)
 * 2: Small upright sprout (borderline / no data)
 * 3: Leafy (safe < 90%)
 * 4: Leafy with a flower (safe >= 90%)
 */
export default function Plant({ stage = 3, size = 96, className = '' }) {
  const shouldReduceMotion = useReducedMotion();
  const safeStage = Math.min(4, Math.max(1, Number(stage) || 2));
  const prevStageRef = useRef(safeStage);
  const prevStage = prevStageRef.current;

  useEffect(() => {
    prevStageRef.current = safeStage;
  }, [safeStage]);

  const improved = safeStage > prevStage;
  const worsened = safeStage < prevStage;

  const initialAnim = shouldReduceMotion
    ? false
    : improved
      ? { scale: 0.84, y: 6, opacity: 0.7 }
      : worsened
        ? { y: -3, rotate: -4, opacity: 0.8 }
        : { scale: 0.94, opacity: 0.85 };

  const targetTransition = improved
    ? { type: 'spring', stiffness: 280, damping: 16 }
    : worsened
      ? { duration: 0.38, ease: 'easeOut' }
      : { duration: 0.25, ease: 'easeOut' };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <motion.g
        key={safeStage}
        initial={initialAnim}
        animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }}
        transition={targetTransition}
        style={{ transformOrigin: '60px 76px' }}
      >
        <g className="plant-sway">
          {safeStage === 1 && (
            <g>
              {/* Drooping stem */}
              <path
                d="M60 76 C60 58, 72 48, 86 60"
                stroke="#14532D"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Wilted leaves */}
              <ellipse
                cx="86"
                cy="66"
                rx="11"
                ry="5.5"
                transform="rotate(40 86 66)"
                fill="#E0533B"
              />
              <ellipse
                cx="49"
                cy="65"
                rx="10"
                ry="5"
                transform="rotate(-32 49 65)"
                fill="#E0533B"
              />
            </g>
          )}

          {safeStage === 2 && (
            <g>
              {/* Small upright sprout */}
              <path
                d="M60 76 L60 54"
                stroke="#14532D"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <ellipse
                cx="49"
                cy="54"
                rx="10"
                ry="5.5"
                transform="rotate(-24 49 54)"
                fill="#E8A100"
              />
              <ellipse
                cx="71"
                cy="54"
                rx="10"
                ry="5.5"
                transform="rotate(24 71 54)"
                fill="#E8A100"
              />
            </g>
          )}

          {(safeStage === 3 || safeStage === 4) && (
            <g>
              {/* Lush upright stem */}
              <path
                d="M60 76 L60 36"
                stroke="#14532D"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <ellipse
                cx="44"
                cy="62"
                rx="13"
                ry="6.5"
                transform="rotate(-28 44 62)"
                fill="#2E9E4F"
              />
              <ellipse
                cx="76"
                cy="60"
                rx="13"
                ry="6.5"
                transform="rotate(28 76 60)"
                fill="#2E9E4F"
              />
              <ellipse
                cx="46"
                cy="46"
                rx="11.5"
                ry="6"
                transform="rotate(-34 46 46)"
                fill="#2E9E4F"
              />
              <ellipse
                cx="74"
                cy="45"
                rx="11.5"
                ry="6"
                transform="rotate(34 74 45)"
                fill="#2E9E4F"
              />

              {safeStage === 3 ? (
                <ellipse cx="60" cy="30" rx="6" ry="10" fill="#2E9E4F" />
              ) : (
                <g>
                  <circle cx="60" cy="21" r="6" fill="#FFFFFF" />
                  <circle cx="51" cy="27" r="6" fill="#FFFFFF" />
                  <circle cx="69" cy="27" r="6" fill="#FFFFFF" />
                  <circle cx="54" cy="36" r="6" fill="#FFFFFF" />
                  <circle cx="66" cy="36" r="6" fill="#FFFFFF" />
                  <circle cx="60" cy="29" r="5" fill="#E8A100" />
                </g>
              )}
            </g>
          )}
        </g>
      </motion.g>

      {/* Terracotta pot (#D9784A) — same at every stage */}
      <rect x="35" y="74" width="50" height="9" rx="4" fill="#D9784A" />
      <path
        d="M40 83 L80 83 L74 107 C73 110 70 112 67 112 L53 112 C50 112 47 110 46 107 Z"
        fill="#D9784A"
      />
      <rect x="39" y="83" width="42" height="3" fill="#12261B" fillOpacity="0.12" />
    </svg>
  );
}
