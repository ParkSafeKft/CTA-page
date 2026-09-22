export interface PrizeItem {
  id: string;
  label: string;
  sliceCount: number; // Hány szelet legyen a keréken (pl. 4 kupon, 1 telefontartó)
  hasStockLimit: boolean;
  stock: number; // Jelenlegi készlet
  initialStock: number; // Alapértelmezett készlet (újraindításhoz)
  bgColor: string;
  textColor: string;
  winTitle: string;
  winDescription?: string;
}

export type WheelLayoutMode = 'interleaved' | 'grouped' | 'shuffled';

export interface WheelConfig {
  prizes: PrizeItem[];
  layoutMode: WheelLayoutMode;
  oneTimeRig: boolean;
  fallbackLabel: string;
  fallbackBgColor: string;
  fallbackTextColor: string;
}

export interface GeneratedSlice {
  index: number;
  prizeId: string;
  option: string;
  style: {
    backgroundColor: string;
    textColor: string;
    fontSize?: number;
    fontWeight?: string | number;
  };
  isFallback?: boolean;
}

export const COLOR_PALETTE = [
  { name: 'ParkSafe Zöld', bg: '#34aa56', text: '#0a1f12' },
  { name: 'Pink / Kupon', bg: '#ec4899', text: '#0a1f12' },
  { name: 'Acid Lime', bg: '#d6ff4a', text: '#0a1f12' },
  { name: 'Piros / Danger', bg: '#EF4444', text: '#fffef9' },
  { name: 'Narancs', bg: '#f59e0b', text: '#0a1f12' },
  { name: 'Kék', bg: '#3b82f6', text: '#ffffff' },
  { name: 'Krém / Világos', bg: '#fffef9', text: '#0a1f12' },
  { name: 'Szürke / Papír', bg: '#efece4', text: '#0a1f12' },
  { name: 'Sötét / Ink', bg: '#0a1f12', text: '#f7f5f0' },
  { name: 'Lila', bg: '#8b5cf6', text: '#ffffff' },
];

export const DEFAULT_PRIZES: PrizeItem[] = [
  {
    id: 'kupon',
    label: '50% KUPON',
    sliceCount: 4,
    hasStockLimit: true,
    stock: 4,
    initialStock: 4,
    bgColor: '#ec4899',
    textColor: '#0a1f12',
    winTitle: '50% DOM KUPONT NYERTÉL!',
    winDescription: 'Keresd a szervezőket a beváltáshoz!',
  },
  {
    id: 'telefontarto',
    label: 'TELEFONTARTÓ',
    sliceCount: 1,
    hasStockLimit: true,
    stock: 1,
    initialStock: 1,
    bgColor: '#34aa56',
    textColor: '#ffffff',
    winTitle: 'PARKSAFE TELEFONTARTÓT NYERTÉL!',
    winDescription: 'Gratulálunk! Átveheted a pultnál.',
  },
  {
    id: 'xp100',
    label: '+100 XP',
    sliceCount: 2,
    hasStockLimit: false,
    stock: 999,
    initialStock: 999,
    bgColor: '#d6ff4a',
    textColor: '#0a1f12',
    winTitle: '+100 PARKSAFE XP!',
    winDescription: 'Jóváírva a profilodhoz!',
  },
  {
    id: 'xp50',
    label: '+50 XP',
    sliceCount: 1,
    hasStockLimit: false,
    stock: 999,
    initialStock: 999,
    bgColor: '#fffef9',
    textColor: '#0a1f12',
    winTitle: '+50 PARKSAFE XP!',
    winDescription: 'Jóváírva a profilodhoz!',
  },
  {
    id: 'noluck',
    label: 'NO LUCK',
    sliceCount: 1,
    hasStockLimit: false,
    stock: 999,
    initialStock: 999,
    bgColor: '#0a1f12',
    textColor: '#f7f5f0',
    winTitle: 'MAJD LEGKÖZELEBB!',
    winDescription: 'Köszönjük a játékot, próbáld újra később!',
  },
];

