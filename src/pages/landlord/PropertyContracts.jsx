// src/pages/PropertyContracts.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import {
  listContractsByProperty,
  searchContracts,
  getContractById,
  createContract,
  updateContract,
  deactivateContract,
} from "../../api/contract";
import { listRoomsByProperty } from "../../api/room";
import { isLoggedIn } from "../../auth/auth";

/* ---------------- helpers ---------------- */

const BADGE_STATUS = (status) =>
  status === 1
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : "bg-slate-100 text-slate-700 border-slate-200";

const BADGE_PAY = (ps) =>
  ps === 1
    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
    : ps === 2
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-slate-50 text-slate-700 border-slate-200";

function labelPaymentStatus(v) {
  if (v === 1) return "Paid";
  if (v === 2) return "Overdue";
  return "Unpaid";
}
function labelContractStatus(v) {
  if (v === 1) return "Renting";
  if (v === 2) return "Completed";
  return `Unknown(${v})`;
}

export default function PropertyContracts() {
  const { propertyId } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    keyword: "",
    status: "",
    paymentStatus: "",
  });

  const [rooms, setRooms] = useState([]);

  const [viewOpen, setViewOpen] = useState(false);
  const [viewData, setViewData] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState("");
  const [createForm, setCreateForm] = useState({
    RoomId: "",
    TenantId: "",
    FirstName: "",
    LastName: "",
    TenantPhoneNumber: "",
    Email: "",
    Idnumber: "",
    BirthDate: "",
    RentPrice: "",
    RentDate: "",
    ExpireDate: "",
    PaymentType: 0,
    Note: "",
  });

  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editErr, setEditErr] = useState("");
  const [editForm, setEditForm] = useState({
    ContractId: null,
    RoomId: "",
    TenantId: "",
    FirstName: "",
    LastName: "",
    TenantPhoneNumber: "",
    Email: "",
    Idnumber: "",
    BirthDate: "",
    RentDate: "",
    RentPrice: "",
    Status: 1,
    PaymentType: 0,
    PaymentStatus: 0,
    Note: "",
    ExpireDate: "",
  });

  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError("");
      try {
        if (!isLoggedIn()) {
          toast.info("Please sign in.");
          nav("/signin");
          return;
        }
        await Promise.all([loadContracts(), loadRooms()]);
      } catch (e) {
        setError(e?.message || "Failed to load contracts.");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  const loadContracts = async () => {
    setError("");
    try {
      const data = await listContractsByProperty(propertyId);
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      if (e?.status === 404) {
        setList([]);
        return;
      }
      throw e;
    }
  };

  const loadRooms = async () => {
    try {
      const rs = await listRoomsByProperty(propertyId);
      setRooms(Array.isArray(rs) ? rs : rs?.data || []);
    } catch {
      setRooms([]);
    }
  };

  const rows = useMemo(() => (Array.isArray(list) ? list : []), [list]);

  const runSearch = async () => {
    if (
      !filters.keyword &&
      filters.status === "" &&
      filters.paymentStatus === ""
    ) {
      await loadContracts();
      return;
    }
    setLoading(true);
    try {
      const data = await searchContracts({
        propertyId,
        keyword: filters.keyword,
        status: filters.status === "" ? undefined : Number(filters.status),
        paymentStatus:
          filters.paymentStatus === ""
            ? undefined
            : Number(filters.paymentStatus),
      });
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.error(e?.message || "Search failed.");
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  const openView = async (id) => {
    try {
      const d = await getContractById(id);
      setViewData(d);
      setViewOpen(true);
    } catch (e) {
      toast.error(e?.message || "Failed to load contract.");
    }
  };

  const openCreate = () => {
    if (!rooms || rooms.length === 0) {
      toast.warning("Property này chưa có phòng để tạo hợp đồng.");
      return;
    }
    setCreateErr("");
    setCreateForm({
      RoomId: rooms?.[0]?.roomId || "",
      TenantId: "",
      FirstName: "",
      LastName: "",
      TenantPhoneNumber: "",
      Email: "",
      Idnumber: "",
      BirthDate: "",
      RentPrice: "",
      RentDate: "",
      ExpireDate: "",
      PaymentType: 0,
      Note: "",
    });
    setCreateOpen(true);
  };

  const submitCreate = async (e) => {
    e?.preventDefault?.();
    setCreateErr("");

    if (
      !createForm.RoomId ||
      !createForm.FirstName.trim() ||
      !createForm.LastName.trim() ||
      !createForm.RentPrice ||
      !createForm.RentDate
    ) {
      setCreateErr(
        "Please fill Room, First/Last name, Rent Price and Rent Date."
      );
      return;
    }

    setCreating(true);
    try {
      const payload = {
        ...createForm,
        RoomId: Number(createForm.RoomId),
        TenantId: createForm.TenantId ? Number(createForm.TenantId) : null,
        RentPrice: Number(createForm.RentPrice),
        PaymentType: Number(createForm.PaymentType),
        Email: createForm.Email?.trim() || null,
        BirthDate: createForm.BirthDate || null,
        ExpireDate: createForm.ExpireDate || null,
      };

      await createContract(payload);
      toast.success("Contract created.");
      setCreateOpen(false);
      await loadContracts();
    } catch (e2) {
      const msg =
        e2?.body?.message || e2?.body?.title || e2?.message || "Create failed.";
      setCreateErr(String(msg));
      toast.error(String(msg));
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (row) => {
    setEditErr("");

    const first = row?.tenantName?.split(" ")?.[0] ?? "";
    const last = row?.tenantName?.split(" ")?.slice(1).join(" ") ?? "";

    setEditForm({
      ContractId: row.contractId,
      RoomId: row.roomId ?? "",
      TenantId: row.tenantId ?? "",
      FirstName: row.firstName ?? first,
      LastName: row.lastName ?? last,
      TenantPhoneNumber: row.tenantPhoneNumber ?? "",
      Email: row.email ?? "",
      Idnumber: row.idnumber ?? "",
      BirthDate: row.birthDate ?? "",
      RentDate: row.rentDate ?? "",
      RentPrice: row.rentPrice ?? "",
      Status: row.status ?? 1,
      PaymentType: row.paymentType ?? 0,
      PaymentStatus: row.paymentStatus ?? 0,
      Note: row.note || "",
      ExpireDate: row.expireDate || "",
    });

    setEditOpen(true);
  };

  const submitEdit = async (e) => {
    e?.preventDefault?.();
    setEditErr("");
    setEditSaving(true);
    try {
      const payload = {
        RoomId: Number(editForm.RoomId),
        TenantId: editForm.TenantId ? Number(editForm.TenantId) : null,
        FirstName: editForm.FirstName?.trim(),
        LastName: editForm.LastName?.trim(),
        TenantPhoneNumber: editForm.TenantPhoneNumber?.trim() || "",
        Email: editForm.Email?.trim() || null,
        Idnumber: editForm.Idnumber?.trim() || "",
        BirthDate: editForm.BirthDate || null,
        RentDate: editForm.RentDate || null,
        RentPrice: Number(editForm.RentPrice),
        Status: Number(editForm.Status),
        PaymentType: Number(editForm.PaymentType),
        PaymentStatus: Number(editForm.PaymentStatus),
        Note: editForm.Note,
        ExpireDate: editForm.ExpireDate || null,
      };

      await updateContract(editForm.ContractId, payload);
      toast.success("Updated successfully.");
      setEditOpen(false);
      await loadContracts();
    } catch (e2) {
      const msg =
        e2?.body?.message || e2?.body?.title || e2?.message || "Update failed.";
      setEditErr(String(msg));
      toast.error(String(msg));
    } finally {
      setEditSaving(false);
    }
  };

  const doDeactivate = async (id) => {
    setBusyId(id);
    try {
      await deactivateContract(id);
      toast.success("Completed.");
      await loadContracts();
    } catch (e2) {
      toast.error(
        e2?.body?.message || e2?.body?.title || e2?.message || "Complete failed."
      );
    } finally {
      setBusyId(null);
    }
  };

  const resetFilters = async () => {
    setFilters({ keyword: "", status: "", paymentStatus: "" });
    await loadContracts();
  };

  return (
    <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={() => nav(`/landlord/properties/${propertyId}`)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 hover:bg-slate-100 transition-all shadow-sm"
            title="Back"
          >
            ←
          </button>

          <div className="p-3 sm:p-4 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl shadow-lg">
            <ContractIcon />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              Hợp đồng
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Quản lý tất cả các hợp đồng trong nhà trọ này.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/landlord/properties/${propertyId}/rooms`}
            className="px-3 sm:px-4 py-2 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 transition-all shadow-sm text-xs sm:text-sm font-medium"
          >
            Trở lại danh sách phòng
          </Link>

          <button
            onClick={openCreate}
            className="px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all text-xs sm:text-sm font-medium"
          >
            + Hợp đồng mới
          </button>
        </div>
      </div>

      {/* Filters */}
      <section className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <FilterIcon />
            Bộ lọc tìm kiếm
          </h3>
        </div>

        <div className="p-5 sm:p-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
            <Field label="Từ khóa" className="md:col-span-2">
              <input
                className="input"
                placeholder="Tên / Số điện thoại / Số CMND…"
                value={filters.keyword}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, keyword: e.target.value }))
                }
              />
            </Field>

            <Field label="Trạng thái">
              <select
                className="input"
                value={filters.status}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, status: e.target.value }))
                }
              >
                <option value="">Tất cả</option>
                <option value={1}>Cho thuê</option>
                <option value={2}>Hoàn thành</option>
              </select>
            </Field>

            <Field label="Trạng thái thanh toán">
              <select
                className="input"
                value={filters.paymentStatus}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, paymentStatus: e.target.value }))
                }
              >
                <option value="">Tất cả</option>
                <option value={0}>Chưa thanh toán</option>
                <option value={1}>đã thanh toán</option>
                <option value={2}>Quá hạn</option>
              </select>
            </Field>

            <div className="flex gap-2">
              <button onClick={runSearch} className="btn-primary">
                Tìm kiếm
              </button>
              <button onClick={resetFilters} className="btn-ghost">
                Reset
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* List */}
      <section className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <ContractListIcon />
            Danh sách hợp đồng
            <span className="ml-auto text-xs sm:text-sm text-slate-600 font-normal">
              {rows.length} hợp đồng
            </span>
          </h3>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-600 font-medium">
            Error: {error}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-slate-600">
            Không có hợp đồng.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((r) => {
              const isRenting = r.status === 1;
              return (
                <div
                  key={r.contractId}
                  className="p-4 sm:p-5 hover:bg-indigo-50/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-indigo-600 font-semibold text-xs">
                          #{r.contractId}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-xs font-semibold ${BADGE_STATUS(
                            isRenting
                          )}`}
                        >
                          {isRenting ? "Cho thuê" : "Hoàn thành"}
                        </span>
                      </div>

                      <h4 className="mt-1 font-semibold text-slate-900 truncate">
                        {r.roomName || "—"}
                      </h4>

                      <div className="mt-1 text-sm text-slate-600 truncate">
                        {r.tenantName || "—"}
                        {r.tenantPhoneNumber ? ` • ${r.tenantPhoneNumber}` : ""}
                        {r.email ? ` • ${r.email}` : ""}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs text-slate-500"></div>
                      <div className="font-bold text-slate-900">
                        ₫{Number(r.rentPrice || 0).toLocaleString("vi-VN")}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="text-xs sm:text-sm text-slate-600">
                      <span className="font-medium text-slate-700">Rent:</span>{" "}
                      {r.rentDate || "—"}
                      <span className="mx-2">•</span>
                      <span className="font-medium text-slate-700">Expire:</span>{" "}
                      {r.expireDate || "—"}
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] sm:text-xs font-semibold ${BADGE_PAY(
                        r.paymentStatus
                      )}`}
                    >
                      {labelPaymentStatus(r.paymentStatus)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        nav(`/landlord/contracts/${r.contractId}/invoices`);
                      }}
                      className="chip chip-emerald"
                    >
                      Hóa đơn
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openView(r.contractId);
                      }}
                      className="chip chip-indigo"
                    >
                      Xem chi tiết
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(r);
                      }}
                      className="chip chip-purple"
                    >
                      Chỉnh sửa
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        doDeactivate(r.contractId);
                      }}
                      className={`chip ${isRenting
                          ? "chip-rose"
                          : "chip-disabled"
                        }`}
                      disabled={!isRenting || busyId === r.contractId}
                      title={
                        isRenting ? "Hoàn thành hợp đồng " : "Đã hoàn thành"
                      }
                    >
                      {busyId === r.contractId ? "Đang hoàn tất..." : "Hoàn thành"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* View Modal */}
      {viewOpen && viewData && (
        <Modal title="Chi tiết hợp đồng thuê phòng" onClose={() => setViewOpen(false)} size="lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <Item label="Mã hợp đồng" value={viewData.contractId} />
            <Item label="Phòng thuê" value={viewData.roomName} />
            <Item label="Người thuê" value={viewData.tenantName} />
            <Item label="Số điện thoại" value={viewData.tenantPhoneNumber} />
            <Item label="Email" value={viewData.email} />
            <Item label="CMND / CCCD" value={viewData.idnumber} />
            <Item label="BNgày sinh" value={viewData.birthDate} />
            <Item
              label="Giá thuê/tháng"
              value={`₫${Number(viewData.rentPrice || 0).toLocaleString("vi-VN")}`}
            />
            <Item label="Ngày bắt đầu thuê" value={viewData.rentDate} />
            <Item label="Ngày hết hạn" value={viewData.expireDate} />
            <Item label="Trạng thái" value={labelContractStatus(viewData.status)} />
            <Item
              label="Hình thức thanh toán"
              value={
                viewData.paymentType === 0
                  ? "Thanh toán hàng tháng"
                  : viewData.paymentType === 1
                    ? "Thanh toán 3 tháng/lần"
                    : viewData.paymentType === 2
                      ? "Thanh toán 6 tháng/lần"
                      : "Thanh toán 1 năm"
              }
            />
            <Item
              label="Tình trạng thanh toán"
              value={labelPaymentStatus(viewData.paymentStatus)}
            />
            <div className="md:col-span-2">
              <div className="text-slate-500 text-xs mb-1">Ghi chú</div>
              <div className="border rounded-lg p-3 bg-slate-50 min-h-[64px]">
                {viewData.note || "—"}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Create Modal */}
      {createOpen && (
        <Modal title="Tạo hợp đồng thuê phòng mới" onClose={() => setCreateOpen(false)} size="lg">
          <form className="space-y-4" onSubmit={submitCreate}>
            {createErr && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded text-sm whitespace-pre-line">
                {createErr}
              </div>
            )}

            <Field label="Chọn phòng trọ *">
              <select
                className="input"
                value={createForm.RoomId}
                onChange={(e) =>
                  setCreateForm((s) => ({ ...s, RoomId: e.target.value }))
                }
                required
              >
                {rooms.map((rm) => (
                  <option key={rm.roomId} value={rm.roomId}>
                    {rm.roomName}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Họ & tên đệm *">
                <input
                  className="input"
                  value={createForm.FirstName}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, FirstName: e.target.value }))
                  }
                  required
                />
              </Field>
              <Field label="Tên *">
                <input
                  className="input"
                  value={createForm.LastName}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, LastName: e.target.value }))
                  }
                  required
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Số điện thoại">
                <input
                  className="input"
                  value={createForm.TenantPhoneNumber}
                  onChange={(e) =>
                    setCreateForm((s) => ({
                      ...s,
                      TenantPhoneNumber: e.target.value,
                    }))
                  }
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  className="input"
                  value={createForm.Email}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, Email: e.target.value }))
                  }
                  placeholder="tenant@gmail.com"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Số CMND / CCCD">
                <input
                  className="input"
                  value={createForm.Idnumber}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, Idnumber: e.target.value }))
                  }
                />
              </Field>

              <Field label="Ngày sinh">
                <input
                  type="date"
                  className="input"
                  value={createForm.BirthDate}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, BirthDate: e.target.value }))
                  }
                />
              </Field>

              <Field label="Giá thuê/tháng (₫) *">
                <input
                  type="number"
                  min="0"
                  className="input"
                  value={createForm.RentPrice}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, RentPrice: e.target.value }))
                  }
                  required
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Hình thức thanh toán">
                <select
                  className="input"
                  value={createForm.PaymentType}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, PaymentType: e.target.value }))
                  }
                >
                  <option value={0}>Hàng tháng</option>
                  <option value={1}>3 tháng/lần</option>
                  <option value={2}>6 tháng/lần</option>
                  <option value={3}>1 năm (trả 1 lần)</option>
                </select>
              </Field>

              <Field label="Ngày bắt đầu thuê *">
                <input
                  type="date"
                  className="input"
                  value={createForm.RentDate}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, RentDate: e.target.value }))
                  }
                  required
                />
              </Field>

              <Field label="Ngày hết hạn">
                <input
                  type="date"
                  className="input"
                  value={createForm.ExpireDate}
                  onChange={(e) =>
                    setCreateForm((s) => ({ ...s, ExpireDate: e.target.value }))
                  }
                />
              </Field>
            </div>

            <Field label="Ghi chú (nội quy, cọc, vật dụng bàn giao...)">
              <textarea
                rows={3}
                className="input"
                value={createForm.Note}
                onChange={(e) =>
                  setCreateForm((s) => ({ ...s, Note: e.target.value }))
                }
              />
            </Field>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="btn-ghost"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={creating}
                className="btn-primary flex-1"
              >
                {creating ? "Đang tạo hợp đồng..." : "Tạo hợp đồng ngay"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Modal */}
      {editOpen && (
  <Modal title="Chỉnh sửa hợp đồng" onClose={() => setEditOpen(false)} size="lg">
    <form className="space-y-4" onSubmit={submitEdit}>
      {editErr && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded text-sm whitespace-pre-line">
          {editErr}
        </div>
      )}

      <Field label="Phòng *">
        <select
          className="input"
          value={editForm.RoomId}
          onChange={(e) =>
            setEditForm((s) => ({ ...s, RoomId: e.target.value }))
          }
          required
        >
          {rooms.map((rm) => (
            <option key={rm.roomId} value={rm.roomId}>
              {rm.roomName}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Họ *">
          <input
            className="input"
            value={editForm.FirstName}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, FirstName: e.target.value }))
            }
            required
          />
        </Field>
        <Field label="Tên *">
          <input
            className="input"
            value={editForm.LastName}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, LastName: e.target.value }))
            }
            required
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Số điện thoại">
          <input
            className="input"
            value={editForm.TenantPhoneNumber}
            onChange={(e) =>
              setEditForm((s) => ({
                ...s,
                TenantPhoneNumber: e.target.value,
              }))
            }
          />
        </Field>
        <Field label="Email">
          <input
            type="email"
            className="input"
            value={editForm.Email}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, Email: e.target.value }))
            }
            placeholder="tenant@gmail.com"
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Số CMND/CCCD">
          <input
            className="input"
            value={editForm.Idnumber}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, Idnumber: e.target.value }))
            }
          />
        </Field>
        <Field label="Ngày sinh">
          <input
            type="date"
            className="input"
            value={editForm.BirthDate}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, BirthDate: e.target.value }))
            }
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Field label="Ngày thuê">
          <input
            type="date"
            className="input"
            value={editForm.RentDate}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, RentDate: e.target.value }))
            }
          />
        </Field>
        <Field label="Giá thuê">
          <input
            type="number"
            min="0"
            className="input"
            value={editForm.RentPrice}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, RentPrice: e.target.value }))
            }
          />
        </Field>
        <Field label="Ngày hết hạn">
          <input
            type="date"
            className="input"
            value={editForm.ExpireDate}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, ExpireDate: e.target.value }))
            }
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Field label="Trạng thái hợp đồng">
          <select
            className="input"
            value={editForm.Status}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, Status: e.target.value }))
            }
          >
            <option value={1}>Đang thuê</option>
            <option value={2}>Đã kết thúc</option>
          </select>
        </Field>

        <Field label="Hình thức thanh toán">
          <select
            className="input"
            value={editForm.PaymentType}
            onChange={(e) =>
              setEditForm((s) => ({
                ...s,
                PaymentType: e.target.value,
              }))
            }
          >
            <option value={0}>Theo tháng</option>
            <option value={1}>3 tháng</option>
            <option value={2}>6 tháng</option>
            <option value={3}>1 năm</option>
          </select>
        </Field>

        <Field label="Tình trạng thanh toán">
          <select
            className="input"
            value={editForm.PaymentStatus}
            onChange={(e) =>
              setEditForm((s) => ({
                ...s,
                PaymentStatus: e.target.value,
              }))
            }
          >
            <option value={0}>Chưa thanh toán</option>
            <option value={1}>Đã thanh toán</option>
            <option value={2}>Quá hạn</option>
          </select>
        </Field>
      </div>

      <Field label="Ghi chú">
        <textarea
          rows={3}
          className="input"
          value={editForm.Note}
          onChange={(e) =>
            setEditForm((s) => ({ ...s, Note: e.target.value }))
          }
        />
      </Field>

      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={() => setEditOpen(false)}
          className="btn-ghost"
        >
          Hủy bỏ
        </button>
        <button
          type="submit"
          disabled={editSaving}
          className="btn-primary flex-1"
        >
          {editSaving ? "Đang lưu..." : "Lưu thay đổi"}
        </button>
      </div>
    </form>
  </Modal>
)}

      {/* local styles like other pages */}
      <style>{`
        .input{
          width:100%;
          border:1px solid #cbd5e1;
          border-radius:0.9rem;
          padding:0.6rem 0.9rem;
          font-size:0.875rem;
          outline:none;
          transition:all .15s ease;
          background:white;
        }
        .input:focus{
          box-shadow:0 0 0 3px rgba(124,58,237,.2);
          border-color:#8b5cf6;
        }
        .btn-primary{
          padding:0.7rem 1rem;
          border-radius:0.9rem;
          font-size:0.875rem;
          font-weight:700;
          color:white;
          background:linear-gradient(90deg,#7c3aed,#4f46e5);
          box-shadow:0 8px 20px rgba(79,70,229,.25);
          transition:all .2s ease;
        }
        .btn-primary:hover{
          transform:translateY(-1px);
          background:linear-gradient(90deg,#6d28d9,#4338ca);
          box-shadow:0 12px 26px rgba(79,70,229,.35);
        }
        .btn-primary:disabled{ opacity:.6; cursor:not-allowed; transform:none; }
        .btn-ghost{
          padding:0.7rem 1rem;
          border-radius:0.9rem;
          font-size:0.875rem;
          font-weight:700;
          border:1px solid #cbd5e1;
          background:white;
        }
        .btn-ghost:hover{ background:#f8fafc; }

        .chip{
          padding:.35rem .7rem;
          border-radius:9999px;
          font-size:.75rem;
          font-weight:600;
          border:1px solid;
          transition:all .15s ease;
          background:white;
        }
        .chip-emerald{ color:#047857; border-color:#a7f3d0; }
        .chip-emerald:hover{ background:#ecfdf5; }

        .chip-indigo{ color:#4338ca; border-color:#c7d2fe; }
        .chip-indigo:hover{ background:#eef2ff; }

        .chip-purple{ color:#6d28d9; border-color:#e9d5ff; }
        .chip-purple:hover{ background:#f5f3ff; }

        .chip-rose{ color:#be123c; border-color:#fecdd3; }
        .chip-rose:hover{ background:#fff1f2; }

        .chip-disabled{
          color:#94a3b8;
          border-color:#e2e8f0;
          cursor:not-allowed;
          background:#f8fafc;
        }
      `}</style>
    </main>
  );
}

/* ---------------- small UI components ---------------- */

function Modal({ title, onClose, children, size = "md" }) {
  const maxW =
    size === "sm"
      ? "max-w-md"
      : size === "lg"
        ? "max-w-4xl"
        : "max-w-2xl";

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        className={`bg-white rounded-2xl shadow-2xl w-full ${maxW} max-h-[90vh] flex flex-col overflow-hidden`}
      >
        {/* header fixed */}
        <div className="shrink-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-800">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            ✕
          </button>
        </div>

        {/* body scroll */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function Item({ label, value }) {
  return (
    <div>
      <div className="text-slate-500 text-xs mb-0.5">{label}</div>
      <div className="font-medium text-slate-800">{value ?? "—"}</div>
    </div>
  );
}

/* ---------------- icons ---------------- */

function ContractIcon() {
  return (
    <svg
      className="w-7 h-7 text-white"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    </svg>
  );
}
function ContractListIcon() {
  return (
    <svg
      className="w-5 h-5 text-purple-600"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"
      />
    </svg>
  );
}
function FilterIcon() {
  return (
    <svg
      className="w-5 h-5 text-purple-600"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 4h18l-7 8v6l-4 2v-8L3 4z"
      />
    </svg>
  );
}
