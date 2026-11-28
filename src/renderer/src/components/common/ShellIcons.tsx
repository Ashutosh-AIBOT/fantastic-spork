import React from 'react'

interface IconProps {
  size?: number
  className?: string
}

function Svg({ size = 16, className, children }: IconProps & { children: React.ReactNode }): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const PinIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 17v5M8 3h8l-1 6 3 4H6l3-4-1-6z" /></Svg>
)

export const GlobeIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></Svg>
)

export const SlidersIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /></Svg>
)

export const LogsIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" /></Svg>
)

export const ShieldIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></Svg>
)

export const BoltIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M13 3L5 14h6l-1 7 8-11h-6z" /></Svg>
)

export const GearIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3" /></Svg>
)

export const SparkIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" /></Svg>
)

export const MessageCircleIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L4 21l1.4-4.7A8.5 8.5 0 1 1 21 12z" /></Svg>
)