export const PRESETS: { name: string; description: string; prizes: PrizeItem[] }[] = [
  {
    name: '🎯 4 Kupon + 1 Telefontartó + XP-k',
    description: '4 kupon cella, 1 telefontartó cella, 2x +100XP, 1x +50XP, 1x No Luck (9 szelet)',
    prizes: DEFAULT_PRIZES,
  },
  {
    name: '🎪 Esemény / Promó (Kupon és Ajándék fókusz)',
    description: '3 kupon, 2 telefontartó, 1 póló, 2 XP cella (8 szelet)',
    prizes: [
      {
        id: 'kupon',
        label: '50% KUPON',
        sliceCount: 3,
        hasStockLimit: true,
        stock: 5,
        initialStock: 5,
        bgColor: '#ec4899',
        textColor: '#0a1f12',
        winTitle: '50% KUPONT NYERTÉL!',
      },
      {
        id: 'telefontarto',
        label: 'TELEFONTARTÓ',
        sliceCount: 2,
        hasStockLimit: true,
        stock: 3,
        initialStock: 3,
        bgColor: '#34aa56',
        textColor: '#ffffff',
        winTitle: 'TELEFONTARTÓT NYERTÉL!',
      },
      {
        id: 'polo',
        label: 'PARKSAFE PÓLÓ',
        sliceCount: 1,
        hasStockLimit: true,
        stock: 2,
        initialStock: 2,
        bgColor: '#f59e0b',
        textColor: '#0a1f12',
        winTitle: 'EGYEDI PARKSAFE PÓLÓT NYERTÉL!',
      },
      {
        id: 'xp200',
        label: '+200 XP',
        sliceCount: 2,
        hasStockLimit: false,
        stock: 999,
        initialStock: 999,
        bgColor: '#efece4',
        textColor: '#0a1f12',
        winTitle: '+200 XP JUTALOM!',
      },
    ],
  },
  {
    name: '⚖️ Egyenlő esélyek (8 szelet)',
    description: '8 különböző szelet, egyenlő eséllyel',
    prizes: [
      { id: 'p1', label: 'TELEFONTARTÓ', sliceCount: 1, hasStockLimit: true, stock: 2, initialStock: 2, bgColor: '#34aa56', textColor: '#ffffff', winTitle: 'TELEFONTARTÓT NYERTÉL!' },
      { id: 'p2', label: '50% KUPON', sliceCount: 1, hasStockLimit: true, stock: 4, initialStock: 4, bgColor: '#ec4899', textColor: '#0a1f12', winTitle: '50% KUPONT NYERTÉL!' },
      { id: 'p3', label: '+150 XP', sliceCount: 1, hasStockLimit: false, stock: 999, initialStock: 999, bgColor: '#EF4444', textColor: '#fffef9', winTitle: '+150 XP!' },
      { id: 'p4', label: 'KULCSTARTÓ', sliceCount: 1, hasStockLimit: true, stock: 3, initialStock: 3, bgColor: '#f59e0b', textColor: '#0a1f12', winTitle: 'KULCSTARTÓT NYERTÉL!' },
      { id: 'p5', label: '25% KUPON', sliceCount: 1, hasStockLimit: true, stock: 6, initialStock: 6, bgColor: '#d6ff4a', textColor: '#0a1f12', winTitle: '25% KUPONT NYERTÉL!' },
      { id: 'p6', label: '+100 XP', sliceCount: 1, hasStockLimit: false, stock: 999, initialStock: 999, bgColor: '#efece4', textColor: '#0a1f12', winTitle: '+100 XP!' },
      { id: 'p7', label: 'MATRICA CSOMAG', sliceCount: 1, hasStockLimit: true, stock: 10, initialStock: 10, bgColor: '#3b82f6', textColor: '#ffffff', winTitle: 'MATRICACSOMAGOT NYERTÉL!' },
      { id: 'p8', label: 'NO LUCK', sliceCount: 1, hasStockLimit: false, stock: 999, initialStock: 999, bgColor: '#0a1f12', textColor: '#f7f5f0', winTitle: 'BETTER LUCK NEXT TIME!' },
    ],
  },
];

