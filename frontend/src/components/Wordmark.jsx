import { useEffect, useId, useState } from 'react'

// One long wave, repeated so it can slide sideways without a gap
const WAVE = (() => {
  let d = 'M0 0 q30 -9 60 0'
  for (let i = 0; i < 15; i++) d += ' t60 0'
  return `${d} L960 170 L0 170Z`
})()

const WATER = '#4fb58b'
const OUTLINE = '#eef4f0'

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduce(mq.matches)
    const onChange = (e) => setReduce(e.matches)
    if (mq.addEventListener) mq.addEventListener('change', onChange)
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange)
    }
  }, [])
  return reduce
}

/**
 * WatershedOS logotype: glass-outline letters filled with moving water.
 * level: 0 (empty) to 1 (full). Made for dark backgrounds.
 */
export default function Wordmark({ level = 0.6, className = '', title = 'WatershedOS' }) {
  const id = `wm${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const reduce = usePrefersReducedMotion()
  const clamped = Math.min(1, Math.max(0, level))
  const y = 112 - 98 * clamped

  const type = {
    x: 4,
    y: 112,
    fontFamily: 'Fraunces, Georgia, serif',
    fontSize: 118,
    fontWeight: 500,
    letterSpacing: -2,
  }

  return (
    <svg viewBox="0 0 760 140" role="img" aria-label={title} className={className}>
      <defs>
        <clipPath id={id}>
          <text {...type}>WatershedOS</text>
        </clipPath>
      </defs>

      <g clipPath={`url(#${id})`}>
        <g
          style={{
            transform: `translateY(${y}px)`,
            transition: reduce ? 'none' : 'transform 0.9s cubic-bezier(0.3, 0.7, 0.2, 1)',
          }}
        >
          <path d={WAVE} fill={WATER} fillOpacity="0.45">
            {!reduce && (
              <animateTransform
                attributeName="transform"
                type="translate"
                from="-120 0"
                to="0 0"
                dur="5.4s"
                repeatCount="indefinite"
              />
            )}
          </path>
          <path d={WAVE} fill={WATER}>
            {!reduce && (
              <animateTransform
                attributeName="transform"
                type="translate"
                from="0 0"
                to="-120 0"
                dur="3.2s"
                repeatCount="indefinite"
              />
            )}
          </path>
        </g>
      </g>

      <text {...type} fill="none" stroke={OUTLINE} strokeOpacity="0.75" strokeWidth="1.2">
        WatershedOS
      </text>
    </svg>
  )
}
