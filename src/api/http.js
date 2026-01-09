// src/api/http.js

// Lấy API base URL. Khi chạy trên Vite dev server (localhost:5173), luôn dùng proxy (để rỗng)
// giúp tránh lỗi chứng chỉ tự ký khi gọi trực tiếp BE https://localhost:5001
const isViteDev =
  typeof window !== "undefined" &&
  window.location &&
  /localhost:5173$/.test(window.location.host);

const API_BASE = isViteDev
  ? ""
  : (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

// Track 404 warnings để chỉ log 1 lần cho mỗi endpoint
const logged404Endpoints = new Set();

export async function request(
  path,
  {
    method = "GET",
    body,
    auth = true,
    credentials,
    noBody = false, // ✅ NEW: ép không gửi body + không set Content-Type
  } = {}
) {
  const url = `${API_BASE}${path.startsWith("/") ? "" : "/"}${path}`;

  // Phát hiện FormData để không set Content-Type và không stringify
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const headers = {};

  // ✅ Nếu noBody: KHÔNG set Content-Type
  if (!noBody && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  // Có thể thêm Accept để server trả JSON khi có
  headers["Accept"] = "application/json, text/plain;q=0.9,*/*;q=0.8";

  if (auth) {
    try {
      const { token } = JSON.parse(localStorage.getItem("auth") || "{}");
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
      /* ignore */
    }
  }

  try {
    const res = await fetch(url, {
      method,
      headers,

      // ✅ noBody => không gửi body (tránh 400 do ApiController)
      body: noBody
        ? undefined
        : isFormData
          ? body
          : body !== undefined && body !== null
            ? JSON.stringify(body)
            : undefined,

      // Nếu BE cần cookie/session, bật dòng dưới:
      // credentials: credentials ?? "include",
    });

    // Có thể trả JSON hoặc text
    const ct = res.headers.get("content-type") || "";
    const rawText = await res.text();
    let data;
    try {
      data = ct.includes("application/json")
        ? JSON.parse(rawText || "null")
        : rawText;
    } catch {
      data = rawText;
    }

    if (!res.ok) {
      const msg =
        data?.message ||
        data?.title ||
        data?.error ||
        `${res.status} ${res.statusText}`;

      // Chỉ log chi tiết cho lỗi không phải 404/405
      if (res.status === 404 || res.status === 405) {
        const endpointKey = `${method} ${url}`;
        if (!logged404Endpoints.has(endpointKey)) {
          logged404Endpoints.add(endpointKey);
          const statusText =
            res.status === 404 ? "endpoint may not exist" : "method not allowed";
          console.warn(
            `[API] ${endpointKey} - ${res.status} (${statusText})`
          );
        }
      } else {
        console.error(`[API Error] ${method} ${url}:`, {
          status: res.status,
          message: msg,
          data,
        });
      }

      const err = new Error(msg);
      err.status = res.status;
      err.body = data;
      throw err;
    }

    return data;
  } catch (error) {
    if (error.status) throw error;

    console.error(`[API Network Error] ${method} ${url}:`, error);
    const err = new Error(
      "Không thể kết nối đến server. Vui lòng kiểm tra backend có đang chạy không."
    );
    err.status = 0;
    err.originalError = error;
    throw err;
  }
}
