// src/api/transaction.js
import { request } from "./http";
import { getAccountId } from "./account";

/**
 * Chuẩn hoá 1 transaction từ DTO backend về dạng camelCase cho FE
 * Backend trả:
 *  - TransactionId, AccountId, Description, Amount, TransactionTime, Status
 */
export function normalizeTransaction(t) {
  if (!t) return null;

  return {
    transactionId: t.TransactionId ?? t.transactionId,
    accountId: t.AccountId ?? t.accountId,
    description: t.Description ?? t.description ?? "",
    amount: t.Amount ?? t.amount ?? 0,
    transactionTime: t.TransactionTime ?? t.transactionTime ?? null,
    status: t.Status ?? t.status ?? 0,
  };
}

/**
 * ADMIN – Lấy tất cả giao dịch
 * Backend: GET /api/TransactionHistories/GetAll
 * Response:
 *  { success, message, data: TransactionHistoryDTO[] }
 */
export async function adminGetAllTransactions() {
  const raw = await request("/api/TransactionHistories/GetAll", {
    auth: true,
  });

  const listRaw = raw?.data || [];
  return Array.isArray(listRaw) ? listRaw.map(normalizeTransaction) : [];
}

/**
 * Lấy giao dịch theo accountId bất kỳ
 * Backend: GET /api/TransactionHistories/GetByAccount/{accountId}
 * Response:
 *  { success, message, data: TransactionHistoryDTO[] }
 */
export async function getTransactionsByAccount(accountId) {
  if (accountId === undefined || accountId === null) {
    throw new Error("Thiếu accountId khi gọi getTransactionsByAccount");
  }

  const raw = await request(
    `/api/TransactionHistories/GetByAccount/${accountId}`,
    {
      auth: true,
    }
  );

  const listRaw = raw?.data || [];
  return Array.isArray(listRaw) ? listRaw.map(normalizeTransaction) : [];
}

/**
 * LANDLORD / TENANT – Lấy giao dịch của chính account hiện tại
 * (dùng getAccountId() đang có trong src/api/account.js)
 */
export async function getMyTransactions() {
  const myId = getAccountId();
  if (!myId && myId !== 0) {
    throw new Error("Không xác định được accountId hiện tại.");
  }
  return await getTransactionsByAccount(myId);
}
