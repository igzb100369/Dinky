import React, { useState } from 'react';

interface DinkyLogoProps {
  className?: string;
  alt?: string;
  fallback?: React.ReactNode;
}

const LOGO_CANDIDATES = ['/logo.png', '/logo.svg'] as const;

export const DinkyLogo: React.FC<DinkyLogoProps> = ({
  className = 'h-7 w-auto object-contain shrink-0',
  alt = 'Logo DINKY',
  fallback = null,
}) => {
  const [candidateIdx, setCandidateIdx] = useState(0);

  if (candidateIdx >= LOGO_CANDIDATES.length) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={LOGO_CANDIDATES[candidateIdx]}
      alt={alt}
      className={className}
      onError={() => setCandidateIdx((prev) => prev + 1)}
    />
  );
};
