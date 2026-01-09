// src/pages/Regulations.jsx
import { useEffect, useRef, useState } from "react";

/* ---------------- data ---------------- */

const REGULATIONS = [
  {
    id: 1,
    title: "Quy định đối với Người Thuê",
    icon: "👤",
    color: "from-blue-500 to-cyan-500",
    bgSoft: "from-blue-50 to-cyan-50",
    border: "border-blue-200",
    items: [
      "Cung cấp thông tin cá nhân chính xác khi tạo tài khoản và liên hệ với chủ trọ.",
      "Kiểm tra kỹ thông tin phòng, giá thuê, hợp đồng trước khi quyết định.",
      "Tôn trọng chủ trọ, giữ gìn tài sản phòng trong thời gian thuê.",
      "Không spam hoặc gửi các yêu cầu, bình luận có nội dung không phù hợp.",
      "Không lợi dụng hệ thống để đăng thông tin sai sự thật hoặc lừa đảo.",
    ],
  },
  {
    id: 2,
    title: "Quy định đối với Chủ Trọ",
    icon: "🏠",
    color: "from-orange-500 to-amber-500",
    bgSoft: "from-orange-50 to-amber-50",
    border: "border-orange-200",
    items: [
      "Chịu trách nhiệm về tính chính xác của thông tin đăng tải: giá, diện tích, hình ảnh, tiện ích, tình trạng phòng.",
      "Chỉ đăng những phòng/nhà thuộc quyền sở hữu hoặc quản lý hợp pháp.",
      "Cập nhật trạng thái phòng kịp thời (còn trống / đã thuê).",
      "Cung cấp hợp đồng thuê nhà hợp pháp khi người thuê yêu cầu.",
      "Không thu thêm chi phí bất hợp lý hoặc trái quy định pháp luật.",
      "Không đăng bài trùng lặp, spam hoặc lợi dụng nền tảng để quảng cáo sai mục đích.",
    ],
  },
  {
    id: 3,
    title: "Quy định về Tin Đăng",
    icon: "📋",
    color: "from-purple-500 to-pink-500",
    bgSoft: "from-purple-50 to-pink-50",
    border: "border-purple-200",
    items: [
      "Tin đăng phải kèm hình ảnh thật, mô tả rõ ràng và không chứa nội dung nhạy cảm.",
      "Không được sử dụng hình ảnh đã qua chỉnh sửa quá mức hoặc hình ảnh không thuộc phòng đăng.",
      "Hệ thống có quyền ẩn hoặc xoá tin đăng vi phạm chính sách (hình ảnh ảo, sai thông tin, spam, lừa đảo...).",
      "Tin đăng bị báo cáo nhiều lần sẽ bị xem xét và khóa nếu vi phạm.",
    ],
  },
  {
    id: 4,
    title: "Quy định về Đánh Giá & Nhận Xét",
    icon: "⭐",
    color: "from-yellow-500 to-orange-500",
    bgSoft: "from-yellow-50 to-orange-50",
    border: "border-yellow-200",
    items: [
      "Chỉ đánh giá khi bạn đã có trải nghiệm thực tế với phòng hoặc chủ trọ.",
      "Không dùng lời lẽ xúc phạm, công kích cá nhân.",
      "Không đăng đánh giá mang tính vu khống hoặc không có căn cứ.",
      "Hệ thống có quyền xóa đánh giá không phù hợp hoặc sai sự thật.",
    ],
  },
  {
    id: 5,
    title: "Quy định về Trách Nhiệm của Nền Tảng ORHFS",
    icon: "🛡️",
    color: "from-indigo-500 to-blue-500",
    bgSoft: "from-indigo-50 to-blue-50",
    border: "border-indigo-200",
    items: [
      "ORHFS chỉ cung cấp nền tảng kết nối giữa người thuê và chủ trọ, không tham gia vào giao dịch tài chính hoặc trách nhiệm pháp lý của hợp đồng.",
      "ORHFS không chịu trách nhiệm về tranh chấp phát sinh giữa hai bên nhưng sẽ hỗ trợ kiểm tra, tạm khóa tài khoản nếu phát hiện vi phạm.",
      "ORHFS có quyền cập nhật quy định bất cứ lúc nào để đảm bảo môi trường minh bạch và an toàn.",
    ],
  },
  {
    id: 6,
    title: "Quy định về Bảo Mật & Tài Khoản",
    icon: "🔒",
    color: "from-green-500 to-emerald-500",
    bgSoft: "from-green-50 to-emerald-50",
    border: "border-green-200",
    items: [
      "Người dùng phải tự bảo mật tài khoản và không cung cấp thông tin đăng nhập cho người khác.",
      "ORHFS cam kết bảo vệ thông tin cá nhân theo chính sách bảo mật.",
      "Tài khoản vi phạm quy định nhiều lần sẽ bị khóa tạm thời hoặc vĩnh viễn.",
    ],
  },
];

/* ---------------- page ---------------- */

