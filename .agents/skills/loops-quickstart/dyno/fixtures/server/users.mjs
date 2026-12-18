const users = new Map();

export async function signup({ email, firstName }) {
  if (!email) throw new Error("Email required");
  const user = { email, firstName, planTier: "trial" };
  users.set(email, user);
  return user;
}
