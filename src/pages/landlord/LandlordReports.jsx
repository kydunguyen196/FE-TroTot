// src/pages/landlord/LandlordReports.jsx
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { landlordMyReport } from "../../api/reportStatistic";
import { getCurrentPack } from "../../api/service";

/* ================== helpers ================== */
const fmtVnd = (n) =>
  (Number(n) || 0).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " đ";
const safeNum = (v) => Number(v) || 0;

export default function LandlordReports() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [currentPack, setCurrentPack] = useState(null);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  async function loadReport(opts = {}) {
    setLoading(true);
    try {
      const res = await landlordMyReport(opts);
      setData(res?.data ?? res);
    } catch (e) {
      const msg = e?.body?.message || e?.message || "Không lấy được báo cáo.";
      toast.error(msg);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  async function loadPack() {
    try {
      const res = await getCurrentPack();
      setCurrentPack(res?.data ?? res);
    } catch {
      setCurrentPack(null);
    }
  }

  useEffect(() => {
    loadReport();
    loadPack();
  }, []);

  const summary = data?.summary || {};
  const hasPack = !!currentPack?.hasActivePackage;
  const packData = currentPack?.data;

  const rows = [
    {
      key: "totalProperties",
      label: "Properties active",
      value: safeNum(summary.totalProperties),
      type: "count",
      sub: "Nhà trọ đang hoạt động",
    },
    {
      key: "totalRooms",
      label: "Rooms active",
      value: safeNum(summary.totalRooms),
      type: "count",
      sub: "Số phòng hiện có",
    },
    {
      key: "totalActivePosts",
      label: "Posts đang hiển thị",
      value: safeNum(summary.totalActivePosts),
      type: "count",
      sub: "Bài đăng đang active",
    },
    {
      key: "totalPendingPosts",
      label: "Posts pending",
      value: safeNum(summary.totalPendingPosts),
      type: "count",
      sub: "Chờ duyệt",
    },
    {
      key: "totalRejectedPosts",
      label: "Posts rejected",
      value: safeNum(summary.totalRejectedPosts),
      type: "count",
      sub: "Bị từ chối",
    },
    {
      key: "totalActiveContracts",
      label: "Hợp đồng active",
      value: safeNum(summary.totalActiveContracts),
      type: "count",
    },
    {
      key: "totalPaidInvoices",
      label: "Hóa đơn đã thanh toán",
      value: safeNum(summary.totalPaidInvoices),
      type: "count",
    },
    {
      key: "totalRevenue",
      label: "Doanh thu hóa đơn",
      value: safeNum(summary.totalRevenue),
      type: "money",
    },
    {
      key: "totalSpent",
      label: "Tổng chi tiêu mua gói",
      value: safeNum(summary.totalSpent),
      type: "money",
    },
    {
      key: "transactionCount",
      label: "Số giao dịch thành công",
      value: safeNum(summary.transactionCount),
      type: "count",
    },
  ];

  const countChart = useMemo(
    () =>
      rows
        .filter((r) => r.type === "count")
        .map((r) => ({ name: r.label, value: safeNum(r.value) })),
    [rows]
  );
  const moneyChart = useMemo(
    () =>
      rows
        .filter((r) => r.type === "money")
        .map((r) => ({ name: r.label, value: safeNum(r.value) })),
    [rows]
  );

  return (
    <div className="min-h-screen bg-slate-50 overflow-x-hidden">
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
        {/* ===== Header + Filter ===== */}
        <HeaderBlock
          title="Báo cáo hoạt động của tôi"
          subtitle={`${data?.period?.fromDate || "Từ trước đến nay"} → ${
            data?.period?.toDate || "Đến nay"
          }`}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadReport({
                fromDate: fromDate || null,
                toDate: toDate || null,
              });
            }}
            className="flex flex-col sm:flex-row flex-wrap gap-2 items-end"
          >
            <DateInput label="Từ ngày" value={fromDate} onChange={setFromDate} />
            <DateInput label="Đến ngày" value={toDate} onChange={setToDate} />

            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-orange-600 text-white text-sm font-semibold shadow-sm hover:bg-orange-700"
            >
              Lọc báo cáo
            </button>

            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
                loadReport();
              }}
              className="h-10 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Reset
            </button>
          </form>
        </HeaderBlock>

        {loading ? (
          <LoadingSpinner color="orange" />
        ) : !data ? (
          <EmptyState />
        ) : (
          <>
            {/* ===== Summary Cards ===== */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
              <StatCard
                title="Properties active"
                value={safeNum(summary.totalProperties)}
                sub="Nhà trọ đang hoạt động"
                tone="emerald"
              />
              <StatCard
                title="Rooms active"
                value={safeNum(summary.totalRooms)}
                sub="Số phòng hiện có"
                tone="cyan"
              />
              <StatCard
                title="Posts hiển thị"
                value={safeNum(summary.totalActivePosts)}
                sub="Bài đăng đang active"
                tone="indigo"
              />
              <StatCard
                title="Posts pending"
                value={safeNum(summary.totalPendingPosts)}
                sub="Chờ duyệt"
                tone="amber"
              />
              <StatCard
                title="Posts rejected"
                value={safeNum(summary.totalRejectedPosts)}
                sub="Bị từ chối"
                tone="rose"
              />
              <StatCard
                title="Tổng chi tiêu"
                value={fmtVnd(summary.totalSpent)}
                sub="Mua gói trong kỳ"
                tone="orange"
              />
            </div>

            {/* ===== Charts row ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <ChartCard
                title="Xu hướng hoạt động (Counts)"
                subtitle="So sánh tương đối giữa các chỉ số số lượng"
              >
                {countChart.every((d) => d.value === 0) ? (
                  <EmptyChart />
                ) : (
                  <PrettyAreaChart data={countChart} tone="indigo" />
                )}
              </ChartCard>

              <ChartCard
                title="Tỷ trọng tài chính"
                subtitle="So sánh doanh thu hóa đơn và chi tiêu mua gói"
              >
                {moneyChart.every((d) => d.value === 0) ? (
                  <EmptyChart />
                ) : (
                  <PrettyDonut data={moneyChart} />
                )}
              </ChartCard>

              <ChartCard
                title="So sánh hoạt động (Bar)"
                subtitle="Cột cao hơn nghĩa là chỉ số lớn hơn"
              >
                {countChart.every((d) => d.value === 0) ? (
                  <EmptyChart />
                ) : (
                  <PrettyBarChart data={countChart} tone="indigo" />
                )}
              </ChartCard>
            </div>

            {/* ===== Stats Detail (NO horizontal scroll) ===== */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50">
                <h2 className="text-lg font-semibold text-slate-800">
                  Bảng thống kê hoạt động
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chi tiết các chỉ số trong kỳ lọc
                </p>
              </div>

              {/* ✅ MOBILE: list card, không table */}
              <div className="md:hidden divide-y divide-slate-100">
                {rows.map((r, i) => (
                  <RowCardMobile key={r.key || i} row={r} />
                ))}
              </div>

              {/* ✅ DESKTOP: table 2 cột, không overflow-x */}
              <div className="hidden md:block">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="text-left px-6 py-3">Chỉ số</th>
                      <th className="text-right px-6 py-3 w-56">Giá trị</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r, i) => (
                      <tr key={r.key || i} className="hover:bg-slate-50">
                        <td className="px-6 py-3 font-medium text-slate-800">
                          <div className="leading-snug">
                            <div>{r.label}</div>
                            {r.sub && (
                              <div className="text-xs text-slate-500 mt-0.5">
                                {r.sub}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-3 text-right text-slate-700 font-semibold">
                          {r.type === "money" ? fmtVnd(r.value) : r.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ===== Current Pack ===== */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-slate-800">
                    Gói dịch vụ hiện tại
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Thông tin gói bạn đang sử dụng
                  </p>
                </div>
                <button
                  onClick={loadPack}
                  className="shrink-0 px-3 py-1.5 text-xs rounded-lg border border-slate-300 hover:bg-white bg-slate-50 text-slate-700"
                >
                  Làm mới
                </button>
              </div>

              <div className="p-4 sm:p-6">
                {!hasPack ? (
                  <div className="text-sm text-slate-600">
                    Bạn chưa có gói dịch vụ nào đang hoạt động.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                    <Info label="Tên gói" value={packData?.serviceName} />
                    <Info label="Ngày hết hạn" value={packData?.expireDate} />
                    <Info
                      label="Số bài còn lại"
                      value={packData?.availablePostLeft}
                    />
                    <Info
                      label="Còn lại"
                      value={`${packData?.remainingDays ?? 0} ngày`}
                    />
                  </div>
                )}

                {currentPack?.tip && (
                  <div className="mt-4 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    {currentPack.tip}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ================== UI components ================== */

function HeaderBlock({ title, subtitle, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
      </div>
      <div className="w-full lg:w-auto">{children}</div>
    </div>
  );
}

function DateInput({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 mb-1">
        {label}
      </label>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 border border-slate-300 rounded-xl px-3 text-sm bg-white"
      />
    </div>
  );
}

function LoadingSpinner({ color = "orange" }) {
  const border = color === "orange" ? "border-orange-600" : "border-indigo-600";
  return (
    <div className="flex items-center justify-center py-16">
      <div
        className={`animate-spin rounded-full h-12 w-12 border-b-2 ${border}`}
      />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4">
      Không có dữ liệu báo cáo.
    </div>
  );
}

function StatCard({ title, value, sub, tone = "indigo" }) {
  const toneMap = {
    emerald: "from-emerald-500 to-teal-500",
    cyan: "from-cyan-500 to-sky-500",
    indigo: "from-indigo-500 to-purple-500",
    amber: "from-amber-500 to-orange-500",
    rose: "from-rose-500 to-pink-500",
    orange: "from-orange-500 to-amber-500",
  };
  const grad = toneMap[tone] || toneMap.indigo;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex items-center justify-between gap-3 min-h-[92px]">
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-slate-400">
          {title}
        </p>
        <p className="mt-1 text-2xl font-bold text-slate-900 break-words">
          {value ?? 0}
        </p>
        {!!sub && (
          <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>
        )}
      </div>
      <div
        className={`w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br ${grad} shadow`}
      />
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="border border-slate-200 rounded-xl p-3 sm:p-4 bg-white">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900 break-words">
        {value ?? "—"}
      </p>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
      <div className="mb-3">
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        {!!subtitle && (
          <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
        )}
      </div>
      <div className="h-56">{children}</div>
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="h-full flex items-center justify-center text-sm text-slate-500">
      Không có dữ liệu để vẽ biểu đồ
    </div>
  );
}

/* ===== Mobile row card (replaces table on small screens) ===== */
function RowCardMobile({ row }) {
  return (
    <div className="p-4 bg-white space-y-1">
      <div className="text-sm font-semibold text-slate-800 leading-snug">
        {row.label}
      </div>
      {row.sub && (
        <div className="text-xs text-slate-500 leading-snug">{row.sub}</div>
      )}
      <div className="pt-1 text-right">
        <span className="inline-flex px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900">
          {row.type === "money" ? fmtVnd(row.value) : row.value}
        </span>
      </div>
    </div>
  );
}

/* ================== Charts (no libs) ================== */

function PrettyAreaChart({ data, tone = "indigo" }) {
  const w = 600,
    h = 220,
    pad = 34;
  const max = Math.max(...data.map((d) => safeNum(d.value)), 1);

  const xMap = (i) =>
    pad + (i / (data.length - 1 || 1)) * (w - pad * 2);
  const yMap = (v) =>
    h - pad - (safeNum(v) / max) * (h - pad * 2);

  const pts = data.map((d, i) => `${xMap(i)},${yMap(d.value)}`).join(" ");
  const area = `${pts} ${w - pad},${h - pad} ${pad},${h - pad}`;

  const stroke = tone === "emerald" ? "text-emerald-600" : "text-indigo-600";
  const fill = tone === "emerald" ? "fill-emerald-100" : "fill-indigo-100";

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full">
      <polygon points={area} className={`${fill}`} opacity="0.95" />
      <polyline
        className={`${stroke}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        points={pts}
      />
      {data.map((d, i) => (
        <circle
          key={i}
          cx={xMap(i)}
          cy={yMap(d.value)}
          r="4"
          className={stroke.replace("text-", "fill-")}
        />
      ))}
    </svg>
  );
}

function PrettyBarChart({ data, tone = "indigo" }) {
  const max = Math.max(...data.map((d) => safeNum(d.value)), 1);
  const barColor = tone === "emerald" ? "bg-emerald-500" : "bg-indigo-500";

  return (
    <div className="h-full flex items-end gap-2 px-1">
      {data.map((d, i) => {
        const v = safeNum(d.value);
        const pct = (v / max) * 100;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full bg-slate-100 rounded-lg overflow-hidden h-44 flex items-end">
              <div
                className={`w-full ${barColor} rounded-lg`}
                style={{ height: `${pct}%` }}
                title={String(v)}
              />
            </div>
            <div className="text-center">
              <div className="text-[10px] text-slate-700 font-semibold">{v}</div>
              <div className="text-[11px] text-slate-600 line-clamp-2 max-w-[90px]">
                {d.name}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PrettyDonut({ data }) {
  const total = data.reduce((s, d) => s + safeNum(d.value), 0) || 1;
  const r = 70,
    cx = 100,
    cy = 100;
  let acc = 0;

  const colors = ["#4f46e5", "#06b6d4", "#f59e0b", "#10b981", "#ec4899"];

  return (
    <div className="h-full flex items-center justify-center gap-4">
      <svg width="220" height="220" viewBox="0 0 200 200">
        {data.map((d, i) => {
          const val = safeNum(d.value);
          const pct = val / total;
          const dash = pct * Math.PI * 2 * r;
          const gap = Math.PI * 2 * r - dash;
          const rotate = (acc / total) * 360;
          acc += val;

          return (
            <circle
              key={i}
              r={r}
              cx={cx}
              cy={cy}
              fill="transparent"
              stroke={colors[i % colors.length]}
              strokeWidth="26"
              strokeDasharray={`${dash} ${gap}`}
              transform={`rotate(-90 ${cx} ${cy}) rotate(${rotate} ${cx} ${cy})`}
            />
          );
        })}
        <circle r="45" cx={cx} cy={cy} fill="white" />
        <text
          x={cx}
          y={cy - 6}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-slate-800 text-[12px] font-semibold"
        >
          Tổng tiền
        </text>
        <text
          x={cx}
          y={cy + 12}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-slate-900 text-sm font-bold"
        >
          {fmtVnd(total)}
        </text>
      </svg>

      <div className="space-y-2 text-sm">
        {data.map((d, i) => {
          const v = safeNum(d.value);
          const pct = Math.round((v / total) * 100);
          return (
            <div key={i} className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-sm"
                style={{ background: colors[i % colors.length] }}
              />
              <span className="text-slate-700">{d.name}</span>
              <span className="text-slate-500">({pct}%)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
