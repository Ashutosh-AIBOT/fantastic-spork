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

export const DashboardIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /></Svg>
)

export const UserIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></Svg>
)

export const KeyIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M14 10a4 4 0 1 0-3.5 4L21 14v3h-3v3h-3" /></Svg>
)

export const LockIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3" /></Svg>
)

export const ClockIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2" /></Svg>
)

export const PlugIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3" /></Svg>
)

export const LayersIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" /></Svg>
)

export const BroomIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M4 20l4-1 11-11-3-3L5 16z" /></Svg>
)

export const ChartIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M5 20V10M12 20V4M19 20v-7" /></Svg>
)

export const BriefcaseIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M4 8h16v11H4zM9 8V5h6v3" /></Svg>
)

export const RefreshIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></Svg>
)

export const LinkIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></Svg>
)

export const PlanetIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 15c3 1 15-4 18-6" /></Svg>
)

export const CompassIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z" /></Svg>
)

export const PlusIcon = (p: IconProps): React.JSX.Element => (
  <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
)


