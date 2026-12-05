// ====================================================================
//  Basit özelleştirilebilir avatar oluşturucu (SVG tabanlı)
// ====================================================================
const AVATAR = (() => {
  const SKIN_TONES = ["#ffe0bd", "#f1c27d", "#e0ac69", "#c68642", "#8d5524"];
  const HAIR_COLORS = ["#2c1b10", "#4b3621", "#8a5a2b", "#d4a017", "#b22222", "#555555", "#f5deb3"];
  const OUTFIT_COLORS = ["#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#a855f7", "#ec4899", "#0ea5e9"];
  const ACCESSORIES = ["none", "glasses", "bow", "cap"];

  const HAIR_STYLES = 4; // 0..3 farklı saç şekli

  function hairPath(style, color) {
    switch (style) {
      case 0: // kısa / düz
        return `<path d="M30 42 Q50 10 70 42 L70 30 Q50 18 30 30 Z" fill="${color}"/>`;
      case 1: // uzun
        return `<path d="M28 44 Q50 8 72 44 L74 70 L66 70 L64 46 Q50 34 36 46 L34 70 L26 70 Z" fill="${color}"/>`;
      case 2: // kıvırcık
        return `<g fill="${color}">
            <circle cx="32" cy="34" r="9"/><circle cx="42" cy="24" r="10"/>
            <circle cx="58" cy="24" r="10"/><circle cx="68" cy="34" r="9"/>
            <circle cx="50" cy="20" r="10"/>
          </g>`;
      case 3: // toplu / örgü
        return `<g fill="${color}">
            <path d="M30 42 Q50 12 70 42 L70 28 Q50 16 30 28 Z"/>
            <circle cx="50" cy="12" r="8"/>
          </g>`;
      default:
        return "";
    }
  }

  function accessoryMarkup(type) {
    switch (type) {
      case "glasses":
        return `<g stroke="#222" stroke-width="2.5" fill="rgba(255,255,255,0.15)">
            <circle cx="41" cy="52" r="8"/><circle cx="59" cy="52" r="8"/>
            <line x1="49" y1="52" x2="51" y2="52"/>
          </g>`;
      case "bow":
        return `<g fill="#e11d48"><path d="M44 78 L32 70 L32 86 Z"/><path d="M56 78 L68 70 L68 86 Z"/><circle cx="50" cy="78" r="4"/></g>`;
      case "cap":
        return `<g fill="#1e3a8a"><path d="M26 34 Q50 6 74 34 Q50 24 26 34Z"/><rect x="24" y="30" width="52" height="8" rx="4"/></g>`;
      default:
        return "";
    }
  }

  function outfitPath(style, color) {
    // style şimdilik sabit, renk değişken (basitlik için)
    return `<path d="M20 100 Q50 78 80 100 L84 120 L16 120 Z" fill="${color}"/>`;
  }

  function renderSVG(config, size = 100) {
    const skin = SKIN_TONES[config.skin % SKIN_TONES.length];
    const hairColor = config.hairColor || HAIR_COLORS[0];
    const outfitColor = config.outfitColor || OUTFIT_COLORS[0];

    return `
    <svg viewBox="0 0 100 120" width="${size}" height="${size * 1.2}" xmlns="http://www.w3.org/2000/svg">
      ${outfitPath(config.outfit, outfitColor)}
      <circle cx="50" cy="48" r="26" fill="${skin}"/>
      <circle cx="40" cy="48" r="3" fill="#2c2c2c"/>
      <circle cx="60" cy="48" r="3" fill="#2c2c2c"/>
      <path d="M42 60 Q50 66 58 60" stroke="#8a4b3b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="33" cy="55" r="4" fill="#ff9d9d" opacity="0.5"/>
      <circle cx="67" cy="55" r="4" fill="#ff9d9d" opacity="0.5"/>
      ${hairPath(config.hair % HAIR_STYLES, hairColor)}
      ${accessoryMarkup(config.accessory)}
    </svg>`;
  }

  return {
    SKIN_TONES,
    HAIR_COLORS,
    OUTFIT_COLORS,
    ACCESSORIES,
    HAIR_STYLES,
    renderSVG,
  };
})();
