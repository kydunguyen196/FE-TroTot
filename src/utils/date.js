// src/utils/date.js
function pad2(n) { return String(n).padStart(2, "0"); }

/** Nhận "YYYY-MM-DD" (input date) hoặc "DD/MM/YYYY" hay "MM/DD/YYYY"
 *  -> Trả "YYYY/MM/DD" cho BE
 */
export function toYMDslash(value) {
  if (!value) return null;

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-");
    return `${y}/${m}/${d}`;
  }

  // DD/MM/YYYY hoặc MM/DD/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    let [a, b, y] = value.split("/").map((x) => parseInt(x, 10));
    // ưu tiên hiểu là DD/MM/YYYY (giống UI bạn đang hiển thị)
    const day = a;
    const month = b;
    return `${y}/${pad2(month)}/${pad2(day)}`;
  }

  // Đã là YYYY/MM/DD
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(value)) return value;

  return null;
}
