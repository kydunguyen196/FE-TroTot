// src/api/post.js
import { request } from "./http";

/* ------------ Helpers normalize ------------ */

/** loại bỏ thẻ HTML (từ ReactQuill) để hiển thị an toàn */
function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/** tạo snippet ngắn cho card/list */
function makeSnippet(htmlOrText, max = 220) {
  const t = stripHtml(htmlOrText);
  if (t.length <= max) return t;
  return t.slice(0, max).trim() + "…";
}

function normalizeRoom(r) {
  if (!r) return null;

  const imagesRaw = r.Images || r.RoomImages || r.images || [];
  const images = Array.isArray(imagesRaw)
    ? imagesRaw.map((img) => ({
        imageId: img.ImageId ?? img.imageId,
        publicId: img.PublicId ?? img.publicId ?? null,
        imageUrl: img.ImageUrl ?? img.imageUrl,
      }))
    : [];

  const amenitiesRaw = r.Amenities || r.amenities || [];
  const amenities = Array.isArray(amenitiesRaw)
    ? amenitiesRaw.map((a) => ({
        amenityId: a.AmenityId ?? a.amenityId,
        amenityName: a.AmenityName ?? a.amenityName,
      }))
    : [];

  return {
    roomId: r.RoomId ?? r.roomId,
    roomName: r.RoomName ?? r.roomName,
    price: r.Price ?? r.price ?? null,
    area: r.Area ?? r.area ?? null,
    description: r.Description || r.description || "",
    isActive: !!(r.IsActive ?? r.isActive),
    isRent: !!(r.IsRent ?? r.isRent),
    propertyId: r.PropertyId ?? r.propertyId,
    propertyName:
      r.PropertyName ||
      r.propertyName ||
      r.Property?.PropertyName ||
      r.property?.propertyName ||
      "",
    propertyStreet:
      r.PropertyStreet ||
      r.propertyStreet ||
      r.Property?.Street ||
      r.property?.street ||
      "",
    propertyPlusCode:
      r.PropertyPlusCode ||
      r.propertyPlusCode ||
      r.Property?.PlusCode ||
      r.property?.plusCode ||
      "",
    images,
    amenities,
  };
}

export function normalizePost(p) {
  if (!p) return null;

  const roomsRaw = p.Rooms || p.rooms || [];
  const rooms = Array.isArray(roomsRaw) ? roomsRaw.map(normalizeRoom) : [];

  // min price from rooms
  let price = null;
  for (const r of rooms) {
    if (r && typeof r.price === "number") {
      if (price === null || r.price < price) price = r.price;
    }
  }

  const firstRoom = rooms[0] || null;
  const address =
    firstRoom?.propertyStreet ||
    firstRoom?.propertyName ||
    p.PropertyStreet ||
    p.propertyStreet ||
    "";

  let thumbnailUrl = null;
  if (firstRoom?.images?.length) {
    thumbnailUrl = firstRoom.images[0].imageUrl || null;
  }

  const landlordRaw = p.Landlord || p.landlord || p.Account || p.account;
  const landlord = landlordRaw
    ? {
        accountId:
          landlordRaw.AccountId ??
          landlordRaw.accountId ??
          landlordRaw.AccountID ??
          null,
        name:
          landlordRaw.Name ??
          landlordRaw.name ??
          (
            (landlordRaw.FirstName || landlordRaw.firstName || "") +
            " " +
            (landlordRaw.LastName || landlordRaw.lastName || "")
          ).trim(),
        email: landlordRaw.Email ?? landlordRaw.email ?? "",
        phoneNumber: landlordRaw.PhoneNumber ?? landlordRaw.phoneNumber ?? "",
      }
    : null;

  const descriptionHtml = p.Description ?? p.description ?? "";
  const descriptionPlain = stripHtml(descriptionHtml);
  const descriptionSnippet = makeSnippet(descriptionHtml);

  return {
    postId: p.PostId ?? p.postId,
    title: p.Title ?? p.title ?? "",

    descriptionHtml,
    descriptionPlain,
    descriptionSnippet,

    status: p.Status ?? p.status, // 0 Pending, 1 Accepted, 2 Rejected
    isHidden: !!(p.IsHidden ?? p.isHidden),
    rejectedReason: p.RejectedReason ?? p.rejectedReason ?? "",
    publishDate: p.PublishDate ?? p.publishDate ?? null,
    expireDate: p.ExpireDate ?? p.expireDate ?? null,
    createAt: p.CreateAt ?? p.createAt ?? null,
    updateAt: p.UpdateAt ?? p.updateAt ?? null,

    accountId:
      p.AccountId ??
      p.accountId ??
      landlord?.accountId ??
      null,
    accountName:
      p.AccountName ??
      p.accountName ??
      landlord?.name ??
      "",

    landlord,
    rooms,
    price,
    address,
    thumbnailUrl,
  };
}

