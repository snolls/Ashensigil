import type { BuildVariantData, GameLanguage, ResolvedGearItem } from '../types/maxroll';

// Exact Diablo IV in-game Loot Filter wire constants (Protobuf + Base64)
const VISIBILITY = {
  SHOW: 0,
  HIDE_LABEL: 1,
  RECOLOR: 2,
  HIDE_ALL: 3,
} as const;

const RARITY = {
  COMMON: 1,
  MAGIC: 2,
  RARE: 4,
  LEGENDARY: 8,
  UNIQUE: 16,
  MYTHIC: 32,
  SET: 64,
} as const;

const COND = {
  ITEM_POWER: 0,
  RARITY: 1,
  ITEM_QUALITY: 2,
  CODEX: 3,
  GREATER_AFFIX: 4,
  ITEM_TYPES: 5,
  AFFIXES: 6,
  OPTIONAL_AFFIXES: 7,
  UNIQUES: 8,
  TALISMAN_SETS: 9,
} as const;

const QUALITY_NONE = 1;
const MAX_RULES = 25;
const MAX_AFFIXES_PER_RULE = 15;

// Distinct high-contrast colors requested for 4-stat vs 3-stat matches
export const COLOR_4_STATS = '#FF0000';
export const COLOR_3_STATS = '#FF00CA';

// Official Diablo IV Client ItemType SNO IDs
const SLOT_DEFAULT_ITEM_TYPE: Record<string, number> = {
  '4': 446830,  // Helm
  '5': 446829,  // Chest
  '13': 446833, // Gloves
  '14': 446831, // Pants
  '15': 446832, // Boots
  '18': 446837, // Amulet
  '16': 446836, // Ring
  '17': 446836, // Ring
};

const WEAPON_NAME_TO_ITEM_TYPE: [RegExp, number][] = [
  [/espada de dos manos|2h[\s-]*sword|two-handed sword/i, 446799],
  [/maza de dos manos|2h[\s-]*mace|two-handed mace/i, 446788],
  [/hacha de dos manos|2h[\s-]*axe|two-handed axe/i, 446802],
  [/guada[nñ]a de dos manos|2h[\s-]*scythe|two-handed scythe/i, 446805],
  [/bast[oó]n recortado|quarterstaff/i, 1495597],
  [/arma de asta|polearm/i, 446813],
  [/ballesta|crossbow/i, 446825],
  [/arco|bow/i, 446823],
  [/bast[oó]n|staff/i, 446803],
  [/daga|dagger/i, 446809],
  [/foco|focus|grimoire|grimorio|book|libro/i, 446826],
  [/vara|wand/i, 446819],
  [/espada|sword/i, 446796],
  [/escudo|shield/i, 446834],
  [/maza|mace/i, 446778],
  [/hacha|axe/i, 446801],
  [/guada[nñ]a|scythe/i, 446804],
  [/t[oó]tem|totem/i, 446827],
  [/guja|glaive/i, 1462897],
  [/mangual|flail/i, 2312856],
];

interface FilterCondition {
  type: number;
  ids?: number[];
  mask?: number;
  value?: number;
  count?: number;
}

interface FilterRule {
  name: string;
  visibility: number;
  colorHex: string;
  enabled: boolean;
  conditions: FilterCondition[];
}

export interface GeneratedLootFilterRuleSummary {
  name: string;
  colorHex: string;
  enabled: boolean;
  visibility: 'recolor' | 'hide';
  affixCount?: number;
  minCount?: number;
}

export interface GeneratedLootFilterResult {
  code: string;
  filterName: string;
  rulesCount: number;
  maxRules: number;
  rules: GeneratedLootFilterRuleSummary[];
}

// ---------- Minimal Protobuf Wire Encoder ----------

function encodeVarint(value: number): Uint8Array {
  const bytes: number[] = [];
  let v = Math.max(0, Math.floor(value));
  do {
    let b = v % 128;
    v = Math.floor(v / 128);
    if (v > 0) b |= 0x80;
    bytes.push(b);
  } while (v > 0);
  return Uint8Array.from(bytes);
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const len = arrays.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(len);
  let pos = 0;
  for (const a of arrays) {
    out.set(a, pos);
    pos += a.length;
  }
  return out;
}

