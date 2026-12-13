import React from 'react';
import { VehicleSpec } from '../../types/game';

interface BrandLogoSVGProps {
  brand: VehicleSpec['brand'];
  className?: string;
}

export const BrandLogoSVG: React.FC<BrandLogoSVGProps> = ({ brand, className = 'w-7 h-7' }) => {
  switch (brand) {
    case 'Chevrolet':
      return (
        <svg viewBox="0 0 64 32" className={className} aria-label="Chevrolet">
          <path
            d="M4 11h18V5h20v6h18l-4 10H42v6H22v-6H8L4 11z"
            fill="#eab308"
            stroke="#e4e4e7"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'BYD':
      return (
        <svg viewBox="0 0 64 32" className={className} aria-label="BYD">
          <ellipse cx="32" cy="16" rx="29" ry="13" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2.2" />
          <text
            x="32"
            y="20.5"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="13"
            fontWeight="900"
            fontFamily="Inter, sans-serif"
            letterSpacing="1.5"
          >
            BYD
          </text>
        </svg>
      );
    case 'Kia':
      return (
        <svg viewBox="0 0 64 32" className={className} aria-label="KIA">
          <rect x="3" y="6" width="58" height="20" rx="4" fill="#18181b" stroke="#71717a" strokeWidth="1.5" />
          <text
            x="32"
            y="21"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="14"
            fontWeight="900"
            fontFamily="Inter, sans-serif"
            letterSpacing="3"
          >
            KIA
          </text>
        </svg>
      );
    case 'Hyundai':
      return (
        <svg viewBox="0 0 64 32" className={className} aria-label="Hyundai">
          <ellipse cx="32" cy="16" rx="28" ry="13" fill="none" stroke="#e4e4e7" strokeWidth="2.5" />
          <path d="M21 23l5-14h4l-2 5.5h8l2-5.5h4l-5 14h-4l2-5.5h-8l-2 5.5h-4z" fill="#e4e4e7" />
        </svg>
      );
    case 'Toyota':
      return (
        <svg viewBox="0 0 64 36" className={className} aria-label="Toyota">
          <ellipse cx="32" cy="18" rx="28" ry="15" fill="none" stroke="#e4e4e7" strokeWidth="2.4" />
          <ellipse cx="32" cy="18" rx="8" ry="14" fill="none" stroke="#e4e4e7" strokeWidth="2.2" />
          <ellipse cx="32" cy="12" rx="18" ry="6.5" fill="none" stroke="#e4e4e7" strokeWidth="2.2" />
        </svg>
      );
    case 'Mercedes-Benz':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Mercedes-Benz">
          <circle cx="20" cy="20" r="17" fill="none" stroke="#e4e4e7" strokeWidth="2.4" />
          <path d="M20 4l2.5 14.5L35 28l-15-5.5L5 28l12.5-9.5L20 4z" fill="#e4e4e7" />
        </svg>
      );
    case 'BMW':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="BMW">
          <circle cx="20" cy="20" r="18" fill="#09090b" stroke="#e4e4e7" strokeWidth="2" />
          <path d="M20 20V8A12 12 0 0 0 8 20h12z" fill="#2563eb" />
          <path d="M20 20V8a12 12 0 0 1 12 12H20z" fill="#f8fafc" />
          <path d="M20 20v12a12 12 0 0 0 12-12H20z" fill="#2563eb" />
          <path d="M20 20v12A12 12 0 0 1 8 20h12z" fill="#f8fafc" />
        </svg>
      );
  }
};