/* ------------ Public posts ------------ */

export async function getAllPosts(params = {}) {
  const {
    page = 1,
    pageSize = 8,

    keyword,
    status,
    isHidden,
    publishDate,
    expireDate,

    minPrice,
    maxPrice,
    minArea,
    maxArea,
    amenityIds,
    isActive,
    isRent,

    cityId,
    communeId,
  } = params;

  const qsNew = new URLSearchParams();
  qsNew.set("page", String(page));
  qsNew.set("pageSize", String(pageSize));

  if (keyword) qsNew.set("keyword", keyword);
  if (status !== undefined && status !== null) qsNew.set("status", String(status));
  if (isHidden !== undefined && isHidden !== null) qsNew.set("isHidden", String(isHidden));
  if (publishDate) qsNew.set("publishDate", publishDate);
  if (expireDate) qsNew.set("expireDate", expireDate);

  if (minPrice !== undefined && minPrice !== null) qsNew.set("minPrice", String(minPrice));
  if (maxPrice !== undefined && maxPrice !== null) qsNew.set("maxPrice", String(maxPrice));
  if (minArea !== undefined && minArea !== null) qsNew.set("minArea", String(minArea));
  if (maxArea !== undefined && maxArea !== null) qsNew.set("maxArea", String(maxArea));

  if (isActive !== undefined && isActive !== null) qsNew.set("isActive", String(isActive));
  if (isRent !== undefined && isRent !== null) qsNew.set("isRent", String(isRent));

  if (Array.isArray(amenityIds) && amenityIds.length) {
    amenityIds.forEach((id) => qsNew.append("amenityIds", String(id)));
  }

  if (cityId !== undefined && cityId !== null && cityId !== "")
    qsNew.set("cityId", String(cityId));

  if (communeId !== undefined && communeId !== null && communeId !== "")
    qsNew.set("communeId", String(communeId));

  const pathNew = `/api/Post/GetAllPost?${qsNew.toString()}`;

  try {
    const raw = await request(pathNew);
    const list = Array.isArray(raw) ? raw.map(normalizePost) : [];
    return { items: list, total: list.length };
  } catch (e) {
    if (e?.status === 404 || e?.status === 405) {
      try {
        const qsSearch = new URLSearchParams();
        if (keyword) qsSearch.set("keyword", keyword);
        if (minPrice !== undefined && minPrice !== null)
          qsSearch.set("minPrice", String(minPrice));
        if (maxPrice !== undefined && maxPrice !== null)
          qsSearch.set("maxPrice", String(maxPrice));

        const rawSearch = await request(
          `/api/Post/SearchPostByFilter${
            qsSearch.toString() ? `?${qsSearch.toString()}` : ""
          }`
        );

        let list = Array.isArray(rawSearch)
          ? rawSearch.map(normalizePost)
          : [];

        if (minArea != null) {
          list = list.filter((p) =>
            p.rooms?.some((r) => r.area != null && r.area >= minArea)
          );
        }
        if (maxArea != null) {
          list = list.filter((p) =>
            p.rooms?.some((r) => r.area != null && r.area <= maxArea)
          );
        }

        const start = (page - 1) * pageSize;
        const items = list.slice(start, start + pageSize);
        return { items, total: list.length };
      } catch (searchErr) {
        if (
          searchErr?.status === 404 ||
          searchErr?.status === 405 ||
          searchErr?.status === 0
        ) {
          try {
            const fallbackQs = new URLSearchParams();
            fallbackQs.set("offset", String((page - 1) * pageSize));
            fallbackQs.set("perpage", String(pageSize));

            const rawFallback = await request(
              `/api/Post/GetAllPost?${fallbackQs.toString()}`
            );

            let list = Array.isArray(rawFallback)
              ? rawFallback.map(normalizePost)
              : [];

            return { items: list, total: list.length };
          } catch (fallbackError) {
            if (
              fallbackError?.status === 404 ||
              fallbackError?.status === 405 ||
              fallbackError?.status === 0
            ) {
              return { items: [], total: 0 };
            }
            throw fallbackError;
          }
        }
        throw searchErr;
      }
    }

    if (e?.status === 0) return { items: [], total: 0 };
    throw e;
  }
}

export async function getRecentPublicPosts(limit = 4) {
  try {
    const { items } = await getAllPosts({ page: 1, pageSize: limit });
    return items.slice(0, limit);
  } catch {
    return [];
  }
}

export async function getPostDetail(id) {
  const raw = await request(`/api/Post/GetPostDetail/${id}`);
  return normalizePost(raw);
}

/** ✅ Landlord xem detail bài của mình (mọi status) */
export async function getMyPostDetail(id) {
  const raw = await request(`/api/Post/Landlord/GetPostDetail/${id}`, {
    auth: true,
  });
  return normalizePost(raw);
}

/* ------------ Landlord APIs ------------ */

