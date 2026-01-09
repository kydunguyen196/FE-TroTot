// src/api/service.js
import { request } from "./http";

/** Chuẩn hoá PascalCase -> camelCase cho FE (model service) */
function normalizeService(d) {
  if (!d) return null;
  return {
    serviceId: d.ServiceId || d.Id || d.serviceId,
    serviceName: d.ServiceName || d.serviceName || "",
    price: d.Price ?? d.price ?? 0,
    totalPost: d.TotalPost ?? d.totalPost ?? 0,
    duration: d.Duration ?? d.duration ?? 0,
    description: d.Description || d.description || "",
    discount: d.Discount ?? d.discount ?? null,
    discountExpireDate: d.DiscountExpireDate || d.discountExpireDate
      ? String(d.DiscountExpireDate || d.discountExpireDate).substring(0, 10)
      : null,
    status: d.Status ?? d.status ?? 1,
  };
}

/** Chuẩn hoá current package theo contract BE mới */
function normalizeCurrentPack(res) {
  if (!res) return { hasActivePackage: false, message: "", data: null };

  const hasActivePackage =
    res.hasActivePackage ??
    res.HasActivePackage ??
    false;

  const message =
    res.message ??
    res.Message ??
    "";

  const dataRaw = res.data ?? res.Data ?? null;

  if (!hasActivePackage || !dataRaw) {
    return { hasActivePackage: false, message, data: null };
  }

  return {
    hasActivePackage: true,
    message,
    data: {
      serviceAccountId:
        dataRaw.serviceAccountId ??
        dataRaw.ServiceAccountId ??
        null,
      serviceId:
        dataRaw.serviceId ??
        dataRaw.ServiceId ??
        null,
      serviceName:
        dataRaw.serviceName ??
        dataRaw.ServiceName ??
        "",
      purchaseDate:
        dataRaw.purchaseDate ??
        dataRaw.PurchaseDate ??
        null,
      expireDate:
        dataRaw.expireDate ??
        dataRaw.ExpireDate ??
        null,
      remainingDays:
        dataRaw.remainingDays ??
        dataRaw.RemainingDays ??
        null,
      availablePostLeft:
        dataRaw.availablePostLeft ??
        dataRaw.AvailablePostLeft ??
        dataRaw.remainingPosts ??
        dataRaw.RemainingPosts ??
        null,
      pricePaid:
        dataRaw.pricePaid ??
        dataRaw.PricePaid ??
        null,
      durationInDays:
        dataRaw.durationInDays ??
        dataRaw.DurationInDays ??
        null,
    },
  };
}

/** GET: /api/Services - Lấy danh sách tất cả services */
export async function listAllServices() {
  const raw = await request(`/api/Services`, { auth: true });
  return Array.isArray(raw) ? raw.map(normalizeService) : [];
}

/** POST: /api/Services - Tạo service mới (Admin) */
export async function createService(dto) {
  const body = {
    ServiceName: dto.serviceName,
    Price: dto.price ?? null,
    TotalPost: dto.totalPost ?? null,
    Duration: dto.duration ?? null,
    Description: dto.description ?? null,
    Discount: dto.discount ?? null,
    DiscountExpireDate: dto.discountExpireDate ?? null,
    Status: dto.status ?? 1,
  };

  const raw = await request(`/api/Services`, {
    method: "POST",
    body,
    auth: true,
  });

  return normalizeService(raw);
}

/** PUT: /api/Services/{id} - Cập nhật service (Admin) */
export async function updateService(id, dto) {
  const body = {
    ServiceName: dto.serviceName,
    Price: dto.price ?? null,
    TotalPost: dto.totalPost ?? null,
    Duration: dto.duration ?? null,
    Description: dto.description ?? null,
    Discount: dto.discount ?? null,
    DiscountExpireDate: dto.discountExpireDate ?? null,
    Status: dto.status ?? 1,
  };

  const raw = await request(`/api/Services/${id}`, {
    method: "PUT",
    body,
    auth: true,
  });

  return normalizeService(raw);
}

/** POST: /api/Services/{id}/purchase - Mua service (Landlord) */
export async function purchaseService(id) {
  return await request(`/api/Services/${id}/purchase`, {
    method: "POST",
    auth: true,
  });
}

/** ✅ GET đúng endpoint BE mới: /api/Services/GetMyService */
export async function getCurrentPack() {
  const raw = await request(`/api/Services/GetMyService`, {
    method: "GET",
    auth: true,
  });
  return normalizeCurrentPack(raw);
}

/** Admin view: list accounts current services */
export async function listAccountsCurrentServices() {
  try {
    const data = await request(`/api/Services/accounts-current`, {
      method: "GET",
      auth: true,
    });
    return Array.isArray(data) ? data : [];
  } catch (e) {
    if (e.status !== 404 && e.status !== 405) {
      if (e.status === 500) return [];
      throw e;
    }
    try {
      const tx = await request(`/api/TransactionHistories/GetAll`, {
        method: "GET",
        auth: true,
      });
      return Array.isArray(tx) ? tx : [];
    } catch {
      return [];
    }
  }
}

/** GET: payment return */
export async function handlePaymentReturn(queryParams) {
  const { code, id, cancel, status, orderCode } = queryParams;
  const params = new URLSearchParams();
  if (code) params.append("code", code);
  if (id) params.append("id", id);
  if (cancel) params.append("cancel", cancel);
  if (status) params.append("status", status);
  if (orderCode) params.append("orderCode", orderCode);

  const queryString = params.toString();

  const url = `/api/Services/payment-return${
    queryString ? `?${queryString}` : ""
  }`;

  return await request(url, {
    method: "GET",
    auth: true,
  });
}
