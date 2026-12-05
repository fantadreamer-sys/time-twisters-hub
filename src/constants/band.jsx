import React from 'react';

export const BAND_MEMBERS = [
  { id: 'Marco', name: 'Marco', role: 'Voce', shortRole: 'Voce', color: 'bg-[#C94A4A]', text: 'text-[#E88D8D]' },
  { id: 'Carlotta', name: 'Carlotta', role: 'Cori', shortRole: 'Cori', color: 'bg-[#9E3337]', text: 'text-[#F0A3A3]' },
  { id: 'Tiziano', name: 'Tiziano', role: 'Chitarra', shortRole: 'Chitarra', color: 'bg-[#C8A252]', text: 'text-[#DFBE75]' },
  { id: 'Francesco', name: 'Francesco', role: 'Chitarra', shortRole: 'Chitarra', color: 'bg-[#A88234]', text: 'text-[#E6C77E]' },
  { id: 'Piranha', name: 'Piranha', role: 'Basso', shortRole: 'Basso', color: 'bg-[#4E7D96]', text: 'text-[#8EC0DB]' },
  { id: 'Gianni', name: 'Gianni', role: 'Batteria', shortRole: 'Batteria', color: 'bg-[#33566B]', text: 'text-[#7BB0CC]' },
  { id: 'Filippo', name: 'Filippo', role: 'Cori', shortRole: 'Cori', color: 'bg-[#6594AD]', text: 'text-[#9AD0EC]' },
];

export const TimeTwistersEmblem = ({ className = 'w-11 h-11' }) => {
  const [imgError, setImgError] = React.useState(false);

  if (!imgError) {
    return (
      <img
        src="/../public/logo.png"
        alt="Time Twisters"
        onError={() => setImgError(true)}
        className={`${className} object-contain rounded-full`}
      />
    );
  }

  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="ttGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#C94A4A" stopOpacity="0.35" />
          <stop offset="65%" stopColor="#4E7D96" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#08090C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ttRing" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C94A4A" />
          <stop offset="50%" stopColor="#C8A252" />
          <stop offset="100%" stopColor="#4E7D96" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#ttGlow)" />
      <circle cx="60" cy="60" r="50" fill="#0E1218" stroke="url(#ttRing)" strokeWidth="3.5" />
      <circle cx="60" cy="60" r="41" stroke="#C8A252" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="4 4" />
      <path d="M36 28C45 42 75 42 84 28" stroke="#4E7D96" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M40 44C48 53 72 53 80 44" stroke="#C8A252" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M46 74C52 67 68 67 74 74" stroke="#C8A252" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M36 92C45 78 75 78 84 92" stroke="#C94A4A" strokeWidth="2.5" strokeLinecap="round" />
      <text
        x="60"
        y="67"
        textAnchor="middle"
        fill="#F5F2EB"
        fontSize="24"
        fontWeight="900"
        fontFamily="Arial, Helvetica, sans-serif"
        letterSpacing="1"
      >
        TT
      </text>
    </svg>
  );
};

export const MemberAvatar = ({ memberId, size = 'sm' }) => {
  const m = BAND_MEMBERS.find(x => x.id === memberId) || BAND_MEMBERS[0];
  const dim = size === 'md' ? 'w-9 h-9 text-sm' : 'w-7 h-7 text-xs';
  return (
    <div className={`${dim} rounded-xl ${m.color} text-white font-black flex items-center justify-center shrink-0 shadow`}>
      {m.name.slice(0, 1)}
    </div>
  );
};

export const TypeBadge = ({ type }) => {
  if (type === 'V') return <span className="px-2 py-0.5 text-xs font-black rounded bg-[#C94A4A]/20 text-[#E27373] border border-[#C94A4A]/45" title="Veloce">V</span>;
  if (type === 'M') return <span className="px-2 py-0.5 text-xs font-black rounded bg-[#C8A252]/20 text-[#DFBE75] border border-[#C8A252]/45" title="Medio">M</span>;
  if (type === 'L') return <span className="px-2 py-0.5 text-xs font-black rounded bg-[#4E7D96]/25 text-[#83B4CE] border border-[#4E7D96]/50" title="Lento">L</span>;
  return <span className="px-2 py-0.5 text-xs font-bold rounded bg-[#1A202C] text-[#9BA3B0] border border-[#2A3444]" title="Non specificato">-</span>;
};
