import React from "react";

// Subtle scenic vector backgrounds for Antigem's 18 "world" themes (kept faint at edges for readability)
export const ThemeWallpaper = ({ themeId, className = "" }) => {
  switch (themeId) {
    case "starry_night":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="sn-glow" cx="78%" cy="18%" r="45%">
              <stop offset="0%" stopColor="#8EA8FF" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="600" fill="url(#sn-glow)" />
          <g fill="#DCE4FF" opacity="0.55">
            <circle cx="90" cy="70" r="1.5" /><circle cx="210" cy="48" r="1.2" /><circle cx="340" cy="110" r="1.8" />
            <circle cx="480" cy="60" r="1.2" /><circle cx="640" cy="95" r="2" /><circle cx="720" cy="170" r="1.4" />
            <circle cx="150" cy="210" r="1.1" /><circle cx="590" cy="240" r="1.6" /><circle cx="420" cy="180" r="1.3" />
          </g>
          <path d="M0 510 Q180 450 380 495 T800 470 L800 600 L0 600 Z" fill="#141B38" opacity="0.7" />
        </svg>
      );
    case "nebula":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="nb-a" cx="22%" cy="22%" r="50%">
              <stop offset="0%" stopColor="#C084FC" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#0E0A1F" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nb-b" cx="80%" cy="76%" r="48%">
              <stop offset="0%" stopColor="#F472B6" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#0E0A1F" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="600" fill="url(#nb-a)" />
          <rect width="800" height="600" fill="url(#nb-b)" />
          <g fill="#F1ECFF" opacity="0.5">
            <circle cx="130" cy="120" r="1.5" /><circle cx="520" cy="80" r="1.8" /><circle cx="690" cy="210" r="1.4" />
            <circle cx="290" cy="310" r="1.2" /><circle cx="640" cy="480" r="1.6" />
          </g>
        </svg>
      );
    case "moonlit_lake":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="660" cy="110" r="34" fill="#FDE68A" opacity="0.24" />
          <path d="M0 440 Q240 395 460 435 T800 415 L800 600 L0 600 Z" fill="#122036" opacity="0.7" />
          <rect x="0" y="485" width="800" height="115" fill="#07101D" opacity="0.55" />
          <ellipse cx="660" cy="520" rx="52" ry="6" fill="#FDE68A" opacity="0.16" />
        </svg>
      );
    case "ocean_dusk":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="od-sun" cx="72%" cy="62%" r="42%">
              <stop offset="0%" stopColor="#FF9E7A" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#0D1726" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="600" fill="url(#od-sun)" />
          <path d="M0 490 Q160 470 320 492 T640 488 T800 494 L800 600 L0 600 Z" fill="#14213A" opacity="0.75" />
        </svg>
      );
    case "firefly_forest":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M0 490 L90 410 L170 490 L260 420 L350 490 L610 490 L700 400 L800 490 L800 600 L0 600 Z" fill="#13221A" opacity="0.7" />
          <g fill="#FDE047" opacity="0.55">
            <circle cx="140" cy="360" r="3" /><circle cx="240" cy="300" r="2.5" /><circle cx="660" cy="340" r="3" /><circle cx="730" cy="270" r="2.2" />
          </g>
        </svg>
      );
    case "dune_night":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="150" cy="110" r="28" fill="#F5B971" opacity="0.2" />
          <path d="M0 470 Q220 400 460 465 T800 435 L800 600 L0 600 Z" fill="#1E1730" opacity="0.72" />
          <path d="M0 530 Q300 475 560 530 T800 505 L800 600 L0 600 Z" fill="#2A2040" opacity="0.72" />
        </svg>
      );
    case "neon_skyline":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="400" cy="380" r="110" fill="#F472B6" opacity="0.16" />
          <path d="M0 600 L0 480 L55 480 L55 430 L110 430 L110 495 L180 495 L180 415 L240 415 L240 500 L560 500 L560 420 L620 420 L620 475 L700 475 L700 435 L760 435 L760 490 L800 490 L800 600 Z" fill="#19132E" opacity="0.82" />
          <line x1="0" y1="530" x2="800" y2="530" stroke="#22D3EE" strokeOpacity="0.2" strokeWidth="1.5" />
        </svg>
      );
    case "deep_sea":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <polygon points="180,0 320,0 440,600 80,600" fill="#22D3EE" opacity="0.06" />
          <polygon points="520,0 640,0 740,600 420,600" fill="#2DD4BF" opacity="0.05" />
          <g stroke="#67E8F9" strokeOpacity="0.28" fill="none" strokeWidth="1.5">
            <circle cx="140" cy="410" r="6" /><circle cx="155" cy="360" r="4" /><circle cx="670" cy="390" r="7" /><circle cx="690" cy="320" r="4" />
          </g>
        </svg>
      );
    case "ember_peaks":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="ep-g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="60%" stopColor="#140C0A" stopOpacity="0" />
              <stop offset="100%" stopColor="#FB923C" stopOpacity="0.18" />
            </linearGradient>
          </defs>
          <rect width="800" height="600" fill="url(#ep-g)" />
          <path d="M0 530 L160 420 L310 510 L490 400 L660 510 L800 430 L800 600 L0 600 Z" fill="#1E1412" opacity="0.8" />
        </svg>
      );
    case "winter_night":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g fill="#E0F2FE" opacity="0.45">
            <circle cx="110" cy="95" r="2" /><circle cx="260" cy="160" r="1.8" /><circle cx="430" cy="80" r="2.2" />
            <circle cx="620" cy="140" r="2" /><circle cx="710" cy="240" r="1.6" /><circle cx="180" cy="320" r="1.5" />
          </g>
          <path d="M0 515 Q240 465 480 510 T800 485 L800 600 L0 600 Z" fill="#131C2E" opacity="0.8" />
        </svg>
      );
    case "twilight_peaks":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="tp-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F9A8D4" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#120F24" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="800" height="600" fill="url(#tp-sky)" />
          <path d="M0 510 L180 420 L360 500 L560 410 L800 495 L800 600 L0 600 Z" fill="#1C1834" opacity="0.8" />
        </svg>
      );
    case "mountain_mist":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M0 470 L180 390 L370 460 L580 375 L800 455 L800 600 L0 600 Z" fill="#3B6E8F" opacity="0.12" />
          <path d="M0 520 Q220 480 460 515 T800 495 L800 600 L0 600 Z" fill="#3B6E8F" opacity="0.14" />
        </svg>
      );
    case "sunny_sky":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="690" cy="95" r="46" fill="#E58E2A" opacity="0.18" />
          <ellipse cx="180" cy="110" rx="70" ry="22" fill="#FFFFFF" opacity="0.6" />
          <ellipse cx="520" cy="150" rx="56" ry="18" fill="#FFFFFF" opacity="0.5" />
        </svg>
      );
    case "green_meadow":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M0 505 Q250 455 520 500 T800 475 L800 600 L0 600 Z" fill="#3F8F4F" opacity="0.14" />
          <path d="M0 545 Q300 505 560 545 T800 525 L800 600 L0 600 Z" fill="#3F8F4F" opacity="0.18" />
        </svg>
      );
    case "seaside":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M0 510 Q160 485 340 512 T680 505 T800 515 L800 600 L0 600 Z" fill="#1C8FB0" opacity="0.14" />
          <path d="M0 550 Q200 532 420 552 T800 545 L800 600 L0 600 Z" fill="#E0784A" opacity="0.12" />
        </svg>
      );
    case "desert_dawn":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="640" cy="140" r="52" fill="#C2652A" opacity="0.14" />
          <path d="M0 500 Q240 440 480 495 T800 470 L800 600 L0 600 Z" fill="#C2652A" opacity="0.12" />
        </svg>
      );
    case "lavender_fields":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M0 500 Q240 460 500 505 T800 480 L800 600 L0 600 Z" fill="#7C5CC4" opacity="0.13" />
          <path d="M0 540 Q280 510 560 542 T800 525 L800 600 L0 600 Z" fill="#C2588F" opacity="0.1" />
        </svg>
      );
    case "autumn_leaves":
      return (
        <svg className={className} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g fill="#C0562B" opacity="0.18">
            <ellipse cx="120" cy="110" rx="14" ry="7" transform="rotate(-25 120 110)" />
            <ellipse cx="690" cy="140" rx="16" ry="8" transform="rotate(30 690 140)" />
            <ellipse cx="730" cy="390" rx="12" ry="6" transform="rotate(-40 730 390)" />
            <ellipse cx="90" cy="440" rx="15" ry="7" transform="rotate(20 90 440)" />
          </g>
        </svg>
      );
    default:
      return null;
  }
};