export default function Regulations() {
  const [isVisible, setIsVisible] = useState({});
  const sectionsRef = useRef([]);

  useEffect(() => {
    const observers = sectionsRef.current.map((el, idx) => {
      if (!el) return null;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setIsVisible((prev) => ({ ...prev, [idx]: true }));
            }
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -120px 0px" }
      );

      observer.observe(el);
      return observer;
    });

    return () => observers.forEach((obs) => obs?.disconnect());
  }, []);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-sky-50">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600">
          <div className="max-w-6xl mx-auto px-4 py-16 sm:py-20 text-center text-white relative">
            {/* soft blobs */}
            <div className="absolute -top-10 -left-10 w-64 h-64 bg-white/10 rounded-full blur-3xl animate-float" />
            <div className="absolute -bottom-10 -right-10 w-72 h-72 bg-white/10 rounded-full blur-3xl animate-float-delayed" />

            <div className="relative">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-sm mb-5 shadow-lg">
                <span className="text-5xl">📘</span>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight">
                Regulations – Quy Định Chung
              </h1>
              <p className="text-base sm:text-lg md:text-xl text-indigo-100 mt-4 font-medium">
                Các quy định và điều khoản sử dụng nền tảng ORHFS
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Body */}
      <div className="max-w-6xl mx-auto px-4 py-10 sm:py-14 space-y-8">
        {/* Intro Card */}
        <section
          ref={(el) => (sectionsRef.current[0] = el)}
          className={`transition-all duration-700 ${
            isVisible[0] ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8 md:p-10">
            <p className="text-slate-700 text-base sm:text-lg leading-relaxed text-center">
              Để đảm bảo môi trường{" "}
              <b className="text-indigo-600">minh bạch, an toàn và công bằng</b>{" "}
              cho tất cả người dùng, ORHFS đã xây dựng các quy định chung dưới
              đây. Vui lòng đọc kỹ và tuân thủ khi sử dụng nền tảng.
            </p>
          </div>
        </section>

        {/* Regulations */}
        <div className="space-y-6">
          {REGULATIONS.map((reg, idx) => {
            const show = isVisible[idx + 1];
            return (
              <section
                key={reg.id}
                ref={(el) => (sectionsRef.current[idx + 1] = el)}
                className={`transition-all duration-700 ${
                  show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                }`}
                style={{ transitionDelay: `${idx * 80}ms` }}
              >
                <div
                  className={`bg-gradient-to-br ${reg.bgSoft} rounded-2xl border-2 ${reg.border} shadow-lg hover:shadow-2xl transition-all p-5 sm:p-7`}
                >
                  <div className="flex items-start gap-4 sm:gap-6">
                    <div
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br ${reg.color} flex items-center justify-center text-3xl shadow-lg shrink-0`}
                    >
                      {reg.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900">
                        {reg.id}. {reg.title}
                      </h2>

                      <ul className="mt-4 space-y-3">
                        {reg.items.map((item, i) => (
                          <li key={i} className="flex items-start gap-3">
                            <span
                              className={`mt-0.5 w-6 h-6 rounded-full bg-gradient-to-br ${reg.color} text-white text-xs font-bold grid place-items-center shrink-0`}
                            >
                              {i + 1}
                            </span>
                            <p className="text-slate-700 leading-relaxed">
                              {item}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* Important Notice */}
        <section
          ref={(el) => (sectionsRef.current[REGULATIONS.length + 1] = el)}
          className={`transition-all duration-700 ${
            isVisible[REGULATIONS.length + 1]
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-6"
          }`}
        >
          <div className="bg-gradient-to-r from-rose-50 to-amber-50 rounded-2xl border-2 border-rose-200 shadow-xl p-6 sm:p-8 md:p-10">
            <div className="flex items-center gap-4 mb-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-lg">
                <AlertIcon />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                Lưu Ý Quan Trọng
              </h3>
            </div>

            <p className="text-slate-700 text-base sm:text-lg leading-relaxed">
              Việc sử dụng nền tảng ORHFS đồng nghĩa với việc bạn đã đọc, hiểu và
              đồng ý tuân thủ tất cả các quy định trên.{" "}
              <b className="text-rose-600">
                Vi phạm quy định có thể dẫn đến việc tài khoản bị khóa tạm thời
                hoặc vĩnh viễn.
              </b>{" "}
              Nếu có thắc mắc, vui lòng liên hệ đội ngũ hỗ trợ.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section
          ref={(el) => (sectionsRef.current[REGULATIONS.length + 2] = el)}
          className={`transition-all duration-700 ${
            isVisible[REGULATIONS.length + 2]
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-6"
          }`}
        >
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-2xl shadow-2xl p-8 sm:p-10 md:p-12 text-center text-white relative overflow-hidden">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_left,white,transparent_55%),radial-gradient(circle_at_bottom_right,white,transparent_60%)]" />
            <div className="relative">
              <h3 className="text-2xl sm:text-3xl md:text-4xl font-extrabold">
                Cảm ơn bạn đã đọc quy định!
              </h3>
              <p className="text-indigo-100 mt-3 text-base sm:text-lg max-w-2xl mx-auto">
                Hãy cùng ORHFS xây dựng một cộng đồng cho thuê nhà minh bạch và
                an toàn.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href="/"
                  className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-semibold shadow-md hover:bg-indigo-50 transition"
                >
                  Về trang chủ
                </a>
                <a
                  href="/about"
                  className="px-6 py-3 rounded-xl bg-white/10 border border-white/30 font-semibold hover:bg-white/20 transition"
                >
                  Tìm hiểu về ORHFS
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* tiny animations (nhẹ hơn bản cũ) */}
      <style>{`
        @keyframes float {
          0%,100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }
        .animate-float { animation: float 6s ease-in-out infinite; }
        .animate-float-delayed { animation: float 8s ease-in-out infinite; }
      `}</style>
    </main>
  );
}

/* ---------------- icons ---------------- */

function AlertIcon() {
  return (
    <svg
      className="w-7 h-7 text-white"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54
           0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464
           0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    </svg>
  );
}
