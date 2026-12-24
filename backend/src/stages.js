export const PIPELINE = [
  'APPLIED',
  'SCREENING',
  'TECHNICAL_INTERVIEW',
  'CULTURE_FIT',
  'OFFER_EXTENDED',
  'HIRED',
];
export const STAGES = [...PIPELINE, 'REJECTED'];

/** Stages a candidate can be moved to from their current one. */
export function allowedMoves(stage, rejectedFrom) {
  // A rejected candidate can only be reopened at the stage they were rejected from.
  if (stage === 'REJECTED') return [rejectedFrom ?? 'APPLIED'];
  const i = PIPELINE.indexOf(stage);
  return [PIPELINE[i - 1], PIPELINE[i + 1], 'REJECTED'].filter(Boolean);
}
