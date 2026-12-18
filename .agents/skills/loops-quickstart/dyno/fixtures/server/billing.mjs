export async function changePlan(user, planTier) {
  if (!["trial", "pro", "team"].includes(planTier)) {
    throw new Error("Unknown plan");
  }
  user.planTier = planTier;
  return user;
}
