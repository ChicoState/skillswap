export async function apiSignup(username, password) {
  const res = await fetch("/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Signup failed");
  return data;
}

export async function apiLogin(username, password) {
  const res = await fetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Login failed");
  return data;
}

export async function apiLogout() {
  await fetch("/auth/logout", {
    method: "POST",
    credentials: "include"
  });
}

export async function apiMe() {
  const res = await fetch("/auth/me", {
    credentials: "include"
  });
  if (!res.ok) return null;
  return res.json();
}