function fVarint(num: number, v: number): Uint8Array {
  return concatBytes(encodeVarint(num * 8), encodeVarint(v));
}

function fFixed32(num: number, v: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, v >>> 0, true);
  return concatBytes(encodeVarint(num * 8 + 5), b);
}

function fBytes(num: number, bytes: Uint8Array): Uint8Array {
  return concatBytes(encodeVarint(num * 8 + 2), encodeVarint(bytes.length), bytes);
}

function fString(num: number, s: string): Uint8Array {
  return fBytes(num, new TextEncoder().encode(s));
}

function hexToArgbUint32(hex: string): number {
  const clean = hex.replace(/^#/, '').trim();
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  // 0xAARRGGBB (little-endian fixed32 wire order matches verified D4 exports)
  return ((255 << 24) | (r << 16) | (g << 8) | b) >>> 0;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function encodeCondition(c: FilterCondition): Uint8Array {
  let out = fVarint(1, c.type);
  if (c.ids && c.ids.length > 0) {
    for (const id of c.ids) {
      out = concatBytes(out, fFixed32(2, id));
    }
  }
  let f4 = 0;
  if (c.type === COND.RARITY) f4 = c.mask || 0;
  else if (c.type === COND.ITEM_QUALITY) f4 = c.value || 0;
  else if (c.type === COND.AFFIXES || c.type === COND.OPTIONAL_AFFIXES) f4 = c.count || 0;
  if (f4) out = concatBytes(out, fVarint(4, f4));
  return out;
}

function encodeRule(r: FilterRule): Uint8Array {
  let out: Uint8Array = new Uint8Array(0);
  if (r.name) out = concatBytes(out, fString(1, r.name));
  out = concatBytes(out, fVarint(2, r.visibility), fFixed32(3, hexToArgbUint32(r.colorHex)));
  for (const c of r.conditions) {
    out = concatBytes(out, fBytes(4, encodeCondition(c)));
  }
  out = concatBytes(out, fVarint(5, r.enabled ? 1 : 0));
  return out;
}

function encodeFilter(name: string, rules: FilterRule[]): string {
  let out: Uint8Array = new Uint8Array(0);
  for (const r of rules) {
    out = concatBytes(out, fBytes(1, encodeRule(r)));
  }
  if (name) out = concatBytes(out, fString(2, name));
  // Standard D4 filter header fields (3 = 1, 4 = 1)
  out = concatBytes(out, fVarint(3, 1), fVarint(4, 1));
  return bytesToBase64(out);
}

function resolveItemTypeId(item: ResolvedGearItem): number | null {
  if (SLOT_DEFAULT_ITEM_TYPE[item.slotId]) {
    return SLOT_DEFAULT_ITEM_TYPE[item.slotId];
  }
  const probe = `${item.baseType || ''} ${item.name || ''} ${item.slotName || ''}`;
  for (const [re, id] of WEAPON_NAME_TO_ITEM_TYPE) {
    if (re.test(probe)) return id;
  }
  return null;
}

function collectBaseAffixIds(items: ResolvedGearItem[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  // Strictly ONLY base stats (explicits + backupExplicits); NEVER aspects, tempered, or horadric!
  for (const item of items) {
    for (const af of [...(item.explicits || []), ...(item.backupExplicits || [])]) {
      if (typeof af?.nid === 'number' && af.nid > 0 && !seen.has(af.nid)) {
        seen.add(af.nid);
        out.push(af.nid);
        if (out.length >= MAX_AFFIXES_PER_RULE) return out;
      }
    }
  }
  return out;
}

/**
 * Generates an official Diablo IV in-game Loot Filter Base64 import code
 * directly from a build variant's per-slot base stat priorities.
 */
export function generateBuildLootFilter(
  buildTitle: string,
  variant: BuildVariantData,
  lang: GameLanguage
): GeneratedLootFilterResult {
  const shortTitle = buildTitle
    .replace(/^Gu[ií]a\s+(?:Endgame|de\s+Leveo|Leveling)\s*[·:\-–]?\s*/i, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .trim();
  const filterName = `SC · ${shortTitle || 'Build'} (${variant.name})`.slice(0, 60);

  const rules: FilterRule[] = [];
  const summary: GeneratedLootFilterRuleSummary[] = [];

  // Reserve 2 slots at the bottom for the 2 optional disabled hide rules (max 23 slot rules)
  const MAX_SLOT_RULES = MAX_RULES - 2;

  const pushSlotPair = (label: string, itemTypeId: number | null, affixIds: number[]) => {
    if (!itemTypeId || affixIds.length < 3) return;

    // 4-stat match first (top priority, #FF0000)
    if (affixIds.length >= 4 && rules.length < MAX_SLOT_RULES) {
      const rName = `${label} (4/4 stats)`;
      rules.push({
        name: rName,
        visibility: VISIBILITY.RECOLOR,
        colorHex: COLOR_4_STATS,
        enabled: true,
        conditions: [
          { type: COND.ITEM_TYPES, ids: [itemTypeId] },
          { type: COND.AFFIXES, ids: affixIds, count: 4 },
        ],
      });
      summary.push({
        name: rName,
        colorHex: COLOR_4_STATS,
        enabled: true,
        visibility: 'recolor',
        affixCount: affixIds.length,
        minCount: 4,
      });
    }

    // 3-stat match second (#FF00CA)
    if (affixIds.length >= 3 && rules.length < MAX_SLOT_RULES) {
      const rName = `${label} (3+ stats)`;
      rules.push({
        name: rName,
        visibility: VISIBILITY.RECOLOR,
        colorHex: COLOR_3_STATS,
        enabled: true,
        conditions: [
          { type: COND.ITEM_TYPES, ids: [itemTypeId] },
          { type: COND.AFFIXES, ids: affixIds, count: 3 },
        ],
      });
      summary.push({
        name: rName,
        colorHex: COLOR_3_STATS,
        enabled: true,
        visibility: 'recolor',
        affixCount: affixIds.length,
        minCount: 3,
      });
    }
  };

  const gear = variant.gear || [];
  const rings = gear.filter((g) => g.slotId === '16' || g.slotId === '17');
  let ringsMerged = false;

  for (const g of gear) {
    if ((g.slotId === '16' || g.slotId === '17') && rings.length === 2) {
      if (ringsMerged) continue;
      ringsMerged = true;
      const ringAffixes = collectBaseAffixIds(rings);
      pushSlotPair(lang === 'eses' ? 'Anillos' : 'Rings', 446836, ringAffixes);
      continue;
    }

    const itemTypeId = resolveItemTypeId(g);
    const affixIds = collectBaseAffixIds([g]);
    pushSlotPair(g.slotName, itemTypeId, affixIds);
  }

  // Optional Hide Rule 1 (disabled by default): Hide everything EXCEPT Legendary, Unique, Mythic, Talisman Sets
  const hideTrashName =
    lang === 'eses'
      ? 'Ocultar todo menos Leg/Único/Mítico/Set'
      : 'Hide all except Leg/Unique/Mythic/Set';
  rules.push({
    name: hideTrashName,
    visibility: VISIBILITY.HIDE_ALL,
    colorHex: '#FF0000',
    enabled: false,
    conditions: [
      { type: COND.RARITY, mask: RARITY.COMMON | RARITY.MAGIC | RARITY.RARE },
    ],
  });
  summary.push({
    name: hideTrashName,
    colorHex: '#FF0000',
    enabled: false,
    visibility: 'hide',
  });

  // Optional Hide Rule 2 (disabled by default): Only show Ancestrals (keeps Mythics & Talisman Sets)
  const hideNonAncName =
    lang === 'eses'
      ? 'Solo Ancestrales (ocultar no ancestrales)'
      : 'Ancestrals only (hide non-ancestrals)';
  rules.push({
    name: hideNonAncName,
    visibility: VISIBILITY.HIDE_ALL,
    colorHex: '#FF0000',
    enabled: false,
    conditions: [
      {
        type: COND.RARITY,
        mask: RARITY.COMMON | RARITY.MAGIC | RARITY.RARE | RARITY.LEGENDARY | RARITY.UNIQUE,
      },
      { type: COND.ITEM_QUALITY, value: QUALITY_NONE },
    ],
  });
  summary.push({
    name: hideNonAncName,
    colorHex: '#FF0000',
    enabled: false,
    visibility: 'hide',
  });

  const code = encodeFilter(filterName, rules);
  return {
    code,
    filterName,
    rulesCount: rules.length,
    maxRules: MAX_RULES,
    rules: summary,
  };
}
