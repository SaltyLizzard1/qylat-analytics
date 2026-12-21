/*
 * Status colours for the dark panel #1B2533. Each is a light step of the
 * familiar green, amber and red, because on a dark surface a status needs
 * lightness to separate it from the mid-lightness identity hues.
 *
 * Checked with the dataviz validator on 2026-12-21 against all six identity
 * hues with --pairs all: the closest identity pair is 15.7 (red against the
 * YouTube orange), at or above the normal-vision floor of 15. Text contrast on
 * a panel: green 8.7, amber 9.1, red 7.9 to 1. Green is a lighter step of the
 * brief's #6ABF9C, which sat 13.1 from the identity teal.
 *
 * The background is a wash of the same colour, so a badge never introduces a
 * new hue.
 */
export const severityGood = {
  color: '#7DD3AC',
  background: 'rgba(125, 211, 172, 0.12)',
  border: '1px solid #7DD3AC',
} as const;

export const severityWarning = {
  color: '#EBC255',
  background: 'rgba(235, 194, 85, 0.12)',
  border: '1px solid #EBC255',
} as const;

export const severityBad = {
  color: '#FFA0A0',
  background: 'rgba(255, 160, 160, 0.12)',
  border: '1px solid #FFA0A0',
} as const;
