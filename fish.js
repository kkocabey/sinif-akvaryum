// ====================================================================
//  Akvaryum balığı — ödev onaylandıkça büyür / evrilir
// ====================================================================
const FISH = (() => {
  // Her eşiğe ulaşınca balık bir sonraki evreye geçer
  const STAGE_THRESHOLDS = [0, 3, 7, 12, 20, 30];
  const STAGE_NAMES = ["Yumurta", "Yavru Balık", "Genç Balık", "Gösterişli Balık", "Büyük Balık", "Efsane Balık"];

  function stageFromFeedCount(feedCount) {
    let stage = 0;
    for (let i = 0; i < STAGE_THRESHOLDS.length; i++) {
      if (feedCount >= STAGE_THRESHOLDS[i]) stage = i;
    }
    return stage;
  }

  function nextThreshold(feedCount) {
    const stage = stageFromFeedCount(feedCount);
    if (stage >= STAGE_THRESHOLDS.length - 1) return null;
    return STAGE_THRESHOLDS[stage + 1];
  }

  function renderFishSVG(color, feedCount, size = 90) {
    const stage = stageFromFeedCount(feedCount);

    if (stage === 0) {
      // Yumurta
      return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">
        <ellipse cx="50" cy="55" rx="22" ry="28" fill="#fef3c7" stroke="#eab308" stroke-width="2"/>
        <circle cx="42" cy="45" r="3" fill="#fde68a"/>
        <circle cx="58" cy="60" r="3" fill="#fde68a"/>
      </svg>`;
    }

    const scale = 0.55 + stage * 0.11; // evre büyüdükçe balık büyür
    const finCount = Math.min(stage, 3);
    let extraFins = "";
    for (let i = 0; i < finCount; i++) {
      extraFins += `<path d="M${30 - i * 8} ${40 + i * 6} Q${10 - i * 6} ${35 + i * 8} ${20 - i * 6} ${55 + i * 6}Z" fill="${color}" opacity="${0.85 - i * 0.15}"/>`;
    }
    const sparkle = stage >= 4 ? `<circle cx="60" cy="42" r="3" fill="#fff" opacity="0.8"/><circle cx="68" cy="52" r="2" fill="#fff" opacity="0.6"/>` : "";
    const crown = stage >= 5 ? `<path d="M50 16 L55 26 L65 22 L60 32 L50 28 L40 32 L35 22 L45 26Z" fill="gold" stroke="#b8860b" stroke-width="1"/>` : "";

    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">
      <g transform="translate(50 55) scale(${scale}) translate(-50 -50)">
        ${extraFins}
        <path d="M20 50 Q10 30 0 50 Q10 70 20 50Z" fill="${color}" opacity="0.9"/>
        <ellipse cx="55" cy="50" rx="35" ry="24" fill="${color}"/>
        <path d="M85 50 L105 30 L105 70Z" fill="${color}"/>
        <path d="M45 30 Q55 10 65 28Z" fill="${color}" opacity="0.85"/>
        <circle cx="75" cy="44" r="4" fill="#1f2937"/>
        <circle cx="76" cy="43" r="1.3" fill="#fff"/>
        <path d="M35 50 Q45 56 55 50" stroke="#ffffff55" stroke-width="3" fill="none"/>
        ${sparkle}
        ${crown}
      </g>
    </svg>`;
  }

  function bubbles(count = 5) {
    let out = "";
    for (let i = 0; i < count; i++) {
      const left = 5 + Math.random() * 90;
      const delay = Math.random() * 6;
      const dur = 4 + Math.random() * 4;
      const sz = 4 + Math.random() * 8;
      out += `<span class="bubble" style="left:${left}%;width:${sz}px;height:${sz}px;animation-delay:${delay}s;animation-duration:${dur}s;"></span>`;
    }
    return out;
  }

  return { STAGE_THRESHOLDS, STAGE_NAMES, stageFromFeedCount, nextThreshold, renderFishSVG, bubbles };
})();
