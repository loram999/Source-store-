interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ variant = 'light', size = 'md' }: BrandLogoProps) {
  const strokeColor = variant === 'dark' ? '#ffffff' : '#333333';
  const fillBg = variant === 'dark' ? '#ffffff' : '#333333';
  const innerLetter = variant === 'dark' ? '#333333' : '#ffffff';

  const dimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-9 h-9';

  return (
    <span className="inline-flex items-center select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={dimensions}
        role="img"
        aria-label="SS Logo"
      >
        {/* Outer architectural precision frame */}
        <rect x="1" y="1" width="38" height="38" rx="2" stroke={strokeColor} strokeWidth="1.5" />
        {/* Split solid architectural block */}
        <rect x="4" y="4" width="32" height="32" rx="1" fill={fillBg} />
        {/* Geometric interlocking S + S monogram */}
        <path
          d="M17.5 14.5C17.5 12.8 16.1 11.8 14 11.8C11.9 11.8 10.5 12.9 10.5 14.5C10.5 16.2 12 16.9 14.2 17.5C16.5 18.1 18 19.1 18 21.3C18 23.4 16.3 24.7 13.9 24.7C11.5 24.7 10 23.4 9.8 21.5"
          stroke={innerLetter}
          strokeWidth="2.1"
          strokeLinecap="square"
        />
        <path
          d="M30 17.7C30 16 28.6 15 26.5 15C24.4 15 23 16.1 23 17.7C23 19.4 24.5 20.1 26.7 20.7C29 21.3 30.5 22.3 30.5 24.5C30.5 26.6 28.8 27.9 26.4 27.9C24 27.9 22.5 26.6 22.3 24.7"
          stroke={innerLetter}
          strokeWidth="2.1"
          strokeLinecap="square"
        />
        {/* Precision diagonal hairline connecting the two S glyphs */}
        <line
          x1="19.5"
          y1="26.5"
          x2="21"
          y2="13.5"
          stroke={innerLetter}
          strokeWidth="1.1"
          strokeOpacity="0.65"
        />
      </svg>
    </span>
  );
}
