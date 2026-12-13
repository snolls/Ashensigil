/**
 * Spatial 1-or-2 tooltip clusterer for ML Kit OCR bounding boxes from mobile TV/monitor photos.
 * Automatically separates Compare Mode side-by-side tooltips (Equipped vs Bag/Stash) even on
 * slightly angled console TV photos, and ensures primary = NEW item, secondary = EQUIPPED item.
 */

export interface OcrPositionedLine {
  text: string;
  x: number; // normalized 0..1 left edge
  y: number; // normalized 0..1 top edge
  width: number; // normalized 0..1
  height: number; // normalized 0..1
}

export interface ClusteredTooltipOcr {
  primaryLines: string[];
  secondaryLines?: string[];
  primaryBox?: { x: number; y: number; width: number; height: number };
  secondaryBox?: { x: number; y: number; width: number; height: number };
}

function isTooltipTextGroup(lines: string[]): boolean {
  const joined = lines.join(' ').toLowerCase();
  return /(?:poder\s*de\s*objeto|item\s*power|equipado|equipped|legendari|legendary|unic[oa]|unique|mitic[oa]|mythic|armadura|armor|\bdps\b|templados|tempers|requiere\s*nivel|requires?\s*level)/i.test(
    joined
  );
}

function isEquippedGroup(lines: string[]): boolean {
  const head = lines.slice(0, 5).join(' ').toLowerCase();
  return /\bequi\s*pado\b|\bequip\s*ped\b/.test(head);
}

function computeGroupBox(items: OcrPositionedLine[]): { x: number; y: number; width: number; height: number } {
  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;
  for (const it of items) {
    minX = Math.min(minX, it.x);
    minY = Math.min(minY, it.y);
    maxX = Math.max(maxX, it.x + it.width);
    maxY = Math.max(maxY, it.y + it.height);
  }
  const padX = 0.025;
  const padY = 0.025;
  const x = Math.max(0, minX - padX);
  const y = Math.max(0, minY - padY);
  const width = Math.min(1 - x, maxX - minX + padX * 2);
  const height = Math.min(1 - y, maxY - minY + padY * 2);
  return { x, y, width, height };
}

function sortLinesTopToBottom(items: OcrPositionedLine[]): string[] {
  return [...items]
    .sort((a, b) => {
      if (Math.abs(a.y - b.y) > Math.max(a.height, b.height, 0.012) * 0.55) {
        return a.y - b.y;
      }
      return a.x - b.x;
    })
    .map((l) => l.text.trim())
    .filter((t) => t.length > 0);
}

/**
 * Given OCR lines with normalized bounding boxes, detects whether the photo contains
 * 1 tooltip or 2 side-by-side Compare Mode tooltips and splits them cleanly.
 */
export function clusterOcrLinesIntoTooltips(
  rawLines: OcrPositionedLine[],
  forceSingle = false
): ClusteredTooltipOcr {
  const lines = rawLines.filter((l) => l.text && l.text.trim().length > 0);
  if (lines.length === 0) {
    return { primaryLines: [] };
  }

  if (forceSingle || lines.length < 8) {
    return {
      primaryLines: sortLinesTopToBottom(lines),
      primaryBox: computeGroupBox(lines),
    };
  }

  // Find the strongest vertical empty gutter (valley in horizontal x-occupancy) between 25%..75% of the photo width
  const bins = 40;
  const occupancy = new Float32Array(bins);
  for (const l of lines) {
    // Ignore ultra-wide noise lines spanning >55% width
    if (l.width > 0.55) continue;
    const b0 = Math.max(0, Math.floor(l.x * bins));
    const b1 = Math.min(bins - 1, Math.floor((l.x + l.width) * bins));
    for (let b = b0; b <= b1; b++) {
      occupancy[b] += 1;
    }
  }

  let bestSplitBin = -1;
  let bestSplitScore = -1;
  for (let b = Math.floor(bins * 0.28); b <= Math.floor(bins * 0.72); b++) {
    // Require a clear valley (0 or at most 1 stray line crossing the gutter)
    if (occupancy[b] > 1) continue;
    let leftMass = 0;
    let rightMass = 0;
    for (let i = 0; i < b; i++) leftMass += occupancy[i];
    for (let i = b + 1; i < bins; i++) rightMass += occupancy[i];
    if (leftMass < 12 || rightMass < 12) continue;
    const balance = Math.min(leftMass, rightMass) / Math.max(leftMass, rightMass);
    const valleyQuality = occupancy[b] === 0 ? 1.5 : 1.0;
    const sc = balance * valleyQuality;
    if (sc > bestSplitScore) {
      bestSplitScore = sc;
      bestSplitBin = b;
    }
  }

  if (bestSplitBin >= 0) {
    const splitX = (bestSplitBin + 0.5) / bins;
    const leftGroup: OcrPositionedLine[] = [];
    const rightGroup: OcrPositionedLine[] = [];
    for (const l of lines) {
      const cx = l.x + l.width * 0.5;
      if (cx < splitX) leftGroup.push(l);
      else rightGroup.push(l);
    }

    const leftTexts = sortLinesTopToBottom(leftGroup);
    const rightTexts = sortLinesTopToBottom(rightGroup);

    if (
      leftTexts.length >= 4 &&
      rightTexts.length >= 4 &&
      isTooltipTextGroup(leftTexts) &&
      isTooltipTextGroup(rightTexts)
    ) {
      const leftEq = isEquippedGroup(leftTexts);
      const rightEq = isEquippedGroup(rightTexts);

      // Convention: primary = NEW item (Bag/Stash), secondary = EQUIPPED item
      if (leftEq && !rightEq) {
        return {
          primaryLines: rightTexts,
          secondaryLines: leftTexts,
          primaryBox: computeGroupBox(rightGroup),
          secondaryBox: computeGroupBox(leftGroup),
        };
      }
      if (rightEq && !leftEq) {
        return {
          primaryLines: leftTexts,
          secondaryLines: rightTexts,
          primaryBox: computeGroupBox(leftGroup),
          secondaryBox: computeGroupBox(rightGroup),
        };
      }
      // If neither explicitly had "EQUIPADO" read, default right = primary, left = secondary (matches Inventory compare)
      return {
        primaryLines: rightTexts,
        secondaryLines: leftTexts,
        primaryBox: computeGroupBox(rightGroup),
        secondaryBox: computeGroupBox(leftGroup),
      };
    }
  }

  return {
    primaryLines: sortLinesTopToBottom(lines),
    primaryBox: computeGroupBox(lines),
  };
}
