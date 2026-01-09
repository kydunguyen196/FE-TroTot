// src/api/invoice.js
import { request } from "./http";

const pick = (d, camel, pascal) => d?.[camel] ?? d?.[pascal];

function normalizeInvoice(d) {
  if (!d) return null;
  return {
    invoiceId: pick(d, "invoiceId", "InvoiceId"),
    contractId: pick(d, "contractId", "ContractId"),
    roomCost: pick(d, "roomCost", "RoomCost") ?? 0,
    electNumber: pick(d, "electNumber", "ElectNumber") ?? 0,
    waterNumber: pick(d, "waterNumber", "WaterNumber") ?? 0,
    electCost: pick(d, "electCost", "ElectCost") ?? 0,
    waterCost: pick(d, "waterCost", "WaterCost") ?? 0,
    otherCost: pick(d, "otherCost", "OtherCost") ?? 0,
    note: pick(d, "note", "Note") || "",
    status: !!pick(d, "status", "Status"),
    updateBy: pick(d, "updateBy", "UpdateBy"),
    updateAt: pick(d, "updateAt", "UpdateAt"),
    createAt: pick(d, "createAt", "CreateAt"),
  };
}

export async function listInvoicesByContract(
  contractId,
  { page = 1, pageSize = 10 } = {}
) {
  try {
    const raw = await request(
      `/api/ManageContract/GetAllInvoiceByContract/${contractId}?page=${page}&pageSize=${pageSize}`,
      { auth: true }
    );

    if (raw && Array.isArray(raw.data)) {
      return { ...raw, data: raw.data.map(normalizeInvoice) };
    }
    if (Array.isArray(raw)) {
      return {
        currentPage: 1,
        pageSize: raw.length,
        totalItems: raw.length,
        totalPages: 1,
        data: raw.map(normalizeInvoice),
      };
    }

    return { currentPage: 1, pageSize, totalItems: 0, totalPages: 1, data: [] };
  } catch (e) {
    if (e.status === 404) {
      return {
        currentPage: 1,
        pageSize,
        totalItems: 0,
        totalPages: 1,
        data: [],
      };
    }
    throw e;
  }
}

export async function getInvoiceById(id) {
  const raw = await request(`/api/ManageContract/GetInvoiceById/${id}`, {
    auth: true,
  });
  return normalizeInvoice(raw);
}

// ✅ BE mới: luôn gửi email hóa đơn sau create
export async function createInvoice(payload) {
  return await request(`/api/ManageContract/CreateInvoice`, {
    method: "POST",
    body: payload,
    auth: true,
  });
}

// ✅ BE mới: update sẽ resend email + nếu Unpaid->Paid gửi mail thanh toán
export async function updateInvoice(id, payload) {
  return await request(`/api/ManageContract/UpdateInvoice/${id}`, {
    method: "PUT",
    body: payload,
    auth: true,
  });
}

export async function deleteInvoice(id) {
  return await request(`/api/ManageContract/DeleteInvoice/${id}`, {
    method: "DELETE",
    auth: true,
  });
}
