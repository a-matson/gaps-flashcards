export const getProficiencyLabel = (percentage: number) => {
  if (percentage < 15) return "Novice";
  if (percentage < 30) return "Fundamental";
  if (percentage < 45) return "Intermediate";
  if (percentage < 60) return "Upper Intermediate";
  if (percentage < 75) return "Advanced";
  if (percentage < 90) return "Proficient";
  return "Bleeding Edge";
};
