// src/api/authApi.js
import { request } from "./http";

/**
 * Tất cả hàm ở đây đều gọi các endpoint BE trong ManageAuthentication
 * auth=false vì đây là luồng public (register/login/verify/reset).
 */

export async function registerAccount(dto) {
  return await request("/api/ManageAuthentication/Register", {
    method: "POST",
    body: dto,
    auth: false,
  });
}

export async function verifyAccount(dto) {
  return await request("/api/ManageAuthentication/VerifyAccount", {
    method: "POST",
    body: dto,
    auth: false,
  });
}

export async function loginAccount(dto) {
  return await request("/api/ManageAuthentication/Login", {
    method: "POST",
    body: dto,
    auth: false,
  });
}

export async function sendOtpForPasswordReset(emailOrPhone) {
  return await request("/api/ManageAuthentication/SendOtp", {
    method: "POST",
    body: { EmailOrPhone: emailOrPhone },
    auth: false,
  });
}

// Resend OTP verify account (chung endpoint SendOtp)
export async function resendOtpForVerification(emailOrPhone) {
  return await request("/api/ManageAuthentication/SendOtp", {
    method: "POST",
    body: { EmailOrPhone: emailOrPhone },
    auth: false,
  });
}

export async function resetPassword(dto) {
  return await request("/api/ManageAuthentication/ResetPassword", {
    method: "POST",
    body: dto,
    auth: false,
  });
}
