import { useState } from 'react';
import { Package } from 'lucide-react';
import type { Product } from '../types/marketplace';

interface ProductArtworkProps {
  product: Product;
  className?: string;
}

export function ProductArtwork({ product, className = '' }: ProductArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.imageUrl && !imgFailed) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${product.imagePosition ?? 'object-center'} ${className}`}
      />
    );
  }

  if (product.artworkId === 'laptop-stand') {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-[#eceef2] via-[#f5f6f8] to-[#dfe5ea] ${className}`}
        role="img"
        aria-label={product.name}
      >
        <svg viewBox="0 0 360 270" className="w-[82%] h-[82%]" fill="none">
          <defs>
            <linearGradient id="aluTop" x1="60" y1="80" x2="290" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#d9dfe6" />
              <stop offset="50%" stopColor="#f4f7fa" />
              <stop offset="100%" stopColor="#b9c3ce" />
            </linearGradient>
            <linearGradient id="aluSide" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9aa6b2" />
              <stop offset="100%" stopColor="#6f7b86" />
            </linearGradient>
            <linearGradient id="screenGrad" x1="110" y1="40" x2="260" y2="135" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0e2c36" />
              <stop offset="100%" stopColor="#00657b" />
            </linearGradient>
            <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#181920" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#181920" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="180" cy="222" rx="115" ry="18" fill="url(#floorShadow)" />
          <path d="M98 205 L268 205 L286 193 L116 193 Z" fill="url(#aluTop)" stroke="#adb8c2" strokeWidth="1" />
          <path d="M132 195 L154 146 L236 146 L220 195" fill="none" stroke="url(#aluSide)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M110 156 L262 126 L282 146 L128 176 Z" fill="url(#aluTop)" stroke="#9ca8b4" strokeWidth="1.2" />
          <rect x="115" y="160" width="10" height="3" rx="1.5" fill="#4f5b63" transform="rotate(-11 115 160)" />
          <rect x="242" y="135" width="10" height="3" rx="1.5" fill="#4f5b63" transform="rotate(-11 242 135)" />
          <path d="M132 148 L244 126 L214 48 L104 70 Z" fill="#232a31" stroke="#3c464f" strokeWidth="1.5" />
          <path d="M136 141 L237 121 L211 54 L111 74 Z" fill="url(#screenGrad)" />
          <path d="M148 118 L206 106" stroke="#7df6be" strokeWidth="2.5" strokeOpacity="0.8" strokeLinecap="round" />
          <path d="M144 106 L184 98" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.45" strokeLinecap="round" />
          <circle cx="158" cy="68" r="1.8" fill="#6ad4f6" opacity="0.7" />
        </svg>
      </div>
    );
  }

  if (product.artworkId === 'kettle') {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-[#f2f1ed] via-[#f9f8f5] to-[#e6e7e4] ${className}`}
        role="img"
        aria-label={product.name}
      >
        <svg viewBox="0 0 360 270" className="w-[78%] h-[78%]" fill="none">
          <defs>
            <linearGradient id="steelBody" x1="120" y1="80" x2="235" y2="80" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8d969d" />
              <stop offset="28%" stopColor="#edf0f2" />
              <stop offset="56%" stopColor="#c1c9cf" />
              <stop offset="85%" stopColor="#778087" />
              <stop offset="100%" stopColor="#9aa3aa" />
            </linearGradient>
            <radialGradient id="kShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#181920" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#181920" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="182" cy="222" rx="92" ry="15" fill="url(#kShadow)" />
          <rect x="118" y="196" width="128" height="22" rx="7" fill="#1e2329" />
          <rect x="128" y="200" width="108" height="3" rx="1.5" fill="#3b434b" />
          <circle cx="222" cy="208" r="2.5" fill="#007f9b" />
          <path d="M132 196 L146 92 C148 80 216 80 218 92 L232 196 Z" fill="url(#steelBody)" />
          <ellipse cx="182" cy="86" rx="35" ry="7" fill="#23282f" />
          <ellipse cx="182" cy="76" rx="11" ry="6" fill="#2f363e" />
          <path d="M140 166 C110 162 104 128 84 94 L92 90 C110 122 117 146 142 152" stroke="url(#steelBody)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M220 102 C252 102 256 170 226 178" stroke="#1e2329" strokeWidth="13" strokeLinecap="round" />
          <rect x="158" y="114" width="12" height="58" rx="6" fill="#ffffff" fillOpacity="0.35" />
        </svg>
      </div>
    );
  }

  if (product.artworkId === 'inverter') {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-[#e7eef0] via-[#f2f5f7] to-[#d9e5e8] ${className}`}
        role="img"
        aria-label={product.name}
      >
        <svg viewBox="0 0 360 270" className="w-[82%] h-[82%]" fill="none">
          <defs>
            <linearGradient id="invCase" x1="90" y1="60" x2="270" y2="200" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1e2b33" />
              <stop offset="100%" stopColor="#111a20" />
            </linearGradient>
            <linearGradient id="invTrim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#007f9b" />
              <stop offset="100%" stopColor="#005163" />
            </linearGradient>
            <radialGradient id="invShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0e1e26" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0e1e26" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="180" cy="222" rx="112" ry="16" fill="url(#invShadow)" />
          <path d="M126 70 L126 54 C126 48 131 44 137 44 L223 44 C229 44 234 48 234 54 L234 70" stroke="#2c3a42" strokeWidth="11" strokeLinecap="round" />
          <rect x="86" y="70" width="188" height="146" rx="22" fill="url(#invCase)" />
          <rect x="96" y="80" width="168" height="126" rx="16" stroke="url(#invTrim)" strokeWidth="2.5" />
          <rect x="114" y="100" width="132" height="44" rx="8" fill="#091116" stroke="#243844" strokeWidth="1.5" />
          <text x="130" y="128" fill="#7df6be" fontFamily="monospace" fontSize="20" fontWeight="700">1000W</text>
          <rect x="206" y="113" width="26" height="16" rx="3" stroke="#6ad4f6" strokeWidth="1.5" />
          <rect x="209" y="116" width="18" height="10" rx="1.5" fill="#7df6be" />
          <circle cx="132" cy="176" r="14" fill="#212d35" stroke="#3c4c56" strokeWidth="1.5" />
          <rect x="128" y="170" width="8" height="4" rx="1" fill="#091116" />
          <rect x="125" y="177" width="3" height="6" rx="1" fill="#091116" />
          <rect x="136" y="177" width="3" height="6" rx="1" fill="#091116" />
          <rect x="166" y="168" width="18" height="16" rx="4" fill="#007f9b" />
          <rect x="194" y="168" width="18" height="16" rx="4" fill="#253640" />
          <rect x="222" y="172" width="18" height="8" rx="3" fill="#253640" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-surface-container text-on-surface-variant p-6 ${className}`}
      role="img"
      aria-label={product.name}
    >
      <Package className="w-10 h-10 mb-2 opacity-50" strokeWidth={1.5} />
      <span className="text-xs font-medium text-center">{product.name}</span>
    </div>
  );
}
