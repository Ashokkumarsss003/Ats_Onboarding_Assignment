/**
 * Rule-based resume match score (0-100). This is not an AI model:
 * up to 90 points for the share of the job's required skills the candidate has,
 * plus 1 point per year of experience (max 10).
 * Returns null when the job has no required skills to compare against.
 */
export function scoreResume(skills, requiredSkills, experienceYears) {
  if (!requiredSkills.length) return null;
  const have = new Set(skills.map((s) => s.toLowerCase()));
  const matched = requiredSkills.filter((s) => have.has(s.toLowerCase())).length;
  return Math.round((matched / requiredSkills.length) * 90) + Math.min(experienceYears, 10);
}
