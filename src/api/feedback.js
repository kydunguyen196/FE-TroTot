// src/api/feedback.js
import { request } from "./http";

export function normalizeFeedback(f) {
  if (!f) return null;

  return {
    feedbackId:
      f.FeedbackId ?? f.feedbackId ?? f.feedbackID ?? f.FeedbackID,
    roomId:
      f.RoomId ?? f.roomId ?? f.roomID ?? f.RoomID,
    accountId:
      f.AccountId ??
      f.accountId ??
      f.accountID ??
      f.AccountID ??
      f.userId ?? // fallback nếu BE dùng userId
      f.UserId,
    accountName:
      f.AccountName ?? f.accountName ?? f.fullName ?? f.FullName ?? "",
    rate: f.Rate ?? f.rate ?? 0,
    description: f.Description ?? f.description ?? "",
    createAt: f.CreateAt ?? f.createAt ?? null,
    updateAt: f.UpdateAt ?? f.updateAt ?? null,
  };
}

/* ===================== PUBLIC ===================== */
// GET /api/Feedbacks/Public/GetRoomFeedbacks/{roomId}
export async function publicGetRoomFeedbacks(roomId) {
  const raw = await request(
    `/api/Feedbacks/Public/GetRoomFeedbacks/${roomId}`,
    { auth: false }
  );
  return Array.isArray(raw) ? raw.map(normalizeFeedback) : [];
}

/* ===================== TENANT CRUD ===================== */
// POST /api/Feedbacks/Tenant/CreateFeedback
export async function tenantCreateFeedback(dto) {
  const raw = await request("/api/Feedbacks/Tenant/CreateFeedback", {
    method: "POST",
    body: {
      RoomId: dto.roomId,
      Rate: dto.rate,
      Description: dto.description,
    },
    auth: true,
  });
  return normalizeFeedback(raw);
}

// PUT /api/Feedbacks/Tenant/UpdateFeedback/{id}
export async function tenantUpdateFeedback(id, dto) {
  const raw = await request(`/api/Feedbacks/Tenant/UpdateFeedback/${id}`, {
    method: "PUT",
    body: {
      Rate: dto.rate,
      Description: dto.description,
    },
    auth: true,
  });
  return raw;
}

// DELETE /api/Feedbacks/Tenant/DeleteFeedback/{id}
export async function tenantDeleteFeedback(id) {
  return await request(`/api/Feedbacks/Tenant/DeleteFeedback/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

/* ================== LIST APIs ================== */
// GET /api/Feedbacks/Tenant/GetMyFeedbacks
export async function tenantGetMyFeedbacks() {
  const raw = await request("/api/Feedbacks/Tenant/GetMyFeedbacks", {
    auth: true,
  });
  return Array.isArray(raw) ? raw.map(normalizeFeedback) : [];
}

// GET /api/Feedbacks/Landlord/GetRoomFeedbacks
export async function landlordGetRoomFeedbacks() {
  const raw = await request("/api/Feedbacks/Landlord/GetRoomFeedbacks", {
    auth: true,
  });
  return Array.isArray(raw) ? raw.map(normalizeFeedback) : [];
}

// GET /api/Feedbacks/Admin/GetAllFeedbacks
export async function adminGetAllFeedbacks() {
  const raw = await request("/api/Feedbacks/Admin/GetAllFeedbacks", {
    auth: true,
  });
  return Array.isArray(raw) ? raw.map(normalizeFeedback) : [];
}
