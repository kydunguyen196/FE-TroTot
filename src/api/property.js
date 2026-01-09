// src/api/property.js
import { request } from "./http";

/** helper pick camelCase / PascalCase */
const pick = (d, camel, pascal) => d?.[camel] ?? d?.[pascal];

/** Normalize PascalCase (BE) -> camelCase (FE) */
function normalizeProperty(d) {
  if (!d) return null;

  const Commune = pick(d, "commune", "Commune");

  return {
    accountId: pick(d, "accountId", "AccountId"),
    propertyId: pick(d, "propertyId", "PropertyId"),
    propertyName: pick(d, "propertyName", "PropertyName") || "",
    street: pick(d, "street", "Street") || "",
    mapLocation: pick(d, "mapLocation", "MapLocation") || null,
    description: pick(d, "description", "Description") || "",
    status: pick(d, "status", "Status"),
    createAt: pick(d, "createAt", "CreateAt") || null,
    updateAt: pick(d, "updateAt", "UpdateAt") || null,
    accountName: pick(d, "accountName", "AccountName") || "",

    electPrice: pick(d, "electPrice", "ElectPrice") ?? 0,
    waterPrice: pick(d, "waterPrice", "WaterPrice") ?? 0,
    otherPrice: pick(d, "otherPrice", "OtherPrice") ?? 0,

    commune: Commune
      ? {
          communeId: pick(Commune, "communeId", "CommuneId"),
          communeName: pick(Commune, "communeName", "CommuneName"),
          cityName: pick(Commune, "cityName", "CityName") || "",
        }
      : null,
  };
}

/** GET: property của landlord (data thôi) */
export async function getMyProperties(params = {}) {
  const res = await getMyPropertiesPaged(params);
  return res.data;
}

/** GET: property của landlord (có phân trang) */
export async function getMyPropertiesPaged(params = {}) {
  const search = new URLSearchParams();
  if (params.page) search.set("page", String(params.page));
  if (params.pageSize) search.set("pageSize", String(params.pageSize));
  if (params.keyword) search.set("keyword", params.keyword);

  // ✅ với BE mới: chỉ gửi status khi muốn lọc, nếu không thì để trống -> lấy tất cả
  if (
    params.status !== undefined &&
    params.status !== null &&
    params.status !== ""
  ) {
    search.set("status", String(params.status));
  }

  if (params.cityId) search.set("cityId", String(params.cityId));
  if (params.communeId) search.set("communeId", String(params.communeId));

  const qs = search.toString();
  const path = `/api/ManageProperty/GetAllPropertyByAccountID${
    qs ? `?${qs}` : ""
  }`;

  try {
    const raw = await request(path, { auth: true });

    const list = Array.isArray(raw?.data) ? raw.data : [];
    return {
      currentPage: raw?.currentPage ?? params.page ?? 1,
      pageSize: raw?.pageSize ?? params.pageSize ?? 10,
      totalItems: raw?.totalItems ?? list.length,
      totalPages: raw?.totalPages ?? (list.length ? 1 : 0),
      data: list.map(normalizeProperty),
    };
  } catch (e) {
    if (e.status === 404 || e.status === 0) {
      return {
        currentPage: params.page ?? 1,
        pageSize: params.pageSize ?? 10,
        totalItems: 0,
        totalPages: 0,
        data: [],
      };
    }
    throw e;
  }
}

/** GET: chi tiết một property của landlord */
export async function getPropertyById(id) {
  const raw = await request(`/api/ManageProperty/GetPropertyById/${id}`, {
    auth: true,
  });
  return normalizeProperty(raw);
}

/** POST: tạo property */
export async function createProperty(dto) {
  return await request(`/api/ManageProperty/CreateProperty`, {
    method: "POST",
    body: dto,
    auth: true,
  });
}

/** PUT: update property */
export async function updateProperty(id, dto) {
  return await request(`/api/ManageProperty/UpdateProperty/${id}`, {
    method: "PUT",
    body: dto,
    auth: true,
  });
}

/** PUT: deactivate property */
export async function deactivateProperty(id) {
  return await request(`/api/ManageProperty/DeactivateProperty/${id}`, {
    method: "PUT",
    auth: true,
  });
}

/** PUT: activate property */
export async function activateProperty(id) {
  return await request(`/api/ManageProperty/ActivateProperty/${id}`, {
    method: "PUT",
    auth: true,
  });
}

/* ------------ Location helpers ------------- */
export async function listCities() {
  const raw = await request(`/api/ManageAddress/Cities`, { auth: true });
  return Array.isArray(raw)
    ? raw.map((c) => ({
        cityId: c.CityId ?? c.cityId,
        cityName: c.CityName ?? c.cityName ?? "",
      }))
    : [];
}

export async function listCommunesByCity(cityId) {
  if (!cityId) return [];
  const raw = await request(`/api/ManageAddress/CommunesByCity/${cityId}`, {
    auth: true,
  });
  return Array.isArray(raw)
    ? raw.map((x) => ({
        communeId: x.CommuneId ?? x.communeId,
        communeName: x.CommuneName ?? x.communeName ?? "",
        cityId,
        cityName: x.CityName ?? x.cityName ?? "",
      }))
    : [];
}
