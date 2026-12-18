export async function requestReset(email, token) {
  if (!token) throw new Error("Reset token required");
  const resetLink = `https://accounts.example.com/reset?token=${encodeURIComponent(token)}`;
  return { email, resetLink };
}
