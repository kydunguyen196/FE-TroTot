// src/api/contract.js
import { request } from "./http";

/* ---------- Normalizers ---------- */
function normalizeContract(d) {
  if (!d) return null;

  const ContractId = d.contractId ?? d.ContractId;
  const RoomId = d.roomId ?? d.RoomId;
  const RoomName = d.roomName ?? d.RoomName;
  const RentPrice = d.rentPrice ?? d.RentPrice;
  const TenantName = d.tenantName ?? d.TenantName;
  const TenantPhoneNumber = d.tenantPhoneNumber ?? d.TenantPhoneNumber;
  const Email = d.email ?? d.Email;
  const Idnumber = d.idnumber ?? d.Idnumber;
  const BirthDate = d.birthDate ?? d.BirthDate;
  const RentDate = d.rentDate ?? d.RentDate;
  const ExpireDate = d.expireDate ?? d.ExpireDate;
  const Status = d.status ?? d.Status;
  const PaymentType = d.paymentType ?? d.PaymentType;
  const PaymentStatus = d.paymentStatus ?? d.PaymentStatus;
  const Note = d.note ?? d.Note;
  const CreateAt = d.createAt ?? d.CreateAt;
  const UpdateAt = d.updateAt ?? d.UpdateAt;

  return {
    contractId: ContractId,
    roomId: RoomId,
    roomName: RoomName,
    rentPrice: RentPrice,
    tenantName: TenantName,
    tenantPhoneNumber: TenantPhoneNumber,
    email: Email || "",
    idnumber: Idnumber,
    birthDate: BirthDate ? String(BirthDate).substring(0, 10) : "",
    rentDate: RentDate ? String(RentDate).substring(0, 10) : "",
    expireDate: ExpireDate ? String(ExpireDate).substring(0, 10) : "",
    status: Status,
    paymentType: PaymentType,
    paymentStatus: PaymentStatus,
    note: Note || "",
    createAt: CreateAt || null,
    updateAt: UpdateAt || null,
  };
}

function extractList(raw) {
  if (raw && Array.isArray(raw.data)) return raw.data;
  if (Array.isArray(raw)) return raw;
  return [];
}

/* ---------- APIs ---------- */

export async function listContractsByProperty(
  propertyId,
  { page = 1, pageSize = 10 } = {}
) {
  const qs = new URLSearchParams();
  if (page) qs.set("page", String(page));
  if (pageSize) qs.set("pageSize", String(pageSize));

  const url =
    qs.toString().length > 0
      ? `/api/ManageContract/GetAllContractByProperty/${propertyId}?${qs}`
      : `/api/ManageContract/GetAllContractByProperty/${propertyId}`;

  const raw = await request(url, { auth: true });
  return extractList(raw).map(normalizeContract);
}

export async function searchContracts({
  propertyId,
  keyword,
  status,
  paymentStatus,
  rentFrom,
  rentTo,
  page = 1,
  pageSize = 10,
}) {
  const qs = new URLSearchParams();
  if (keyword) qs.set("keyword", keyword.trim());
  if (status !== "" && status !== undefined && status !== null) {
    qs.set("status", String(status));
  }
  if (
    paymentStatus !== "" &&
    paymentStatus !== undefined &&
    paymentStatus !== null
  ) {
    qs.set("paymentStatus", String(paymentStatus));
  }
  if (rentFrom) qs.set("rentFrom", rentFrom);
  if (rentTo) qs.set("rentTo", rentTo);
  qs.set("page", String(page));
  qs.set("pageSize", String(pageSize));

  const raw = await request(
    `/api/ManageContract/GetAllContractByProperty/${propertyId}?${qs.toString()}`,
    { auth: true }
  );

  return extractList(raw).map(normalizeContract);
}

export async function getContractById(id) {
  const raw = await request(`/api/ManageContract/GetContractById/${id}`, {
    auth: true,
  });
  return normalizeContract(raw);
}

export async function createContract(payload) {
  return await request(`/api/ManageContract/CreateContract`, {
    method: "POST",
    body: payload,
    auth: true,
  });
}

export async function updateContract(id, payload) {
  return await request(`/api/ManageContract/UpdateContract/${id}`, {
    method: "PUT",
    body: payload,
    auth: true,
  });
}

export async function deactivateContract(id) {
  return await request(`/api/ManageContract/DeactivateContract/${id}`, {
    method: "DELETE",
    auth: true,
  });
}
