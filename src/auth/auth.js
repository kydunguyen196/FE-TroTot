export function getAuth() {
  try { return JSON.parse(localStorage.getItem("auth") || "{}"); }
  catch { return {}; }
}
export function setAuth(auth) { localStorage.setItem("auth", JSON.stringify(auth || {})); }
export function clearAuth() { localStorage.removeItem("auth"); }

export function decodeJwt(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64).split("").map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")
    );
    return JSON.parse(json);
  } catch { return null; }
}

export function isLoggedIn() {
  const { token } = getAuth();
  if (!token) return false;
  const p = decodeJwt(token);
  if (!p) return false;
  return typeof p.exp !== "number" || Date.now() < p.exp * 1000;
}

/** Lấy id từ JWT claim custom "AccountId" (backend của bạn trả claim này) */
export function getCurrentAccountId() {
  const { token, accountId } = getAuth();
  const p = token ? decodeJwt(token) : null;
  return Number(p?.AccountId || accountId);
}