export const DEFAULT_CONFIG: WheelConfig = {
  prizes: DEFAULT_PRIZES,
  layoutMode: 'interleaved',
  oneTimeRig: true,
  fallbackLabel: '+300 XP (ELFOGYOTT)',
  fallbackBgColor: '#efece4',
  fallbackTextColor: '#2a3a2f',
};

/**
 * Distributes prizes evenly across wheel slots so identical items alternate nicely.
 */
export function buildWheelSlices(config: WheelConfig): GeneratedSlice[] {
  const { prizes, layoutMode, fallbackLabel, fallbackBgColor, fallbackTextColor } = config;

  const validPrizes = prizes.filter((p) => p.sliceCount > 0);
  if (validPrizes.length === 0) return [];

  const totalSlices = validPrizes.reduce((sum, p) => sum + p.sliceCount, 0);

  let orderedPrizeIds: string[] = [];

  if (layoutMode === 'grouped') {
    // Slices in simple sequential order
    for (const p of validPrizes) {
      for (let i = 0; i < p.sliceCount; i++) {
        orderedPrizeIds.push(p.id);
      }
    }
  } else if (layoutMode === 'shuffled') {
    const list: string[] = [];
    for (const p of validPrizes) {
      for (let i = 0; i < p.sliceCount; i++) {
        list.push(p.id);
      }
    }
    // Deterministic or standard shuffle
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    orderedPrizeIds = list;
  } else {
    // Interleaved / Evenly distributed
    const slots: (string | null)[] = new Array(totalSlices).fill(null);
    const sorted = [...validPrizes].sort((a, b) => b.sliceCount - a.sliceCount);

    for (const prize of sorted) {
      const count = prize.sliceCount;
      const step = totalSlices / count;

      // Find offset with minimal collisions
      let bestOffset = 0;
      let minCollisions = Infinity;

      for (let offset = 0; offset < totalSlices; offset++) {
        let collisions = 0;
        for (let i = 0; i < count; i++) {
          const target = Math.floor((offset + i * step) % totalSlices);
          if (slots[target] !== null) collisions++;
        }
        if (collisions < minCollisions) {
          minCollisions = collisions;
          bestOffset = offset;
          if (collisions === 0) break;
        }
      }

      // Fill slots
      for (let i = 0; i < count; i++) {
        let target = Math.floor((bestOffset + i * step) % totalSlices);
        if (slots[target] !== null) {
          // Find nearest empty
          let found = -1;
          for (let d = 1; d < totalSlices; d++) {
            const r = (target + d) % totalSlices;
            if (slots[r] === null) {
              found = r;
              break;
            }
            const l = (target - d + totalSlices) % totalSlices;
            if (slots[l] === null) {
              found = l;
              break;
            }
          }
          target = found >= 0 ? found : target;
        }
        slots[target] = prize.id;
      }
    }

    orderedPrizeIds = slots.map((id) => id ?? sorted[0].id);
  }

  const prizeMap = new Map(validPrizes.map((p) => [p.id, p]));

  return orderedPrizeIds.map((prizeId, index) => {
    const prize = prizeMap.get(prizeId)!;
    const isOutOfStock = prize.hasStockLimit && prize.stock <= 0;

    if (isOutOfStock) {
      return {
        index,
        prizeId: prize.id,
        option: fallbackLabel,
        style: {
          backgroundColor: fallbackBgColor,
          textColor: fallbackTextColor,
          fontSize: 13,
          fontWeight: 700,
        },
        isFallback: true,
      };
    }

    return {
      index,
      prizeId: prize.id,
      option: prize.label,
      style: {
        backgroundColor: prize.bgColor,
        textColor: prize.textColor,
        fontSize: prize.label.length > 14 ? 12 : 14,
        fontWeight: 700,
      },
      isFallback: false,
    };
  });
}
