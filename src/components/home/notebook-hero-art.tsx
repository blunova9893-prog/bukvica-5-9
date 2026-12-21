export function NotebookHeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[520px]" aria-hidden="true">
      {/* soft ground shadow */}
      <div className="pointer-events-none absolute -bottom-6 left-[12%] right-[10%] h-14 rounded-full bg-[#24201B]/14 blur-2xl" />

      <div className="float-notebook relative">
        <svg viewBox="0 0 560 520" className="w-full overflow-visible" role="img">
          <defs>
            <pattern id="sqGrid" width="22" height="22" patternUnits="userSpaceOnUse">
              <path d="M 22 0 L 0 0 0 22" fill="none" stroke="#9BB6C9" strokeWidth="0.8" strokeOpacity="0.48" />
            </pattern>
            <pattern id="lineGrid" width="100" height="28" patternUnits="userSpaceOnUse">
              <line x1="0" y1="27" x2="100" y2="27" stroke="#9BB6C9" strokeWidth="1" strokeOpacity="0.45" />
            </pattern>
            <filter id="paperShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="16" stdDeviation="18" floodColor="#2A231A" floodOpacity="0.16" />
            </filter>
            <linearGradient id="coverGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6E7C46" />
              <stop offset="100%" stopColor="#4E5B30" />
            </linearGradient>
          </defs>

          {/* loose paper sheets underneath */}
          <g transform="rotate(6 280 270)">
            <rect x="92" y="54" width="360" height="420" rx="6" fill="#EFE7D6" stroke="#DCD1BD" strokeWidth="1.5" />
          </g>
          <g transform="rotate(-5 280 270)">
            <rect x="84" y="50" width="364" height="424" rx="6" fill="#F8F3E8" stroke="#DDD2BE" strokeWidth="1.5" />
          </g>

          {/* olive cover */}
          <rect x="78" y="46" width="384" height="430" rx="8" fill="url(#coverGrad)" filter="url(#paperShadow)" />

          {/* open squared notebook pages */}
          <g>
            <path d="M96,58 Q186,50 270,64 L270,462 Q186,448 96,456 Z" fill="#FCFAF3" stroke="#E4DCCB" strokeWidth="1.5" />
            <path d="M270,64 Q356,50 444,58 L444,456 Q354,448 270,462 Z" fill="#FDFBF6" stroke="#E4DCCB" strokeWidth="1.5" />
            <path d="M100,62 Q186,54 270,68 L270,458 Q186,444 100,452 Z" fill="url(#sqGrid)" />
            <path d="M270,68 Q354,54 440,62 L440,452 Q354,444 270,458 Z" fill="url(#sqGrid)" />
            {/* center fold shading */}
            <path d="M270,64 L270,462" stroke="#CFC4AE" strokeWidth="3" strokeOpacity="0.7" />
            {/* red school margins */}
            <line x1="134" y1="60" x2="134" y2="456" stroke="#D4552D" strokeWidth="1.4" strokeOpacity="0.42" />
            <line x1="300" y1="60" x2="300" y2="458" stroke="#D4552D" strokeWidth="1.4" strokeOpacity="0.42" />
          </g>

          {/* Binding threads/rings */}
          {[90, 132, 174, 216, 258, 300, 342, 384, 426].map((y) => (
            <g key={y}>
              <rect x="262" y={y - 6} width="16" height="11" rx="5.5" fill="#3A352C" opacity="0.2" />
              <rect x="264" y={y - 8} width="12" height="11" rx="5" fill="none" stroke="#7D7465" strokeWidth="2" />
            </g>
          ))}

          {/* Left page handwritten content */}
          <text x="152" y="104" className="font-hand" fontSize="25" fontWeight="600" fill="#5E6B3C">
            Гласные
          </text>

          <text x="152" y="152" className="font-hand" fontSize="30" fill="#2D2924">
            тр<tspan fill="#D4552D" fontWeight="700">…</tspan>ва
          </text>
          <path d="M162,162 C170,166 188,164 196,162" stroke="#D4552D" strokeWidth="2" fill="none" />

          <text x="152" y="204" className="font-hand" fontSize="28" fill="#2D2924">
            тр<tspan fill="#D4552D" fontWeight="700">а</tspan>вы
          </text>
          <path d="M218,194 l7,8 l14,-18" stroke="#5E6B3C" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />

          <text x="152" y="254" className="font-hand" fontSize="28" fill="#2D2924">
            л…сной
          </text>
          <text x="152" y="296" className="font-hand" fontSize="28" fill="#2D2924">
            л<tspan fill="#D4552D" fontWeight="700">е</tspan>с
          </text>

          <text x="152" y="352" className="font-hand" fontSize="26" fill="#5E6B3C" transform="rotate(-4 152 352)">
            Умница! 5
          </text>
          <circle cx="236" cy="338" r="24" fill="none" stroke="#D4552D" strokeWidth="2.4" transform="rotate(-12 236 338)" />

          {/* Right page content */}
          <text x="312" y="104" className="font-hand" fontSize="25" fontWeight="600" fill="#D4552D">
            Мои ошибки
          </text>

          <text x="312" y="150" className="font-hand" fontSize="23" fill="#8A8072" textDecoration="line-through">
            преоткрыть
          </text>
          <text x="312" y="192" className="font-hand" fontSize="26" fontWeight="700" fill="#2D2924">
            <tspan fill="#D4552D">при</tspan>открыть
          </text>

          <text x="312" y="240" className="font-hand" fontSize="28" fill="#2D2924">
            береч<tspan fill="#D4552D" fontWeight="700">ь</tspan>
          </text>
          <text x="312" y="282" className="font-hand" fontSize="28" fill="#2D2924">
            ноч<tspan fill="#D4552D" fontWeight="700">ь</tspan>
          </text>
          <text x="312" y="330" className="font-hand" fontSize="22" fill="#5E6B3C">
            Проверяй словарь!
          </text>

          {/* Bookmark ribbon */}
          <path d="M408,42 L432,42 L432,150 L420,134 L408,150 Z" fill="#D4552D" />
          <path d="M412,42 L428,42 L428,42" stroke="#B33E1B" strokeWidth="1" />

          {/* Sticky note */}
          <g transform="rotate(8 440 400)">
            <rect x="360" y="340" width="152" height="130" rx="4" fill="#F6D878" stroke="#E0C064" strokeWidth="1" filter="url(#paperShadow)" />
            <text x="376" y="380" className="font-hand" fontSize="24" fontWeight="600" fill="#3D3320">
              Правило важно:
            </text>
            <text x="376" y="414" className="font-hand" fontSize="23" fill="#3D3320">
              сперва смысл,
            </text>
            <text x="376" y="446" className="font-hand" fontSize="23" fill="#3D3320">
              потом буква!
            </text>
          </g>

          {/* Wooden pencil diagonal */}
          <g transform="rotate(26 500 250)">
            <rect x="486" y="70" width="22" height="290" rx="3" fill="#E09A3E" stroke="#B87325" strokeWidth="1.5" />
            <rect x="492" y="70" width="10" height="290" fill="#ECB65E" />
            <rect x="486" y="52" width="22" height="22" rx="4" fill="#D96F59" />
            <rect x="486" y="70" width="22" height="10" fill="#C9C4B8" />
            <path d="M486,360 L497,398 L508,360 Z" fill="#F4DFB6" stroke="#B87325" strokeWidth="1" />
            <path d="M493,382 L497,398 L501,382 Z" fill="#2B2620" />
          </g>

          {/* Floating letter badges */}
          <g transform="rotate(-12 52 110)">
            <rect x="18" y="72" width="64" height="64" rx="16" fill="#D4552D" filter="url(#paperShadow)" />
            <text x="50" y="119" textAnchor="middle" fontSize="42" fontWeight="700" fill="#FFF6EA" fontFamily="Georgia, serif">
              Ь
            </text>
          </g>
          <g transform="rotate(12 512 94)">
            <rect x="480" y="56" width="64" height="64" rx="16" fill="#5E6B3C" filter="url(#paperShadow)" />
            <text x="512" y="104" textAnchor="middle" fontSize="40" fontWeight="700" fill="#FBF8F1" fontFamily="Georgia, serif">
              Я
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
