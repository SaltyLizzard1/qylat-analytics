/*
 * Status colours for the dark panel #141D2A.
 *
 * Checked with the dataviz validator on 2026-12-21 against all six identity
 * hues with --pairs all: every pair is at or above the normal-vision floor of
 * 15. Text contrast on a panel: green 8.7, amber 10, red 8.7 to 1. Green is the
 * brief's positive colour #54CEA1.
 *
 * The background is a wash of the same colour, so a badge never introduces a
 * new hue.
 */
export const severityGood = {
  color: '#54CEA1',
  background: 'rgba(84, 206, 161, 0.12)',
  border: '1px solid #54CEA1',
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
