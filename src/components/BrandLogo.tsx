import React, { useState } from 'react';
import benzeneLogoImg from '../assets/images/benzene_pi_cloud_logo_1797020828757.jpg';

interface BrandLogoProps {
  /** Visual size preset */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-8 h-8 rounded-[10px]',
  md: 'w-9 h-9 rounded-[11px]',
  lg: 'w-14 h-14 sm:w-16 sm:h-16 rounded-[18px]',
};

/**
 * Vector fallback depicting the benzene carbon hexagon with dual glowing
 * cyan-to-violet delocalized pi-electron cloud rings.
 */
export const BrandMarkSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="sl-benz-bg" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0E1424" />
        <stop offset="100%" stopColor="#050811" />
      </linearGradient>
      <linearGradient id="sl-pi-ring" x1="12" y1="14" x2="52" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#67E8F9" />
        <stop offset="100%" stopColor="#A78BFA" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="15" fill="url(#sl-benz-bg)" />
    {/* Lower pi-cloud ring */}
    <ellipse
      cx="32"
      cy="39"
      rx="16.5"
      ry="9"
      stroke="url(#sl-pi-ring)"
      strokeWidth="4.2"
      strokeOpacity="0.65"
    />
    {/* Metallic benzene hexagon */}
    <polygon
      points="32,19 47,26 47,38 32,45 17,38 17,26"
      stroke="#CBD5E1"
      strokeWidth="2.2"
      fill="rgba(15, 23, 42, 0.55)"
    />
    {/* Upper pi-cloud ring */}
    <ellipse
      cx="32"
      cy="25"
      rx="16.5"
      ry="9"
      stroke="url(#sl-pi-ring)"
      strokeWidth="4.6"
      strokeOpacity="0.92"
    />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden shrink-0 ring-1 ring-white/15 shadow-sm bg-[#060912] ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgFailed ? (
        <img
          src={benzeneLogoImg}
          alt="StereoLab 3D logo — 3D benzene ring with luminous cyan and violet pi-electron clouds"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <BrandMarkSvg />
      )}
    </div>
  );
};
