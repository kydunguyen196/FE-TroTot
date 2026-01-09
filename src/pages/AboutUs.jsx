// src/pages/AboutUs.jsx
import { useEffect, useRef, useState } from "react";

export default function AboutUs() {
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
        { threshold: 0.12, rootMargin: "0px 0px -80px 0px" }
      );

      observer.observe(el);
      return observer;
    });

    return () => observers.forEach((obs) => obs?.disconnect());
  }, []);

  const featureList = [
    {
      icon: "🔍",
      title: "Tìm kiếm nâng cao",
      desc: "Theo vị trí, giá, diện tích, tiện ích",
    },
    {
      icon: "🗺️",
      title: "Tích hợp bản đồ",
      desc: "Xem vị trí phòng, khu vực xung quanh",
    },
    {
      icon: "⭐",
      title: "Đánh giá & nhận xét",
      desc: "Từ người dùng thực giúp tăng độ tin cậy",
    },
    {
      icon: "🏡",
      title: "Quản lý chủ trọ",
      desc: "Cập nhật trạng thái phòng, hợp đồng, giá thuê",
    },
    {
      icon: "🤖",
      title: "Chatbot AI",
      desc: "Hỗ trợ 24/7, trả lời nhanh mọi thắc mắc",
    },
    {
      icon: "📊",
      title: "Thống kê & báo cáo",
      desc: "Dành cho chủ trọ",
    },
  ];

  const targetUsers = [
    {
      title: "Người thuê",
      desc: "Sinh viên, người lao động, gia đình cần nhà thuê",
    },
    {
      title: "Chủ trọ",
      desc: "Quản lý phòng, hợp đồng, đăng tin nhanh chóng và chuyên nghiệp",
    },
    {
      title: "Người tìm kiếm thông tin",
      desc: "Muốn tham khảo giá thuê hoặc đánh giá thị trường",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 overflow-x-hidden">
      {/* ================= HERO ================= */}
      <header className="relative text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600" />
        <div className="absolute inset-0 bg-black/10" />

        {/* subtle pattern */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.25) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* soft blobs */}
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-white/10 rounded-full blur-3xl animate-float" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-white/10 rounded-full blur-3xl animate-float-delayed" />

        <div className="relative max-w-6xl mx-auto px-4 py-16 sm:py-20 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur mb-5 animate-bounce-slow">
            <svg
              className="w-9 h-9 sm:w-12 sm:h-12 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              />
            </svg>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight">
            About Us – ORHFS
          </h1>
          <p className="mt-3 text-lg sm:text-xl md:text-2xl text-blue-100 font-medium">
            Online Rental House Finding System
          </p>

          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="/"
              className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-semibold shadow hover:shadow-lg hover:-translate-y-0.5 transition"
            >
              Khám phá hệ thống
            </a>
            <a
              href="/signin"
              className="px-6 py-3 rounded-xl bg-white/10 border border-white/30 backdrop-blur font-semibold hover:bg-white/15 transition"
            >
              Đăng nhập / Đăng ký
            </a>
          </div>
        </div>
      </header>

      {/* ================= BODY ================= */}
      <main className="max-w-6xl mx-auto px-4 py-12 sm:py-16 space-y-14">
        {/* Introduction */}
        <section
          ref={(el) => (sectionsRef.current[0] = el)}
          className={`transition-all duration-1000 ${
            isVisible[0] ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 md:p-10 border border-slate-200">
            <p className="text-base sm:text-lg md:text-xl text-slate-700 leading-relaxed break-words">
              ORHFS là nền tảng tìm kiếm và quản lý nhà trọ trực tuyến được xây
              dựng với mục tiêu mang lại trải nghiệm{" "}
              <strong className="text-blue-600">
                nhanh chóng – chính xác – minh bạch
              </strong>{" "}
              cho cả người thuê và chủ cho thuê. Chúng tôi hiểu rằng việc tìm một
              nơi ở phù hợp luôn là nhu cầu quan trọng đối với sinh viên, người
              lao động nhập cư và các hộ gia đình tại những thành phố lớn. ORHFS
              ra đời để giải quyết bài toán đó bằng cách số hóa toàn bộ quy trình{" "}
              <strong className="text-indigo-600">
                tìm – xem – đánh giá – quản lý phòng trọ
              </strong>
              .
            </p>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="grid md:grid-cols-2 gap-6 sm:gap-8">
          <div
            ref={(el) => (sectionsRef.current[1] = el)}
            className={`rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 shadow-md p-6 sm:p-8 transition-all duration-700 ${
              isVisible[1]
                ? "opacity-100 translate-x-0"
                : "opacity-0 -translate-x-4"
            }`}
          >
            <div className="flex items-center gap-3 sm:gap-4 mb-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow">
                <svg
                  className="w-7 h-7 sm:w-8 sm:h-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                  />
                </svg>
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-800">
                Sứ mệnh của chúng tôi
              </h2>
            </div>
            <p className="text-slate-700 leading-relaxed text-base sm:text-lg break-words">
              Mang đến một hệ sinh thái cho thuê thông minh, nơi mọi thông tin về
              phòng trọ đều rõ ràng, đáng tin cậy và dễ tiếp cận; giúp người thuê
              tiết kiệm thời gian, chi phí và tránh rủi ro khi tìm phòng.
            </p>
          </div>

          <div
            ref={(el) => (sectionsRef.current[2] = el)}
            className={`rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-md p-6 sm:p-8 transition-all duration-700 ${
              isVisible[2]
                ? "opacity-100 translate-x-0"
                : "opacity-0 translate-x-4"
            }`}
          >
            <div className="flex items-center gap-3 sm:gap-4 mb-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow">
                <svg
                  className="w-7 h-7 sm:w-8 sm:h-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-800">
                Tầm nhìn
              </h2>
            </div>
            <p className="text-slate-700 leading-relaxed text-base sm:text-lg break-words">
              Trở thành nền tảng cho thuê phòng trọ hàng đầu tại Việt Nam, hướng
              tới việc xây dựng một môi trường thuê nhà minh bạch – tiện lợi –
              an toàn, ứng dụng công nghệ hiện đại như bản đồ số và AI để nâng
              tầm trải nghiệm của người dùng.
            </p>
          </div>
        </section>

        {/* Features */}
        <section
          ref={(el) => (sectionsRef.current[3] = el)}
          className={`transition-all duration-1000 ${
            isVisible[3] ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="text-center mb-8 sm:mb-10">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-800">
              Điều gì khiến ORHFS khác biệt?
            </h2>
            <p className="mt-3 text-base sm:text-lg text-slate-600">
              Những tính năng độc đáo giúp bạn tìm nhà dễ dàng hơn
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {featureList.map((feature, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6 hover:shadow-lg hover:border-blue-300 transition-all"
              >
                <div className="text-3xl mb-3">{feature.icon}</div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-800 mb-1">
                  {feature.title}
                </h3>
                <p className="text-slate-600 break-words">{feature.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Target Users */}
        <section
          ref={(el) => (sectionsRef.current[4] = el)}
          className={`transition-all duration-1000 ${
            isVisible[4] ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="relative overflow-hidden rounded-2xl shadow-xl border border-indigo-200">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600" />
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] bg-[length:26px_26px]" />

            <div className="relative z-10 p-6 sm:p-8 md:p-10 text-white">
              <div className="flex items-center gap-3 sm:gap-4 mb-6">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center shadow">
                  <svg
                    className="w-7 h-7 sm:w-8 sm:h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold">
                  Ai sử dụng ORHFS?
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {targetUsers.map((u, idx) => (
                  <div
                    key={idx}
                    className="bg-white/10 backdrop-blur-sm rounded-xl p-5 border border-white/20 hover:bg-white/15 transition-all"
                  >
                    <h3 className="text-lg sm:text-xl font-bold mb-2">
                      {u.title}
                    </h3>
                    <p className="text-blue-100 break-words">{u.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Why ORHFS */}
        <section
          ref={(el) => (sectionsRef.current[5] = el)}
          className={`transition-all duration-1000 ${
            isVisible[5] ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 md:p-10 border border-slate-200">
            <div className="flex items-center gap-3 sm:gap-4 mb-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow">
                <svg
                  className="w-7 h-7 sm:w-8 sm:h-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                  />
                </svg>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-800">
                Vì sao chúng tôi tạo ra ORHFS?
              </h2>
            </div>
            <p className="text-base sm:text-lg text-slate-700 leading-relaxed break-words">
              Hiện nay, phần lớn người thuê phụ thuộc vào Facebook, tin rao vặt
              và lời kể truyền miệng – thiếu kiểm chứng, dễ gặp lừa đảo. Chủ trọ
              thì không có công cụ quản lý phòng hiệu quả.{" "}
              <strong className="text-indigo-600">
                ORHFS được xây dựng để giải quyết những vấn đề này và tạo ra môi
                trường thuê nhà minh bạch hơn cho tất cả mọi người.
              </strong>
            </p>
          </div>
        </section>

        {/* CTA */}
        <section
          ref={(el) => (sectionsRef.current[6] = el)}
          className={`transition-all duration-1000 ${
            isVisible[6] ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="relative overflow-hidden rounded-2xl shadow-2xl text-white">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600" />
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] bg-[length:26px_26px]" />

            <div className="relative z-10 p-8 sm:p-10 md:p-12 text-center">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold mb-3">
                Kết nối với chúng tôi
              </h2>
              <p className="text-base sm:text-lg text-blue-100 mb-6 max-w-2xl mx-auto">
                Hãy để ORHFS đồng hành cùng bạn trong hành trình tìm kiếm một nơi
                ở phù hợp.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href="/"
                  className="px-7 py-3 bg-white text-blue-700 rounded-xl font-semibold hover:bg-blue-50 transition shadow hover:shadow-lg"
                >
                  Khám phá hệ thống ngay hôm nay
                </a>
                <a
                  href="/signin"
                  className="px-7 py-3 bg-white/10 backdrop-blur text-white border border-white/30 rounded-xl font-semibold hover:bg-white/15 transition"
                >
                  Đăng nhập / Đăng ký
                </a>
              </div>

              <p className="mt-5 text-blue-100 text-base sm:text-lg animate-bounce-slow">
                👉 Trải nghiệm cách tìm nhà trọ hiện đại hơn
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* ================= ANIMATIONS ================= */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-16px); }
        }
        @keyframes float-delayed {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(12px); }
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        .animate-float { animation: float 7s ease-in-out infinite; }
        .animate-float-delayed { animation: float-delayed 9s ease-in-out infinite; }
        .animate-bounce-slow { animation: bounce-slow 2.2s ease-in-out infinite; }
      `}</style>
    </div>
  );
}
