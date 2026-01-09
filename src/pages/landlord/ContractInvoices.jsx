// src/pages/landlord/ContractInvoices.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import { getContractById } from "../../api/contract";
import {
  listInvoicesByContract,
  createInvoice,
  updateInvoice,
  deleteInvoice,
} from "../../api/invoice";

import { getRoomById } from "../../api/room";
import { getPropertyById } from "../../api/property";
import { isLoggedIn } from "../../auth/auth";

export default function ContractInvoices() {
  const { contractId } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);

  const [contract, setContract] = useState(null);
  const [prices, setPrices] = useState({ electPrice: 0, waterPrice: 0 });

  const [pageData, setPageData] = useState({
    data: [],
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
  });
  const [page, setPage] = useState(1);

  // modals
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewData, setViewData] = useState(null);

  const [err, setErr] = useState("");
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const blankForm = {
    ContractId: Number(contractId),
    IncludeRoomCost: true,
    RoomCost: 0,
    ElectNumber: 0,
    WaterNumber: 0,
    ElectCost: 0,
    WaterCost: 0,
    OtherCost: 0,
    Note: "",
    Status: false,
  };
  const [form, setForm] = useState(blankForm);

  // ✅ FIX: chỉ load contract + invoices 1 lần, không double fetch
  useEffect(() => {
    (async () => {
      try {
        if (!isLoggedIn()) {
          toast.info("Please sign in.");
          nav("/signin");
          return;
        }
        await loadContractAndPrices();
        // setPage(1) sẽ trigger effect loadInvoices
        setPage(1);
      } catch (e) {
        toast.error(e?.message || "Failed to load invoices.");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line
  }, [contractId]);

  useEffect(() => {
    loadInvoices(page);
    // eslint-disable-next-line
  }, [page]);

  async function loadContractAndPrices() {
    const c = await getContractById(contractId);
    setContract(c);

    const room = await getRoomById(c.roomId);
    const prop = await getPropertyById(room.propertyId);

    setPrices({
      electPrice: prop.electPrice ?? prop.ElectPrice ?? 0,
      waterPrice: prop.waterPrice ?? prop.WaterPrice ?? 0,
    });
  }

  async function loadInvoices(p) {
    const res = await listInvoicesByContract(contractId, {
      page: p,
      pageSize: 10,
    });
    setPageData(res);
    // nếu backend trả currentPage khác -> đồng bộ lại
    if (res?.currentPage && res.currentPage !== p) setPage(res.currentPage);
  }

  const invoices = useMemo(() => pageData.data || [], [pageData]);

  function recalc(next) {
    const electNumber = Number(next.ElectNumber || 0);
    const waterNumber = Number(next.WaterNumber || 0);
    const electCost = electNumber * Number(prices.electPrice || 0);
    const waterCost = waterNumber * Number(prices.waterPrice || 0);

    return {
      ...next,
      ElectNumber: electNumber,
      WaterNumber: waterNumber,
      ElectCost: electCost,
      WaterCost: waterCost,
    };
  }

  function openCreate() {
    if (!contract) return;
    setErr("");
    const base = { ...blankForm, RoomCost: contract.rentPrice || 0 };
    setForm(recalc(base));
    setCreateOpen(true);
  }

  function openEdit(inv) {
    if (inv.status) {
      toast.info("Hóa đơn đã Paid, không thể chỉnh sửa.");
      return;
    }
    setErr("");
    setForm({
      InvoiceId: inv.invoiceId,
      ContractId: inv.contractId,
      IncludeRoomCost: Number(inv.roomCost) > 0,
      RoomCost: inv.roomCost,
      ElectNumber: inv.electNumber,
      WaterNumber: inv.waterNumber,
      ElectCost: inv.electCost,
      WaterCost: inv.waterCost,
      OtherCost: inv.otherCost,
      Note: inv.note,
      Status: inv.status,
    });
    setEditOpen(true);
  }

  function openView(inv) {
    setViewData(inv);
    setViewOpen(true);
  }

  async function submitCreate() {
    setErr("");
    setCreating(true);
    try {
      const payload = {
        ContractId: Number(contractId),
        RoomCost: form.IncludeRoomCost ? Number(form.RoomCost || 0) : 0,
        ElectNumber: Number(form.ElectNumber || 0),
        WaterNumber: Number(form.WaterNumber || 0),
        ElectCost: Number(form.ElectCost || 0),
        WaterCost: Number(form.WaterCost || 0),
        OtherCost: Number(form.OtherCost || 0),
        Note: form.Note?.trim() || "",
        Status: !!form.Status,
      };

      await createInvoice(payload);
      toast.success("Invoice created.");
      setCreateOpen(false);
      await loadInvoices(page);
    } catch (e) {
      setErr(e?.body?.message || e?.message || "Create failed.");
    } finally {
      setCreating(false);
    }
  }

  async function submitEdit() {
    setErr("");
    setSaving(true);
    try {
      const payload = {
        RoomCost: form.IncludeRoomCost ? Number(form.RoomCost || 0) : 0,
        ElectNumber: Number(form.ElectNumber || 0),
        WaterNumber: Number(form.WaterNumber || 0),
        ElectCost: Number(form.ElectCost || 0),
        WaterCost: Number(form.WaterCost || 0),
        OtherCost: Number(form.OtherCost || 0),
        Note: form.Note?.trim() || "",
        Status: !!form.Status,
      };
      await updateInvoice(form.InvoiceId, payload);
      toast.success("Invoice updated.");
      setEditOpen(false);
      await loadInvoices(page);
    } catch (e) {
      setErr(e?.body?.message || e?.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function quickMarkPaid(inv) {
    if (inv.status) return;
    try {
      await updateInvoice(inv.invoiceId, {
        RoomCost: Number(inv.roomCost || 0),
        ElectNumber: Number(inv.electNumber || 0),
        WaterNumber: Number(inv.waterNumber || 0),
        ElectCost: Number(inv.electCost || 0),
        WaterCost: Number(inv.waterCost || 0),
        OtherCost: Number(inv.otherCost || 0),
        Note: inv.note || "",
        Status: true,
      });
      toast.success("Marked as paid.");
      await loadInvoices(page);
    } catch (e) {
      toast.error(e?.body?.message || e?.message || "Update failed.");
    }
  }

  async function doDelete(id) {
    if (!window.confirm("Delete invoice?")) return;
    try {
      await deleteInvoice(id);
      toast.success("Deleted.");
      await loadInvoices(page);
    } catch (e) {
      toast.error(e?.body?.message || e?.message || "Delete failed.");
    }
  }

  const totalCostOf = (inv) =>
    Number(inv.roomCost || 0) +
    Number(inv.electCost || 0) +
    Number(inv.waterCost || 0) +
    Number(inv.otherCost || 0);

  const paidCount = invoices.filter((i) => i.status).length;
  const unpaidCount = invoices.length - paidCount;
  const totalSum = invoices.reduce((s, i) => s + totalCostOf(i), 0);

  return (
    <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => nav(-1)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 hover:bg-slate-100 transition-all shadow-sm"
            title="Back"
          >
            <span className="text-lg">←</span>
          </button>

          <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl shadow-lg">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              Hóa đơn
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Hợp đồng <span className="font-semibold">#{contractId}</span>
              {contract?.roomName ? (
                <>
                  {" "}
                  • Phòng{" "}
                  <span className="font-semibold text-slate-800">
                    {contract.roomName}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <button
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all text-sm font-semibold w-full sm:w-auto flex items-center justify-center gap-2"
        >
          <span className="text-lg leading-none">＋</span>
          Tạo hoá đơn
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat
          label="Giá điện"
          value={`₫${Number(prices.electPrice).toLocaleString()}/kWh`}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
            </svg>
          }
        />
        <Stat
          label="Giá nước"
          value={`₫${Number(prices.waterPrice).toLocaleString()}/m³`}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C8 7 6 10 6 13a6 6 0 0012 0c0-3-2-6-6-11z" />
            </svg>
          }
        />
        <Stat
          label="Tiền thuê phòng"
          value={`₫${Number(contract?.rentPrice || 0).toLocaleString()}/Tháng`}
          icon={
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M4 10V4h6l6 6v6H4v-6zm12 0l4-4v14H4v-4h12v-6z" />
            </svg>
          }
        />
      </div>

      {/* Summary bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-sm font-semibold text-slate-800">
          {pageData.totalItems} hóa đơn •{" "}
          <span className="text-emerald-700">{paidCount} đã thanh toán</span> •{" "}
          <span className="text-rose-700">{unpaidCount} chưa thanh toán</span>
        </div>
        <div className="text-sm sm:text-base font-bold text-slate-900">
          Tổng cộng: ₫{Number(totalSum).toLocaleString()}
        </div>
      </div>

      {/* List container */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 bg-slate-50 font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-purple-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6M7 8h10M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            Danh sách hóa đơn
          </div>

          <div className="text-xs text-slate-600 font-normal">
            Page {pageData.currentPage}/{pageData.totalPages}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-14">
            <div className="animate-spin rounded-full h-11 w-11 border-b-2 border-purple-600"></div>
          </div>
        ) : invoices.length === 0 ? (
          <EmptyState onCreate={openCreate} />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <Th>#</Th>
                    <Th>Ngày lập</Th>
                    <Th>Tiền phòng</Th>
                    <Th>Điện</Th>
                    <Th>Nước</Th>
                    <Th>Phí khác</Th>
                    <Th>Tổng tiền</Th>
                    <Th>Trạng thái</Th>
                    <Th>Thao tác</Th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 bg-white">
                  {invoices.map((inv) => {
                    const isPaid = !!inv.status;
                    return (
                      <tr key={inv.invoiceId} className="hover:bg-purple-50/40">
                        <Td className="font-mono text-indigo-600 font-semibold">
                          #{inv.invoiceId}
                        </Td>
                        <Td>
                          {inv.createAt
                            ? String(inv.createAt).substring(0, 10)
                            : "—"}
                        </Td>
                        <Td className="font-semibold">
                          ₫{Number(inv.roomCost || 0).toLocaleString()}
                        </Td>

                        <Td>
                          <div className="text-xs text-slate-500">
                            {inv.electNumber} × ₫
                            {Number(prices.electPrice).toLocaleString()}
                          </div>
                          <div className="font-semibold">
                            ₫{Number(inv.electCost || 0).toLocaleString()}
                          </div>
                        </Td>

                        <Td>
                          <div className="text-xs text-slate-500">
                            {inv.waterNumber} × ₫
                            {Number(prices.waterPrice).toLocaleString()}
                          </div>
                          <div className="font-semibold">
                            ₫{Number(inv.waterCost || 0).toLocaleString()}
                          </div>
                        </Td>

                        <Td>
                          ₫{Number(inv.otherCost || 0).toLocaleString()}
                        </Td>

                        <Td className="font-bold">
                          ₫{totalCostOf(inv).toLocaleString()}
                        </Td>

                        <Td>
                          <Badge on={isPaid} onText="Paid" offText="Unpaid" />
                        </Td>

                        <Td>
                          <div className="flex items-center gap-2">
                            <button className="btn-sm" onClick={() => openView(inv)}>
                              Xem
                            </button>

                            <button
                              className={`btn-sm ${isPaid ? "opacity-50 cursor-not-allowed" : ""}`}
                              onClick={() => openEdit(inv)}
                              disabled={isPaid}
                            >
                              Sửa
                            </button>

                            <button
                              className={`btn-sm ${
                                isPaid
                                  ? "opacity-50 cursor-not-allowed"
                                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              }`}
                              onClick={() => quickMarkPaid(inv)}
                              disabled={isPaid}
                            >
                              Đánh dấu đã thu
                            </button>

                            <button className="btn-sm-danger" onClick={() => doDelete(inv.invoiceId)}>
                              Xóa
                            </button>
                          </div>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {invoices.map((inv) => {
                const isPaid = !!inv.status;
                return (
                  <div key={inv.invoiceId} className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-mono text-indigo-600 font-semibold text-sm">
                        #{inv.invoiceId}
                      </div>
                      <Badge on={isPaid} onText="Paid" offText="Unpaid" />
                    </div>

                    <div className="text-xs text-slate-500">
                      {inv.createAt
                        ? String(inv.createAt).substring(0, 10)
                        : "—"}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <Info
                        label="Room"
                        value={`₫${Number(inv.roomCost || 0).toLocaleString()}`}
                      />
                      <Info
                        label="Elect"
                        value={`₫${Number(inv.electCost || 0).toLocaleString()}`}
                        sub={`${inv.electNumber} × ₫${Number(
                          prices.electPrice
                        ).toLocaleString()}`}
                      />
                      <Info
                        label="Water"
                        value={`₫${Number(inv.waterCost || 0).toLocaleString()}`}
                        sub={`${inv.waterNumber} × ₫${Number(
                          prices.waterPrice
                        ).toLocaleString()}`}
                      />
                      <Info
                        label="Other"
                        value={`₫${Number(inv.otherCost || 0).toLocaleString()}`}
                      />
                    </div>

                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border">
                      <span className="text-xs text-slate-500">Total</span>
                      <span className="font-bold">
                        ₫{totalCostOf(inv).toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button className="btn-sm w-full" onClick={() => openView(inv)}>
                        View
                      </button>

                      <button
                        className={`btn-sm w-full ${isPaid ? "opacity-50 cursor-not-allowed" : ""}`}
                        onClick={() => openEdit(inv)}
                        disabled={isPaid}
                      >
                        Edit
                      </button>

                      <button
                        className={`btn-sm w-full ${
                          isPaid
                            ? "opacity-50 cursor-not-allowed"
                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        }`}
                        onClick={() => quickMarkPaid(inv)}
                        disabled={isPaid}
                      >
                        Mark Paid
                      </button>

                      <button
                        className="btn-sm-danger w-full"
                        onClick={() => doDelete(inv.invoiceId)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && pageData.totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-200 text-sm bg-white">
            <button
              className="btn-sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              ← Prev
            </button>
            <span className="text-slate-700">
              Page <span className="font-semibold">{pageData.currentPage}</span> /{" "}
              {pageData.totalPages}
            </span>
            <button
              className="btn-sm"
              onClick={() => setPage((p) => Math.min(pageData.totalPages, p + 1))}
              disabled={page >= pageData.totalPages}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* View modal */}
      {viewOpen && viewData && (
        <Modal title={`Invoice #${viewData.invoiceId}`} onClose={() => setViewOpen(false)}>
          <InvoiceView inv={viewData} />
        </Modal>
      )}

      {/* Create modal */}
      {createOpen && (
        <Modal title="Tạo hóa đơn tiền trọ mới" onClose={() => setCreateOpen(false)}>
          <InvoiceForm
            mode="create"
            form={form}
            setForm={(fnOrObj) => {
              const next = typeof fnOrObj === "function" ? fnOrObj(form) : fnOrObj;
              setForm(recalc(next));
            }}
            prices={prices}
            rentPrice={contract?.rentPrice || 0}
            err={err}
            onSubmit={submitCreate}
            submitting={creating}
          />
        </Modal>
      )}

      {/* Edit modal */}
      {editOpen && (
  <Modal 
    title={`Chỉnh sửa hóa đơn #${form.InvoiceId}`} 
    onClose={() => setEditOpen(false)}
  >
    <InvoiceForm
      mode="edit"
      form={form}
      setForm={(fnOrObj) => {
        const next = typeof fnOrObj === "function" ? fnOrObj(form) : fnOrObj;
        setForm(recalc(next));
      }}
      prices={prices}
      rentPrice={contract?.rentPrice || 0}
      err={err}
      onSubmit={submitEdit}
      submitting={saving}
      // Nếu trong InvoiceForm có các label tiếng Anh, bạn có thể truyền thêm prop để Việt hóa toàn bộ ở đây
      // ví dụ: vietnamese={true}
    />
  </Modal>
)}
    </main>
  );
}

/* ---------------- Sub components ---------------- */

function EmptyState({ onCreate }) {
  return (
    <div className="p-10 sm:p-14 text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 grid place-items-center shadow-sm">
        <svg className="w-7 h-7 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M9 12h6m-6 4h6M7 8h10M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
      <h4 className="mt-4 text-base sm:text-lg font-semibold text-slate-800">
        Chưa có hóa đơn nào.
      </h4>
      <p className="mt-1 text-sm text-slate-600">
        Tạo hóa đơn đầu tiên cho hợp đồng này.
      </p>
      <button onClick={onCreate} className="mt-4 btn-primary">
        ＋ Tạo hoá đơn
      </button>
    </div>
  );
}

function InvoiceForm({ mode, form, setForm, prices, rentPrice, err, onSubmit, submitting }) {
  const total =
    Number(form.IncludeRoomCost ? form.RoomCost : 0) +
    Number(form.ElectCost || 0) +
    Number(form.WaterCost || 0) +
    Number(form.OtherCost || 0);

  return (
    <div className="space-y-4">
      {err && (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          {err}
        </div>
      )}

      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={!!form.IncludeRoomCost}
          onChange={(e) => setForm((s) => ({ ...s, IncludeRoomCost: e.target.checked }))}
          className="w-4 h-4 accent-indigo-600"
        />
        Bao gồm chi phí thuê nhà
      </label>

      {form.IncludeRoomCost && (
        <Field label="Chi phí thuê phòng">
          <input
            type="number"
            className="input"
            value={form.RoomCost}
            onChange={(e) => setForm((s) => ({ ...s, RoomCost: e.target.value }))}
            placeholder={rentPrice}
          />
          <Hint>Mặc định: ₫{Number(rentPrice).toLocaleString()}</Hint>
        </Field>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field
          label={`Số điện (kWh) × ₫${Number(prices.electPrice).toLocaleString()}`}
        >
          <input
            type="number"
            className="input"
            value={form.ElectNumber}
            onChange={(e) => setForm((s) => ({ ...s, ElectNumber: e.target.value }))}
          />
        </Field>

        <Field label="Giá điện">
          <input type="number" className="input bg-slate-50" value={form.ElectCost} readOnly />
        </Field>

        <Field
          label={`Số nước (m³) × ₫${Number(prices.waterPrice).toLocaleString()}`}
        >
          <input
            type="number"
            className="input"
            value={form.WaterNumber}
            onChange={(e) => setForm((s) => ({ ...s, WaterNumber: e.target.value }))}
          />
        </Field>

        <Field label="Giá nước">
          <input type="number" className="input bg-slate-50" value={form.WaterCost} readOnly />
        </Field>
      </div>

      <Field label="chi phí khác">
        <input
          type="number"
          className="input"
          value={form.OtherCost}
          onChange={(e) => setForm((s) => ({ ...s, OtherCost: e.target.value }))}
        />
      </Field>

      <Field label="Ghi chú ">
        <textarea
          className="input min-h-[90px]"
          value={form.Note}
          onChange={(e) => setForm((s) => ({ ...s, Note: e.target.value }))}
        />
      </Field>

      {(mode === "edit" || mode === "create") && (
        <Field label="Trạng thái">
          <select
            className="input"
            value={form.Status ? 1 : 0}
            onChange={(e) => setForm((s) => ({ ...s, Status: e.target.value === "1" }))}
          >
            <option value={0}>chưa thanh toán</option>
            <option value={1}>Đã thanh toán </option>
          </select>
        </Field>
      )}

      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border">
        <div className="text-sm text-slate-600">Tổng cộng</div>
        <div className="text-xl font-extrabold text-slate-900">
          ₫{Number(total).toLocaleString()}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button className="btn-primary" onClick={onSubmit} disabled={submitting}>
          {submitting
            ? "Đang lưu..."
            : mode === "create"
            ? "Tạo hóa đơn"
            : "Lưu thay đổi"}
        </button>
      </div>
    </div>
  );
}

function InvoiceView({ inv }) {
  const total =
    Number(inv.roomCost || 0) +
    Number(inv.electCost || 0) +
    Number(inv.waterCost || 0) +
    Number(inv.otherCost || 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
      <Item label="Tiền phòng" value={`₫${Number(inv.roomCost).toLocaleString()}`} />
      <Item label="Tiền điện" value={`${inv.electNumber} → ₫${Number(inv.electCost).toLocaleString()}`} />
      <Item label="Tiền nước" value={`${inv.waterNumber} → ₫${Number(inv.waterCost).toLocaleString()}`} />
      <Item label="Phí dịch vụ khác" value={`₫${Number(inv.otherCost).toLocaleString()}`} />
      <Item label="Trạng thái" value={inv.status ? "Đã thanh toán" : "Chưa thanh toán "} />
      <div className="md:col-span-2">
        <div className="text-xs text-slate-500 mb-1">Ghi chú (nếu có)</div>
        <div className="border rounded-xl p-3 bg-slate-50 min-h-[60px]">
          {inv.note || "Không có ghi chú"}
        </div>
      </div>
      <div className="md:col-span-2 flex justify-between p-3 rounded-xl bg-slate-50 border">
        <div>Tổng cộng phải thu</div>
        <div className="font-extrabold">₫{Number(total).toLocaleString()}</div>
      </div>
    </div>
  );
}

/* ---------------- Small UI ---------------- */

function Th({ children }) {
  return (
    <th className="text-left font-semibold px-6 py-3 text-[11px] uppercase tracking-wide text-slate-500 whitespace-nowrap">
      {children}
    </th>
  );
}
function Td({ children, className = "" }) {
  return <td className={`px-6 py-4 align-top text-sm ${className}`}>{children}</td>;
}
function Field({ label, children }) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
function Hint({ children }) {
  return <div className="text-[11px] text-slate-500">{children}</div>;
}
function Item({ label, value }) {
  return (
    <div>
      <div className="text-slate-500 text-xs mb-0.5">{label}</div>
      <div className="font-semibold text-slate-800">{value ?? "—"}</div>
    </div>
  );
}
function Info({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-slate-200 p-2.5 bg-white shadow-sm">
      <div className="text-[11px] text-slate-500">{label}</div>
      {sub && <div className="text-[10px] text-slate-400">{sub}</div>}
      <div className="font-semibold text-slate-800 text-sm mt-0.5">{value}</div>
    </div>
  );
}
function Stat({ label, value, icon }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 grid place-items-center">
          {icon}
        </span>
        {label}
      </div>
      <div className="font-bold mt-2 text-slate-900">{value}</div>
    </div>
  );
}
function Badge({ on, onText = "Paid", offText = "Unpaid" }) {
  return (
    <span
      className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold ${
        on
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-rose-50 text-rose-700 border-rose-200"
      }`}
    >
      {on ? onText : offText}
    </span>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0">
          <h3 className="text-lg sm:text-xl font-bold text-slate-800">{title}</h3>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-white/80 grid place-items-center text-slate-600 hover:text-slate-800"
          >
            ✕
          </button>
        </div>
        <div className="p-5 sm:p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>

      <style>{`
        .input{
          width:100%;
          border:1px solid #cbd5e1;
          border-radius:0.9rem;
          padding:0.65rem 0.9rem;
          font-size:0.875rem;
          outline:none;
          transition:all .15s ease;
          background:white;
        }
        .input:focus{
          box-shadow:0 0 0 3px rgba(124,58,237,.2);
          border-color:#8b5cf6;
        }
        .btn-sm{
          padding:0.45rem 0.9rem;
          border-radius:0.75rem;
          font-size:0.75rem;
          font-weight:700;
          border:1px solid #cbd5e1;
          background:white;
          transition:all .15s ease;
          white-space:nowrap;
        }
        .btn-sm:hover{ background:#f8fafc; border-color:#a1a1aa; }
        .btn-sm-danger{
          padding:0.45rem 0.9rem;
          border-radius:0.75rem;
          font-size:0.75rem;
          font-weight:700;
          border:1px solid #fecaca;
          color:#b91c1c;
          background:#fff1f2;
          transition:all .15s ease;
          white-space:nowrap;
        }
        .btn-sm-danger:hover{ background:#ffe4e6; }
        .btn-primary{
          padding:0.6rem 1.1rem;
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
        .btn-primary:disabled{
          opacity:.6; cursor:not-allowed; transform:none;
        }
      `}</style>
    </div>
  );
}
