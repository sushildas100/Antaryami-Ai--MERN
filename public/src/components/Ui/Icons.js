import React from "react";

const baseProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

export const MenuIcon = ({ size = 20, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <line x1="4" y1="7" x2="20" y2="7" />
    <line x1="4" y1="12" x2="16" y2="12" />
    <line x1="4" y1="17" x2="20" y2="17" />
  </svg>
);

export const PlusIcon = ({ size = 20, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const ChevronDownIcon = ({ size = 16, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export const ChevronUpIcon = ({ size = 16, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

export const MessageIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

export const SettingsIcon = ({ size = 19, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

export const ActivityIcon = ({ size = 19, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15.5 14" />
  </svg>
);

export const AntaryamiLogo = ({ size = 20, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 3.5L4.75 19.5"
      stroke="url(#antaryami-logo-grad)"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 3.5L19.25 19.5"
      stroke="url(#antaryami-logo-grad)"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.2 15.2C9.7 13.9 14.3 13.9 15.8 15.2"
      stroke="url(#antaryami-logo-grad)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="10.8" r="2.1" fill="url(#antaryami-logo-grad)" />
    <defs>
      <linearGradient
        id="antaryami-logo-grad"
        x1="4"
        y1="3"
        x2="20"
        y2="20"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#6366f1" />
        <stop offset="0.52" stopColor="#a855f7" />
        <stop offset="1" stopColor="#38bdf8" />
      </linearGradient>
    </defs>
  </svg>
);

export const SparkleIcon = AntaryamiLogo;

export const ArrowUpIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} strokeWidth={2.2} className={className}>
    <line x1="12" y1="19" x2="12" y2="5" />
    <polyline points="5 12 12 5 19 12" />
  </svg>
);

export const CopyIcon = ({ size = 16, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <rect x="9" y="9" width="13" height="13" rx="2.5" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

export const CheckIcon = ({ size = 16, className = "" }) => (
  <svg {...baseProps} width={size} height={size} strokeWidth={2.2} className={className}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const CloseIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export const MoonIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export const LinkIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
);

export const BoltIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

export const SignOutIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

export const PinIcon = ({ size = 14, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

export const IdeaIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M9 18h6" />
    <path d="M10 22h4" />
    <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
  </svg>
);

export const CodeIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polyline points="16 18 22 12 16 6" />
    <polyline points="8 6 2 12 8 18" />
  </svg>
);

export const CompassIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </svg>
);

export const PenIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
  </svg>
);

export const UserAvatarIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

export const SearchIcon = ({ size = 15, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

export const PaletteIcon = ({ size = 18, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <circle cx="13.5" cy="6.5" r="0.8" fill="currentColor" />
    <circle cx="17.5" cy="10.5" r="0.8" fill="currentColor" />
    <circle cx="8.5" cy="7.5" r="0.8" fill="currentColor" />
    <circle cx="6.5" cy="12.5" r="0.8" fill="currentColor" />
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z" />
  </svg>
);

export const SunIcon = ({ size = 14, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <circle cx="12" cy="12" r="4" />
    <line x1="12" y1="2" x2="12" y2="4" />
    <line x1="12" y1="20" x2="12" y2="22" />
    <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
    <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
    <line x1="2" y1="12" x2="4" y2="12" />
    <line x1="20" y1="12" x2="22" y2="12" />
    <line x1="6.34" y1="17.66" x2="4.93" y2="19.07" />
    <line x1="19.07" y1="4.93" x2="17.66" y2="6.34" />
  </svg>
);

export const AutoThemeIcon = ({ size = 14, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" stroke="none" />
  </svg>
);

export const ShuffleIcon = ({ size = 15, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </svg>
);

export const ArrowUpRightIcon = ({ size = 14, className = "" }) => (
  <svg {...baseProps} width={size} height={size} strokeWidth={2.1} className={className}>
    <line x1="7" y1="17" x2="17" y2="7" />
    <polyline points="7 7 17 7 17 17" />
  </svg>
);

export const MicIcon = ({ size = 17, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <rect x="9" y="2.5" width="6" height="11" rx="3" />
    <path d="M5 10a7 7 0 0 0 14 0" />
    <line x1="12" y1="17" x2="12" y2="21" />
    <line x1="8.5" y1="21" x2="15.5" y2="21" />
  </svg>
);

export const VolumeIcon = ({ size = 15, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M18.66 5.34a9 9 0 0 1 0 12.73" />
  </svg>
);

export const StopIcon = ({ size = 14, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" stroke="none" />
  </svg>
);

export const PlugIcon = ({ size = 16, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M12 22v-5" />
    <path d="M9 8V2" />
    <path d="M15 8V2" />
    <path d="M18 8v5a6 6 0 0 1-12 0V8Z" />
  </svg>
);

export const TerminalIcon = ({ size = 15, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polyline points="4 17 10 11 4 5" />
    <line x1="12" y1="19" x2="20" y2="19" />
  </svg>
);

export const GlobeIcon = ({ size = 15, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <circle cx="12" cy="12" r="10" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </svg>
);

export const TrashIcon = ({ size = 15, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

export const RefreshIcon = ({ size = 15, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
  </svg>
);

export const StoreIcon = ({ size = 16, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M3 9l1.5-5h15L21 9" />
    <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    <path d="M5 12v8h14v-8" />
  </svg>
);

export const ChevronRightIcon = ({ size = 15, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export const BrainIcon = ({ size = 14, className = "" }) => (
  <svg {...baseProps} width={size} height={size} className={className}>
    <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z" />
    <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z" />
  </svg>
);