export async function getMyPosts() {
  const raw = await request(`/api/Post/Landlord/MyPosts`, { auth: true });
  return Array.isArray(raw) ? raw.map(normalizePost) : [];
}

/**
 * ✅ Landlord tạo post mới
 * BE mới có thể trả 200 với hasActivePackage=false
 */
export async function createPost(dto) {
  const body = {
    Title: dto.title || "",
    Description: dto.description || "",
    RoomIds: Array.isArray(dto.roomIds) ? dto.roomIds : [],
    PublishDate: null,
    ExpireDate: null,
  };

  const raw = await request(`/api/Post/Landlord/CreatePost`, {
    method: "POST",
    body,
    auth: true,
  });

  if (raw && (raw.hasActivePackage === false || raw.HasActivePackage === false)) {
    return {
      noPack: true,
      message: raw.message || raw.Message || "Bạn chưa có gói dịch vụ hợp lệ.",
    };
  }

  const normalized = normalizePost(raw);

  // ✅ ÉP UI luôn hiển thị Pending khi vừa tạo mới
  if (normalized) normalized.status = 0;

  return normalized;
}

export async function updatePost(id, dto) {
  const body = {
    PostId: Number(id),
    Title: dto.title || "",
    Description: dto.description || "",
    RoomIds: Array.isArray(dto.roomIds) ? dto.roomIds : [],
    PublishDate: null,
    ExpireDate: null,
  };

  const raw = await request(`/api/Post/Landlord/UpdatePost/${id}`, {
    method: "PUT",
    body,
    auth: true,
  });

  return normalizePost(raw);
}

export async function deletePost(id) {
  return await request(`/api/Post/Landlord/DeletePost/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

/* ------------ Admin APIs ------------ */

export async function adminGetAllPosts() {
  try {
    const raw = await request(`/api/Post/GetAllPost`, { auth: true });
    return Array.isArray(raw) ? raw.map(normalizePost) : [];
  } catch (e) {
    if (e?.status === 404 || e?.status === 0) return [];
    throw e;
  }
}

export async function adminGetPostsByStatus(status) {
  try {
    const raw = await request(`/api/Post/FilterByStatus?status=${status}`, {
      auth: true,
    });
    return Array.isArray(raw) ? raw.map(normalizePost) : [];
  } catch (e) {
    if (e?.status === 404 || e?.status === 0) return [];
    throw e;
  }
}

export async function adminGetPendingPosts() {
  return adminGetPostsByStatus(0);
}

export async function adminAcceptOrRejectPost(arg1, arg2, rejectedReason) {
  let body;

  if (typeof arg1 === "object" && arg1 !== null) {
    body = {
      PostId: arg1.postId || arg1.PostId,
      Status:
        arg1.status !== undefined
          ? arg1.status
          : arg1.Status !== undefined
          ? arg1.Status
          : 1,
      RejectedReason: arg1.rejectedReason || arg1.RejectedReason || rejectedReason || null,
    };
  } else {
    body = {
      PostId: Number(arg1),
      Status: typeof arg2 === "number" ? arg2 : 1,
      RejectedReason: rejectedReason || null,
    };
  }

  const raw = await request(`/api/Post/Admin/AcceptOrRejectPost`, {
    method: "PUT",
    body,
    auth: true,
  });

  return raw;
}

export async function adminHideOrShowPost(postId, isHidden) {
  return await request(
    `/api/Post/Admin/HideOrShowPost/${postId}?isHidden=${isHidden}`,
    {
      method: "PUT",
      auth: true,
    }
  );
}

/** ✅ Admin xem detail mọi bài */
export async function adminGetPostDetail(id) {
  const raw = await request(`/api/Post/Admin/GetPostDetail/${id}`, {
    auth: true,
  });
  return normalizePost(raw);
}

/* ------------ Tenant Save/Unsave APIs ------------ */

export async function tenantSavePost(postId) {
  return await request(`/api/Post/Tenant/SavePost/${postId}`, {
    method: "POST",
    auth: true,
  });
}

export async function tenantUnsavePost(postId) {
  return await request(`/api/Post/Tenant/UnsavePost/${postId}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function toggleSavePost(postId, shouldSave = true) {
  return shouldSave ? tenantSavePost(postId) : tenantUnsavePost(postId);
}

/**
 * ✅ Tenant: Lấy danh sách bài đã lưu
 * API mới /api/Post/Tenant/GetSavedPosts trả THẲNG danh sách Post
 */
export async function tenantGetSavedPosts(page = 1, pageSize = 100) {
  const qs = new URLSearchParams();
  qs.set("page", String(page));
  qs.set("pageSize", String(pageSize));

  const raw = await request(
    `/api/Post/Tenant/GetSavedPosts?${qs.toString()}`,
    { auth: true }
  );

  if (!Array.isArray(raw)) return [];

  const posts = raw.map(normalizePost);
  return posts;
}
