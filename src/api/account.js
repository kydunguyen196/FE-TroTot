// src/api/account.js
import { request } from "./http";
import { getCurrentAccountId } from "../auth/auth";

const LOCAL_DRAFT = true;
const LS_DRAFT_KEY = "account_draft";

export function getAccountId() {
  return getCurrentAccountId();
}

/** Chuẩn hoá PascalCase -> camelCase cho FE (model chi tiết 1 account) */
function normalizeAccount(d) {
  if (!d) return null;
  return {
    accountId: d.AccountId,
    roleId: d.RoleId,
    firstName: d.FirstName || "",
    lastName: d.LastName || "",
    phoneNumber: d.PhoneNumber || "",
    email: d.Email || "",
    idnumber: d.Idnumber || "",
    birthDate: d.BirthDate ? String(d.BirthDate).substring(0, 10) : "",
    avatarUrl: d.AvatarUrl || "",
    status: d.Status,
  };
}

/** GET: /api/Accounts/{id} - Yêu cầu authentication */
export async function getAccountById(id) {
  const raw = await request(`/api/Accounts/${id}`, { auth: true });
  return normalizeAccount(raw);
}

/** PUT: /api/Accounts/{id}
 *  dto có thể là object (JSON) hoặc FormData (multipart)
 */
export async function updateAccount(id, dto) {
  try {
    const data = await request(`/api/Accounts/${id}`, {
      method: "PUT",
      body: dto,
      auth: true,
    });
    localStorage.removeItem(LS_DRAFT_KEY);
    return data;
  } catch (e) {
    if (LOCAL_DRAFT && (e.status === 401 || e.status === 403)) {
      localStorage.setItem(
        LS_DRAFT_KEY,
        JSON.stringify({ type: "profile", when: Date.now(), id, dtoType: typeof dto })
      );
      return { ok: true, draft: true };
    }
    throw e;
  }
}

/** PUT: /api/Accounts/ChangePassword/{id} */
export async function changePassword(id, dto) {
  try {
    return await request(`/api/Accounts/ChangePassword/${id}`, {
      method: "PUT",
      body: dto,
      auth: true,
    });
  } catch (e) {
    if (LOCAL_DRAFT && (e.status === 401 || e.status === 403)) {
      alert("Đổi mật khẩu bị chặn do claims (chưa đăng nhập).");
      return { ok: false, draftOnly: true };
    }
    throw e;
  }
}

/** POST: /api/Accounts/EmailChangeRequest  { NewEmail } */
export async function emailChangeRequest(newEmail) {
  try {
    return await request(`/api/Accounts/EmailChangeRequest`, {
      method: "POST",
      body: { NewEmail: newEmail },
      auth: true,
    });
  } catch (e) {
    if (LOCAL_DRAFT && (e.status === 401 || e.status === 403)) {
      alert("Gửi OTP bị chặn do claims (chưa đăng nhập).");
      return { ok: false, draftOnly: true };
    }
    throw e;
  }
}

/** POST: /api/Accounts/ChangeEmail  { OtpCode } */
export async function confirmChangeEmail(otpCode) {
  try {
    return await request(`/api/Accounts/ChangeEmail`, {
      method: "POST",
      body: { OtpCode: Number(otpCode) },
      auth: true,
    });
  } catch (e) {
    if (LOCAL_DRAFT && (e.status === 401 || e.status === 403)) {
      alert("Xác nhận OTP bị chặn do claims (chưa đăng nhập).");
      return { ok: false, draftOnly: true };
    }
    throw e;
  }
}

export function getLocalDraft() {
  try {
    return JSON.parse(localStorage.getItem(LS_DRAFT_KEY) || "null");
  } catch {
    return null;
  }
}

/* ========================= ADMIN APIs (List/Search) ========================= */

function normalizeAccountFull(d) {
  if (!d) return null;
  return {
    accountId: d.AccountId,
    firstName: d.FirstName || "",
    lastName: d.LastName || "",
    phoneNumber: d.PhoneNumber || "",
    email: d.Email || "",
    idnumber: d.Idnumber || "",
    birthDate: d.BirthDate ? String(d.BirthDate).substring(0, 10) : "",
    roleId: d.RoleId,
    roleName: d.Role?.RoleName || null,
    avatarUrl: d.AvatarUrl || "",
    status: d.Status,
    createAt: d.CreateAt || null,
    updateAt: d.UpdateAt || null,
  };
}

function normalizeAccountSearch(d) {
  if (!d) return null;
  return {
    accountId: d.AccountId,
    firstName: d.FirstName || "",
    lastName: d.LastName || "",
    email: d.Email || "",
    phoneNumber: d.PhoneNumber || "",
    idnumber: d.Idnumber || "",
    birthDate: d.BirthDate ? String(d.BirthDate).substring(0, 10) : "",
    roleName: d.Role || null,
    status: d.Status,
    createAt: d.CreateAt || null,
  };
}

export async function listAllAccounts() {
  const raw = await request(`/api/Accounts`, { auth: true });
  return Array.isArray(raw) ? raw.map(normalizeAccountFull) : [];
}

export async function searchAccounts({
  keyword,
  role,
  status,
  searchType = "all",
} = {}) {
  const params = new URLSearchParams();
  if (keyword) params.set("keyword", keyword);
  if (role !== undefined && role !== null && role !== "")
    params.set("role", String(role));
  if (status !== undefined && status !== null && status !== "")
    params.set("status", String(status));
  if (searchType) params.set("searchType", String(searchType));

  const raw = await request(`/api/Accounts/Search?${params.toString()}`, {
    auth: true,
  });
  return Array.isArray(raw) ? raw.map(normalizeAccountSearch) : [];
}

/* ========================= ADMIN APIs (Change Role) ========================= */

export async function changeAccountRole(accountId, newRoleId, currentRoleId) {
  if (typeof currentRoleId === "number" && currentRoleId === 1) {
    throw new Error("Không thể đổi role của tài khoản Admin.");
  }
  const next = Number(newRoleId);
  if (![2, 3].includes(next)) {
    throw new Error("Role mới chỉ được chọn Tenant(2) hoặc Landlord(3).");
  }
  return await request(`/api/Accounts/Admin/Manage/Role/${accountId}`, {
    method: "PUT",
    body: { RoleId: next },
    auth: true,
  });
}

/* ========================= ADMIN APIs (Change Status) ========================= */

export async function changeAccountStatus(accountId, newStatus) {
  const status = Number(newStatus);
  if (![0, 1, 2].includes(status)) {
    throw new Error(
      "Status phải là 0 (Unverified), 1 (Activated), hoặc 2 (Deactivated)."
    );
  }
  return await request(`/api/Accounts/Admin/Manage/Status/${accountId}`, {
    method: "PUT",
    body: { Status: status },
    auth: true,
  });
}

/* ========================= SELF: Tenant -> Landlord ========================= */
export async function changeRoleToLandlord() {
  return await request(`/api/Accounts/ChangeRoleToLandlord`, {
    method: "PUT",
    auth: true,
    body: {},
  });
}
