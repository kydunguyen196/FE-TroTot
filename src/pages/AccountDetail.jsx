// src/pages/AccountDetail.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useParams, useNavigate } from "react-router-dom";
import {
  getAccountId,
  getAccountById,
  updateAccount,
  changePassword,
  emailChangeRequest,
  confirmChangeEmail,
} from "../api/account";

const ROLE_TEXT = (id) => {
  const roles = {
    1: "Admin",
    2: "Tenant",
    3: "Landlord",
    4: "Manager",
  };
  return roles[id] || "User";
};

export default function AccountDetail() {
  const params = useParams();
  const nav = useNavigate();
  const selfId = getAccountId();

  // ID đang xem: ưu tiên param (admin view), fallback self
  const viewId = useMemo(() => {
    const pid = Number(params.accountId);
    return Number.isFinite(pid) ? pid : selfId;
  }, [params.accountId, selfId]);

  // Admin đang xem tài khoản khác
  const isAdminViewOther = useMemo(() => {
    const pid = Number(params.accountId);
    return Number.isFinite(pid) && pid !== selfId;
  }, [params.accountId, selfId]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
  accountId: null,
  roleId: null,
  firstName: "",
  lastName: "",
  phoneNumber: "",
  email: "",
  idnumber: "",
  birthDate: "", // YYYY-MM-DD
  avatarUrl: "",
  status: 0,
});


  // file avatar mới (nếu user upload)
  const [avatarFile, setAvatarFile] = useState(null);

  // Đổi pass (self only)
  const [passForm, setPassForm] = useState({
    currentPassword: "",
    NewPassword: "",
    ConfirmNewPassword: "",
  });
  const [passSaving, setPassSaving] = useState(false);
  const [passErr, setPassErr] = useState("");

  // Đổi email OTP (self only)
  const [emailStep, setEmailStep] = useState(1); // 1: nhập email, 2: nhập otp
  const [newEmail, setNewEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [emailSaving, setEmailSaving] = useState(false);

  // UI: modal
  const [pwdOpen, setPwdOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);

  // Upload avatar (giống giao diện cũ)
  const fileRef = useRef(null);
  const onPickAvatar = () => fileRef.current?.click();

  const onFile = (e) => {
  const f = e.target.files?.[0];
  if (!f) return;

  if (!/^image\//.test(f.type)) {
    toast.error("Vui lòng chọn file hình ảnh.");
    return;
  }

  if (f.size > 1_000_000) {
    toast.error("Ảnh quá 1MB.");
    return;
  }

  // ✅ lưu file để gửi lên BE
  setAvatarFile(f);

  // vẫn dùng dataURL để preview ảnh trên UI
  const rd = new FileReader();
  rd.onload = () =>
    setProfile((s) => ({
      ...s,
      avatarUrl: rd.result, // chỉ để preview
    }));
  rd.readAsDataURL(f);
};


  const load = async () => {
  setLoading(true);
  try {
    const data = await getAccountById(viewId);
    setProfile((prev) => ({
      ...prev,
      ...data,
    }));

    // ✅ mỗi lần load lại thì reset file
    setAvatarFile(null);
  } catch (e) {
    toast.error(e?.message || "Load account failed");
  } finally {
    setLoading(false);
  }
};


  useEffect(() => {
    if (!viewId) return;
    load();
    // eslint-disable-next-line
  }, [viewId]);

  // ---- validate theo DTO BE ----
  const validateProfile = () => {
    if (!profile.firstName.trim()) return "First name is required.";
    if (!profile.lastName.trim()) return "Last name is required.";

    const phone = profile.phoneNumber.trim();
    if (!/^\d{10,11}$/.test(phone))
      return "Phone number must be 10–11 digits.";

    const idn = profile.idnumber.trim();
    if (!/^\d{12}$/.test(idn))
      return "ID number must be exactly 12 digits.";

    const bd = profile.birthDate;
    if (!bd) return "Birth date is required.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bd))
      return "Birth date must be YYYY-MM-DD.";

    return "";
  };

  const saveProfile = async () => {
  const errMsg = validateProfile();
  if (errMsg) {
    toast.error(errMsg);
    return;
  }

  setSaving(true);
  try {
    // ✅ dùng FormData để gửi lên BE
    const fd = new FormData();
    fd.append("FirstName", profile.firstName.trim());
    fd.append("LastName", profile.lastName.trim());
    fd.append("PhoneNumber", profile.phoneNumber.trim());
    fd.append("Idnumber", profile.idnumber.trim());
    fd.append("BirthDate", profile.birthDate); // "YYYY-MM-DD"

    // Nếu user vừa chọn file => gửi file
    if (avatarFile) {
      fd.append("AvatarFile", avatarFile, avatarFile.name);
    } else if (
      profile.avatarUrl &&
      !profile.avatarUrl.startsWith("data:") // tránh gửi dataURL vi phạm [Url]
    ) {
      // user nhập 1 URL HTTP(s) thủ công
      fd.append("AvatarUrl", profile.avatarUrl.trim());
    }

    await updateAccount(viewId, fd);
    toast.success("Profile updated");
    await load();
  } catch (e) {
    toast.error(e?.body?.message || e?.message || "Update failed");
  } finally {
    setSaving(false);
  }
};

  const savePassword = async () => {
    setPassErr("");
    setPassSaving(true);
    try {
      if (
        !passForm.currentPassword ||
        !passForm.NewPassword ||
        !passForm.ConfirmNewPassword
      ) {
        setPassErr("Please fill all password fields.");
        return;
      }
      if (passForm.NewPassword.length < 6) {
        setPassErr("New password must be at least 6 characters.");
        return;
      }
      if (passForm.NewPassword !== passForm.ConfirmNewPassword) {
        setPassErr("Confirm password not match.");
        return;
      }

      await changePassword(selfId, passForm); // self only
      toast.success("Password changed");
      setPassForm({
        currentPassword: "",
        NewPassword: "",
        ConfirmNewPassword: "",
      });
      setPwdOpen(false);
    } catch (e) {
      const msg = e?.body?.message || e?.message || "Change password failed";
      setPassErr(String(msg));
    } finally {
      setPassSaving(false);
    }
  };

  const requestOtp = async () => {
    setEmailSaving(true);
    try {
      if (!newEmail.trim()) {
        toast.error("New email required");
        return;
      }
      await emailChangeRequest(newEmail.trim());
      toast.success("OTP sent to new email");
      setEmailStep(2);
    } catch (e) {
      toast.error(e?.body?.message || e?.message || "Send OTP failed");
    } finally {
      setEmailSaving(false);
    }
  };

  const verifyOtp = async () => {
    setEmailSaving(true);
    try {
      if (!otp.trim()) {
        toast.error("OTP required");
        return;
      }
      await confirmChangeEmail(otp.trim());
      toast.success("Email changed");
      setEmailStep(1);
      setNewEmail("");
      setOtp("");
      setEmailOpen(false);
      await load();
    } catch (e) {
      toast.error(e?.body?.message || e?.message || "Verify OTP failed");
    } finally {
      setEmailSaving(false);
    }
  };

  const statusPill = (s) => {
    if (s === 1) return "bg-green-500/30 backdrop-blur-sm text-sm font-medium";
    if (s === 0) return "bg-yellow-500/30 backdrop-blur-sm text-sm font-medium";
    return "bg-rose-500/30 backdrop-blur-sm text-sm font-medium";
  };

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto p-4">
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-slate-600 font-medium">
              Loading account information...
            </p>
          </div>
        </div>
      </main>
    );
  }

  const initials = `${profile.firstName?.charAt(0) || ""}${
    profile.lastName?.charAt(0) || ""
  }`
    .toUpperCase()
    .trim() || "U";
  const fullName =
    `${profile.firstName || ""} ${profile.lastName || ""}`.trim() ||
    profile.email ||
    "User";

  return (
    <main className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-6 sm:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Avatar */}
            <div className="relative group mx-auto sm:mx-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-4 border-white shadow-xl bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt="avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl sm:text-4xl font-bold text-indigo-600">
                    {initials}
                  </span>
                )}
              </div>
              {!isAdminViewOther && (
                <>
                  <button
                    onClick={onPickAvatar}
                    className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-white shadow-lg hover:shadow-xl flex items-center justify-center text-indigo-600 hover:text-indigo-700 transition-all group-hover:scale-110"
                    title="Change avatar"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onFile}
                  />
                </>
              )}
            </div>

            {/* User Info */}
            <div className="flex-1 text-white text-center sm:text-left">
              <h1 className="text-2xl sm:text-3xl font-bold mb-2">
                {fullName}
              </h1>
              <p className="text-indigo-100 mb-3 break-all">{profile.email}</p>
              {isAdminViewOther && (
                <p className="text-xs text-indigo-100 mb-2 font-medium">
                  Admin view mode — Account #{profile.accountId}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-sm font-medium">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                  {ROLE_TEXT(profile.roleId)}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/30 ${statusPill(
                    profile.status
                  )}`}
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  {profile.status === 1
                    ? "Đã kích hoạt"
                    : profile.status === 0
                    ? "Chưa được xác minh"
                    : "Đã vô hiệu hóa"}
                </span>
              </div>
            </div>

            {/* Back button (desktop) */}
            <div className="hidden sm:flex">
              <button
                onClick={() => nav(-1)}
                className="px-4 py-2 rounded-xl border-2 border-slate-200 bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-all"
              >
                Back
              </button>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-6 sm:p-8">
          {/* Security Quick Actions (self only) */}
          {!isAdminViewOther && (
            <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => {
                  setPassErr("");
                  setPwdOpen(true);
                }}
                className="flex items-center gap-3 px-5 py-4 rounded-xl border-2 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all group"
              >
                <div className="w-12 h-12 rounded-lg bg-indigo-100 group-hover:bg-indigo-200 flex items-center justify-center transition-colors">
                  <svg
                    className="w-6 h-6 text-indigo-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold text-slate-800">
                    Thay đổi mật khẩu
                  </div>
                  <div className="text-sm text-slate-500">
                    Update your account password
                  </div>
                </div>
                <svg
                  className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>

              <button
                onClick={() => {
                  setEmailOpen(true);
                  setEmailStep(1);
                  setOtp("");
                }}
                className="flex items-center gap-3 px-5 py-4 rounded-xl border-2 border-slate-200 hover:border-purple-300 hover:bg-purple-50 transition-all group"
              >
                <div className="w-12 h-12 rounded-lg bg-purple-100 group-hover:bg-purple-200 flex items-center justify-center transition-colors">
                  <svg
                    className="w-6 h-6 text-purple-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold text-slate-800">
                    Thay đổi email
                  </div>
                  <div className="text-sm text-slate-500">
                    Cập nhật địa chỉ email của bạn bằng mã OTP.
                  </div>
                </div>
                <svg
                  className="w-5 h-5 text-slate-400 group-hover:text-purple-600 transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          )}

          {/* Form Fields */}
          <div className="space-y-6">
  <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
    <div>
      <h2 className="text-xl font-bold text-slate-800">
        Thông tin cá nhân
      </h2>
      <p className="text-sm text-slate-500 mt-1">
        Cập nhật thông tin cá nhân của bạn
      </p>
    </div>
    <button
      onClick={() => nav(-1)}
      className="sm:hidden px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-all"
    >
      Quay lại
    </button>
  </div>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    <Field label="Họ *" icon="user">
      <input
        className="input"
        value={profile.firstName}
        onChange={(e) =>
          setProfile((s) => ({ ...s, firstName: e.target.value }))
        }
        placeholder="Nhập họ"
      />
    </Field>

    <Field label="Tên *" icon="user">
      <input
        className="input"
        value={profile.lastName}
        onChange={(e) =>
          setProfile((s) => ({ ...s, lastName: e.target.value }))
        }
        placeholder="Nhập tên"
      />
    </Field>

    <Field label="Số điện thoại *" icon="phone">
      <input
        className="input"
        value={profile.phoneNumber}
        onChange={(e) =>
          setProfile((s) => ({ ...s, phoneNumber: e.target.value }))
        }
        placeholder="Ví dụ: 0901234567"
      />
    </Field>

    <Field label="Email" icon="email">
      <input
        className="input bg-slate-50"
        value={profile.email}
        readOnly
      />
    </Field>

    <Field label="Số CMND/CCCD" icon="id">
      <input
        className="input"
        value={profile.idnumber}
        onChange={(e) =>
          setProfile((s) => ({ ...s, idnumber: e.target.value }))
        }
        placeholder="Nhập số CMND/CCCD"
      />
    </Field>

    <Field label="Ngày sinh *" icon="calendar">
      <input
        type="date"
        className="input"
        value={profile.birthDate}
        onChange={(e) =>
          setProfile((s) => ({ ...s, birthDate: e.target.value }))
        }
      />
    </Field>

    <Field label="Link ảnh đại diện (tùy chọn)" icon="image">
      <input
        className="input"
        value={profile.avatarUrl}
        onChange={(e) =>
          setProfile((s) => ({ ...s, avatarUrl: e.target.value }))
        }
        placeholder="https://example.com/avatar.jpg"
      />
    </Field>
  </div>
</div>

          {/* Footer buttons */}
          <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row justify-end gap-3">
            <button
              onClick={() => nav(-1)}
              disabled={saving}
              className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Cancel
            </button>
            <button
              onClick={saveProfile}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-sm font-medium shadow-md hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  Saving...
                </>
              ) : (
                <>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Modal: Change Password (self only) */}
      {!isAdminViewOther && pwdOpen && (
        <Modal title="Thay đổi mật khẩu" onClose={() => setPwdOpen(false)}>
          <div className="space-y-4">
            {!!passErr && (
              <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3">
                {passErr}
              </div>
            )}
            <Field label="Mật khẩu hiện tại" icon="shield">
              <input
                type="password"
                className="input"
                value={passForm.currentPassword}
                onChange={(e) =>
                  setPassForm((s) => ({
                    ...s,
                    currentPassword: e.target.value,
                  }))
                }
                placeholder="Nhập mật khẩu hiện tại"
              />
            </Field>
            <Field label="Mật khẩu mới" icon="shield">
              <input
                type="password"
                className="input"
                value={passForm.NewPassword}
                onChange={(e) =>
                  setPassForm((s) => ({
                    ...s,
                    NewPassword: e.target.value,
                  }))
                }
                placeholder="Nhập mật khẩu mới"
              />
            </Field>
            <Field label="Xác nhận mật khẩu mới" icon="shield">
              <input
                type="password"
                className="input"
                value={passForm.ConfirmNewPassword}
                onChange={(e) =>
                  setPassForm((s) => ({
                    ...s,
                    ConfirmNewPassword: e.target.value,
                  }))
                }
                placeholder="Confirm new password"
              />
            </Field>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                className="px-5 py-2.5 rounded-lg border-2 border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-all"
                onClick={() => setPwdOpen(false)}
              >
                Huỷ
              </button>
              <button
                className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium shadow-md hover:shadow-lg transition-all disabled:opacity-60"
                onClick={savePassword}
                disabled={passSaving}
              >
                {passSaving ? "Đang lưu..." : "Lưu mật khẩu"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Change Email (self only) */}
      {!isAdminViewOther && emailOpen && (
        <Modal
          title="Thay đổi email"
          onClose={() => {
            setEmailOpen(false);
            setEmailStep(1);
            setNewEmail("");
            setOtp("");
          }}
        >
          {emailStep === 1 ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Chúng tôi sẽ gửi mã xác nhận đến địa chỉ email mới của bạn.
              </p>
              <Field label="Email mới" icon="email">
                <input
                  type="email"
                  className="input"
                  placeholder="newemail@gmail.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </Field>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  className="px-5 py-2.5 rounded-lg border-2 border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-all"
                  onClick={() => setEmailOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium shadow-md hover:shadow-lg transition-all disabled:opacity-60"
                  onClick={requestOtp}
                  disabled={emailSaving}
                >
                  {emailSaving ? "Sending..." : "Send OTP"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-3">
                <p className="text-sm text-indigo-700">
                  <strong>OTP sent!</strong> Please check your email{" "}
                  <strong>{newEmail}</strong> and enter the verification code
                  below.
                </p>
              </div>
              <Field label="OTP Code" icon="shield">
                <input
                  className="input"
                  placeholder="6-digit code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                />
              </Field>
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-200">
                <button
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium shadow-md hover:shadow-lg transition-all disabled:opacity-60 flex-1"
                  onClick={verifyOtp}
                  disabled={emailSaving}
                >
                  {emailSaving ? "Verifying..." : "Confirm Email"}
                </button>
                <button
                  className="px-5 py-2.5 rounded-lg border-2 border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-all"
                  onClick={() => {
                    setEmailStep(1);
                    setOtp("");
                  }}
                >
                  Back
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* styles cơ bản để dùng lại .input / button cho mobile */}
      <style>{`
        .input {
          width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 12px;
          padding: 10px 12px;
          font-size: 14px;
          outline: none;
          transition: .2s;
          background-color: #ffffff;
        }
        .input:focus {
          border-color: transparent;
          box-shadow: 0 0 0 2px #6366f1;
        }
      `}</style>
    </main>
  );
}

function Field({ label, children, icon }) {
  const iconMap = {
    user: (
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
        />
      </svg>
    ),
    phone: (
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
        />
      </svg>
    ),
    email: (
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
        />
      </svg>
    ),
    calendar: (
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    ),
    id: (
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"
        />
      </svg>
    ),
    shield: (
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
        />
      </svg>
    ),
    image: (
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 5a2 2 0 012-2h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8.5 11.5l2.5 3 3.5-4.5 3 4.5"
        />
        <circle cx="9" cy="7" r="1.5" />
      </svg>
    ),
  };

  return (
    <label className="block">
      <div className="flex items-center gap-2 mb-2">
        {icon && <span className="text-slate-500">{iconMap[icon]}</span>}
        <span className="block text-sm font-medium text-slate-700">
          {label}
        </span>
      </div>
      {children}
    </label>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-800">{title}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/80 grid place-items-center text-slate-600 hover:text-slate-800 transition-all"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
