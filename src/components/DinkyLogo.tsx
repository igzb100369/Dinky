import React, { useState } from 'react';
import { BRAND_CONFIG } from '../config/marca';

export const DINKY_LOGO_URL = BRAND_CONFIG.logoUrl;

interface DinkyLogoProps {
  className?: string;
  alt?: string;
  fallback?: React.ReactNode;
}

export const DinkyLogo: React.FC<DinkyLogoProps> = ({
  className = 'h-9 w-9 shrink-0',
  alt = BRAND_CONFIG.logoAlt,
  fallback = null,
}) => {
  const [error, setError] = useState(false);

  if (error) {
    return <>{fallback}</>;
  }

  return (
    <span
      className={`relative inline-flex items-center justify-center bg-transparent select-none ${className}`}
    >
      <img
        src={DINKY_LOGO_URL}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setError(true)}
        className="w-full h-full object-contain object-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.38)] pointer-events-none"
      />
    </span>
  );
};
