// src/api/room.js
import { request } from "./http";

/* ================= Utils ================= */
function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

/* ================= Normalizer ================= */
function normalizeRoom(d) {
  if (!d) return null;

  const amenities = Array.isArray(d.Amenities)
    ? d.Amenities.map((a) => ({
        amenityId: a.AmenityId,
        amenityName: a.AmenityName,
      }))
    : [];

  const images = Array.isArray(d.Images)
    ? d.Images.map((img) => ({
        imageId: img.ImageId,
        publicId: img.PublicId,
        imageUrl: img.ImageUrl,
      }))
    : [];

  return {
    roomId: d.RoomId,
    propertyId: d.PropertyId,
    propertyName: d.PropertyName || "",
    roomName: d.RoomName,
    price: d.Price,
    area: d.Area,
    description: d.Description || "",
    isActive: !!d.IsActive,
    isRent: !!d.IsRent,
    createAt: d.CreateAt || null,
    updateAt: d.UpdateAt || null,
    amenities,
    images,
  };
}

/* ================= APIs ================= */

// GET: /api/ManageRoom/GetAllRoomByProperty/{propertyId}
// BE trả object paging: { currentPage, pageSize, totalItems, totalPages, data:[...] }
export async function listRoomsByProperty(propertyId, params = {}) {
  try {
    const qs = new URLSearchParams();

    // paging
    if (params.page) qs.set("page", String(params.page));
    if (params.pageSize) qs.set("pageSize", String(params.pageSize));

    // filters
    if (params.keyword) qs.set("keyword", params.keyword);
    if (params.isActive !== undefined && params.isActive !== null)
      qs.set("isActive", String(params.isActive));
    if (params.isRent !== undefined && params.isRent !== null)
      qs.set("isRent", String(params.isRent));

    if (params.minPrice !== undefined && params.minPrice !== null)
      qs.set("minPrice", String(params.minPrice));
    if (params.maxPrice !== undefined && params.maxPrice !== null)
      qs.set("maxPrice", String(params.maxPrice));

    if (params.minArea !== undefined && params.minArea !== null)
      qs.set("minArea", String(params.minArea));
    if (params.maxArea !== undefined && params.maxArea !== null)
      qs.set("maxArea", String(params.maxArea));

    if (Array.isArray(params.amenityIds) && params.amenityIds.length) {
      params.amenityIds.forEach((id) => qs.append("amenityIds", String(id)));
    }

    const raw = await request(
      `/api/ManageRoom/GetAllRoomByProperty/${propertyId}?${qs.toString()}`,
      { auth: true }
    );

    const items = Array.isArray(raw?.data) ? raw.data : [];
    return {
      currentPage: raw?.currentPage ?? params.page ?? 1,
      pageSize: raw?.pageSize ?? params.pageSize ?? items.length,
      totalItems: raw?.totalItems ?? items.length,
      totalPages: raw?.totalPages ?? 1,
      data: items.map(normalizeRoom),
    };
  } catch (e) {
    // Nếu BE trả 404 khi không có phòng, FE hiểu là list rỗng
    if (e.status === 404) {
      return {
        currentPage: params.page ?? 1,
        pageSize: params.pageSize ?? 10,
        totalItems: 0,
        totalPages: 0,
        data: [],
        message: e?.body?.message, // giữ message BE nếu cần show
      };
    }
    throw e;
  }
}

// GET: /api/ManageRoom/GetRoomById/{id}
export async function getRoomById(id) {
  const raw = await request(`/api/ManageRoom/GetRoomById/${id}`, {
    auth: true,
  });
  return normalizeRoom(raw);
}

// POST: /api/ManageRoom/CreateRoom
export async function createRoom(payload) {
  const fd = new FormData();

  fd.append("PropertyId", String(payload.PropertyId));
  fd.append("RoomName", payload.RoomName ?? "");
  fd.append("Price", String(payload.Price ?? ""));
  fd.append("Area", String(payload.Area ?? ""));

  // ✅ FIX: luôn strip HTML trước khi gửi BE
  const plainDesc = stripHtml(payload.Description ?? "");
  fd.append("Description", plainDesc);

  if (Array.isArray(payload.AmenityIds)) {
    payload.AmenityIds.forEach((id) => fd.append("AmenityIds", String(id)));
  }

  if (Array.isArray(payload.Images)) {
    payload.Images.forEach((file) =>
      fd.append("Images", file, file.name)
    );
  }

  return await request(`/api/ManageRoom/CreateRoom`, {
    method: "POST",
    body: fd,
    auth: true,
  });
}

// PUT: /api/ManageRoom/UpdateRoom/{id}
export async function updateRoom(id, payload) {
  const fd = new FormData();

  fd.append("RoomName", payload.RoomName ?? "");
  fd.append("Price", String(payload.Price ?? ""));
  fd.append("Area", String(payload.Area ?? ""));

  // ✅ FIX: strip HTML trước khi gửi BE
  const plainDesc = stripHtml(payload.Description ?? "");
  fd.append("Description", plainDesc);

  fd.append("IsActive", String(Boolean(payload.IsActive)));
  fd.append("IsRent", String(Boolean(payload.IsRent)));

  if (Array.isArray(payload.AmenityIds)) {
    payload.AmenityIds.forEach((aid) =>
      fd.append("AmenityIds", String(aid))
    );
  }

  if (Array.isArray(payload.Images)) {
    payload.Images.forEach((f) => fd.append("Images", f, f.name));
  }

  if (Array.isArray(payload.ImagesToDelete)) {
    payload.ImagesToDelete.forEach((pid) =>
      fd.append("ImagesToDelete", pid)
    );
  }

  return await request(`/api/ManageRoom/UpdateRoom/${id}`, {
    method: "PUT",
    body: fd,
    auth: true,
  });
}
