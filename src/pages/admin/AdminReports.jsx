// src/pages/admin/AdminReports.jsx
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { adminReportStatistic } from "../../api/reportStatistic";

/* ================== helpers ================== */
const fmtVnd = (n) =>
  (Number(n) || 0).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " đ";

const safeNum = (v) => Number(v) || 0;

export default function AdminReports() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  async function loadReport(opts = {}) {
    setLoading(true);
    try {
      const res = await adminReportStatistic(opts);
      const payload = res?.data ?? res;
      setData(payload);
    } catch (e) {
      const msg = e?.body?.message || e?.message || "Không lấy được báo cáo.";
      toast.error(msg);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
  }, []);

  /* ===== normalize data ===== */
  const summary = data?.summary || {};

  const topServices = (data?.topServices || []).map((s) => ({
    serviceId: s.serviceId ?? s.ServiceId,
    serviceName: s.serviceName ?? s.ServiceName ?? "Không xác định",
    totalSold: safeNum(s.totalSold ?? s.TotalSold),
    revenue: safeNum(s.revenue ?? s.Revenue),
  }));

  const soldChart = useMemo(
    () => topServices.map((s) => ({ name: s.serviceName, value: s.totalSold })),
    [topServices]
  );
  const revenueChart = useMemo(
    () => topServices.map((s) => ({ name: s.serviceName, value: s.revenue })),
    [topServices]
  );

  // quick stats
  const totalUsers = safeNum(summary.totalLandlords) + safeNum(summary.totalTenants);
  const landlordRate =
    totalUsers === 0 ? 0 : Math.round((safeNum(summary.totalLandlords) / totalUsers) * 100);
  const topServiceName = topServices[0]?.serviceName ?? "—";

  const periodText = `${data?.period?.fromDate || "Toàn bộ thời gian"} → ${
    data?.period?.toDate || "Đến nay"
  }`;

  return (
    <div className="flex-1 bg-slate-50 min-h-screen">
      {/* Top bar */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 shadow-sm sticky top-16 z-10">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl shadow-lg">
              <ReportIcon />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Báo cáo tổng quan hệ thống
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm mt-0.5">
                {periodText}
              </p>
            </div>
          </div>

          {/* Filters inline on desktop */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadReport({
                fromDate: fromDate || null,
                toDate: toDate || null,
              });
            }}
            className="flex flex-wrap gap-2 items-end"
          >
            <DateInput label="Từ ngày" value={fromDate} onChange={setFromDate} />
            <DateInput label="Đến ngày" value={toDate} onChange={setToDate} />

            <button
              type="submit"
              disabled={loading}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold shadow-md hover:shadow-lg hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Lọc báo cáo
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setFromDate("");
                setToDate("");
                loadReport();
              }}
              className="h-10 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Reset
            </button>
          </form>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
        {loading ? (
          <LoadingSpinner />
        ) : !data ? (
          <EmptyState />
        ) : (
          <>
            {/* ===== Summary Cards ===== */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
              <StatCard
                title="Chủ trọ"
                value={safeNum(summary.totalLandlords)}
                sub="Tổng tài khoản chủ trọ"
                tone="orange"
              />
              <StatCard
                title="Người thuê"
                value={safeNum(summary.totalTenants)}
                sub="Tổng tài khoản người thuê"
                tone="cyan"
              />
              <StatCard
                title="Nhà trọ active"
                value={safeNum(summary.totalProperties)}
                sub="Nhà trọ đang hoạt động"
                tone="emerald"
              />
              <StatCard
                title="Bài đăng active"
                value={safeNum(summary.totalPosts)}
                sub="Bài đăng đang hiển thị"
                tone="indigo"
              />
              <StatCard
                title="Giao dịch thành công"
                value={safeNum(summary.successfulTransactions)}
                sub="Trong kỳ lọc"
                tone="green"
              />
              <StatCard
                title="Doanh thu"
                value={fmtVnd(summary.totalRevenue)}
                sub="Trong kỳ lọc"
                tone="purple"
              />
            </div>

            {/* ===== Charts + QuickStats ===== */}
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
              <div className="xl:col-span-3 grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ChartCard
                  title="Biểu đồ số lượt bán theo gói"
                  subtitle="So sánh lượt mua của các gói trong kỳ"
                >
                  {soldChart.length === 0 ? (
                    <EmptyChart />
                  ) : (
                    <PrettyAreaChart data={soldChart} tone="indigo" />
                  )}
                </ChartCard>

                <ChartCard
                  title="Tỷ trọng doanh thu theo gói"
                  subtitle="Miếng lớn hơn nghĩa là gói đó đóng góp nhiều doanh thu hơn"
                >
                  {revenueChart.length === 0 ? (
                    <EmptyChart />
                  ) : (
                    <PrettyDonut data={revenueChart} />
                  )}
                </ChartCard>

                <ChartCard
                  title="Biểu đồ cột lượt bán"
                  subtitle="Nhìn nhanh gói nào bán tốt nhất"
                >
                  {soldChart.length === 0 ? (
                    <EmptyChart />
                  ) : (
                    <PrettyBarChart data={soldChart} tone="indigo" />
                  )}
                </ChartCard>

                <ChartCard
                  title="Biểu đồ cột doanh thu"
                  subtitle="Doanh thu từng gói trong kỳ lọc"
                >
                  {revenueChart.length === 0 ? (
                    <EmptyChart />
                  ) : (
                    <PrettyBarChart
                      data={revenueChart.map((d) => ({
                        ...d,
                        value: safeNum(d.value),
                      }))}
                      tone="emerald"
                      formatValue={fmtVnd}
                    />
                  )}
                </ChartCard>
              </div>

              <div className="xl:col-span-1">
                <QuickStatsCard>
                  <QuickRow label="Tổng users" value={totalUsers} />
                  <QuickRow label="Tỉ lệ chủ trọ" value={`${landlordRate}%`} />
                  <QuickRow label="Doanh thu/kỳ" value={fmtVnd(summary.totalRevenue)} />
                  <QuickRow label="Số giao dịch" value={safeNum(summary.successfulTransactions)} />
                  <QuickRow label="Gói bán chạy nhất" value={topServiceName} />
                  <p className="text-[11px] text-slate-500 mt-3">
                    * Thống kê dựa trên giao dịch thành công & ServiceAccounts.
                  </p>
                </QuickStatsCard>
              </div>
            </div>

            {/* ===== Top services ===== */}
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-slate-800">
                    Top 5 gói dịch vụ bán chạy
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Dựa trên ServiceAccounts (PurchaseDate)
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  Tổng: {topServices.length} gói
                </span>
              </div>

              {topServices.length === 0 ? (
                <div className="p-6 text-sm text-slate-600">
                  Chưa có dữ liệu dịch vụ trong khoảng thời gian này.
                </div>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="sm:hidden divide-y">
                    {topServices.map((s, idx) => (
                      <div key={s.serviceId || idx} className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="font-semibold text-slate-800">
                            #{idx + 1} — {s.serviceName}
                          </div>
                          <div className="text-xs text-slate-500">
                            ID: {s.serviceId ?? "—"}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="bg-slate-50 border rounded-xl p-3">
                            <div className="text-xs text-slate-500">Đã bán</div>
                            <div className="font-bold text-slate-800 mt-1">
                              {s.totalSold}
                            </div>
                          </div>
                          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                            <div className="text-xs text-emerald-700">Doanh thu</div>
                            <div className="font-bold text-emerald-700 mt-1">
                              {fmtVnd(s.revenue)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="text-left px-4 py-3 w-14">#</th>
                          <th className="text-left px-4 py-3">Gói</th>
                          <th className="text-right px-4 py-3 w-40">Đã bán</th>
                          <th className="text-right px-4 py-3 w-48">Doanh thu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {topServices.map((s, idx) => (
                          <tr key={s.serviceId || idx} className="hover:bg-slate-50">
                            <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                            <td className="px-4 py-3 font-medium text-slate-800">
                              {s.serviceName}
                            </td>
                            <td className="px-4 py-3 text-right">{s.totalSold}</td>
                            <td className="px-4 py-3 text-right text-emerald-700 font-semibold">
                              {fmtVnd(s.revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ================== UI components ================== */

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
        className="h-10 border border-slate-300 rounded-xl px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 text-slate-700">
      Không có dữ liệu báo cáo.
    </div>
  );
}

function StatCard({ title, value, sub, tone = "indigo" }) {
  const toneMap = {
    orange: "from-orange-500 to-amber-500",
    cyan: "from-cyan-500 to-sky-500",
    emerald: "from-emerald-500 to-teal-500",
    indigo: "from-indigo-500 to-purple-500",
    green: "from-green-500 to-emerald-500",
    purple: "from-purple-500 to-indigo-500",
  };
  const grad = toneMap[tone] || toneMap.indigo;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-5 hover:shadow-xl transition-all min-h-[98px] flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] sm:text-xs uppercase tracking-wide text-slate-400">
          {title}
        </p>
        <p className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 break-all">
          {value ?? 0}
        </p>
        {!!sub && <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>}
      </div>

      <div className={`w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br ${grad} shadow`} />
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-4">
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

function QuickStatsCard({ children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-4 h-full">
      <p className="text-sm font-semibold text-slate-800 mb-3">
        Thống kê nhanh
      </p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function QuickRow({ label, value }) {
  return (
    <div className="flex items-center justify-between text-sm border-b border-slate-100 pb-2">
      <span className="text-slate-600">{label}</span>
      <span className="font-semibold text-slate-900">{value}</span>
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

/* ================== Charts (no libs) ================== */

function PrettyAreaChart({ data, tone = "indigo" }) {
  const w = 600, h = 220, pad = 34;
  const max = Math.max(...data.map((d) => safeNum(d.value)), 1);

  const xMap = (i) => pad + (i / (data.length - 1 || 1)) * (w - pad * 2);
  const yMap = (v) => h - pad - (safeNum(v) / max) * (h - pad * 2);

  const pts = data.map((d, i) => `${xMap(i)},${yMap(d.value)}`).join(" ");
  const area = `${pts} ${w - pad},${h - pad} ${pad},${h - pad}`;

  const stroke = tone === "emerald" ? "text-emerald-600" : "text-indigo-600";
  const fill = tone === "emerald" ? "fill-emerald-100" : "fill-indigo-100";

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full">
      <polygon points={area} className={fill} opacity="0.95" />
      <polyline
        className={stroke}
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
      {data.map((_, i) => (
        <text
          key={"lb" + i}
          x={xMap(i)}
          y={h - 8}
          textAnchor="middle"
          className="fill-slate-500 text-[10px]"
        >
          {i + 1}
        </text>
      ))}
    </svg>
  );
}

function PrettyBarChart({ data, tone = "indigo", formatValue }) {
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
                title={formatValue ? formatValue(v) : String(v)}
              />
            </div>
            <div className="text-center">
              <div className="text-[10px] text-slate-700 font-semibold">
                {formatValue ? formatValue(v) : v}
              </div>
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
  const r = 70, cx = 100, cy = 100;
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
          Tổng doanh thu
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

/* ================== Icons ================== */

function ReportIcon() {
  return (
    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 17v-5m3 5V7m3 10v-3m4 8H5a2 2 0 01-2-2V4a2 2 0 012-2h9l7 7v11a2 2 0 01-2 2z" />
    </svg>
  );
}
