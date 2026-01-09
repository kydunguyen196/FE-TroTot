// src/api/reportStatistic.js
import { request } from "./http";

function buildDateQuery({ fromDate, toDate } = {}) {
  const q = new URLSearchParams();

  if (fromDate) {
    const v = fromDate instanceof Date ? fromDate.toISOString() : String(fromDate);
    q.set("fromDate", v);
  }
  if (toDate) {
    const v = toDate instanceof Date ? toDate.toISOString() : String(toDate);
    q.set("toDate", v);
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** ADMIN – ReportStatistic tổng quan hệ thống */
export async function adminReportStatistic({ fromDate, toDate } = {}) {
  const qs = buildDateQuery({ fromDate, toDate });
  return request(`/api/ReportStatistic/Admin/ReportStatistic${qs}`, {
    method: "GET",
    auth: true,
  });
}

/** LANDLORD – ReportStatistic cá nhân */
export async function landlordReportStatistic({
  fromDate,
  toDate,
  propertyId,
  roomId,
} = {}) {
  const q = new URLSearchParams();
  if (fromDate)
    q.set("fromDate", fromDate instanceof Date ? fromDate.toISOString() : String(fromDate));
  if (toDate)
    q.set("toDate", toDate instanceof Date ? toDate.toISOString() : String(toDate));
  if (propertyId) q.set("propertyId", propertyId);
  if (roomId) q.set("roomId", roomId);

  const qs = q.toString();
  return request(
    `/api/ReportStatistic/Landlord/ReportStatistic${qs ? `?${qs}` : ""}`,
    { method: "GET", auth: true }
  );
}

/** ✅ Alias cho các file cũ đang dùng */
export const landlordMyReport = landlordReportStatistic;
export const adminOverview = adminReportStatistic;
