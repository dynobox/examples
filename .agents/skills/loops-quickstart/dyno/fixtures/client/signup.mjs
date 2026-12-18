export async function submitSignup(email, firstName) {
  const response = await fetch("/api/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, firstName }),
  });
  if (!response.ok) throw new Error("Signup failed");
  return response.json();
}
