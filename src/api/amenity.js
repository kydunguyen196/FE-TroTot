// src/api/amenity.js
import { request } from "./http";

// GET: /api/ManageAmenity/amenities
export async function getAllAmenities() {
  const raw = await request(`/api/ManageAmenity/amenities`, {
    // nếu BE không yêu cầu auth có thể bỏ auth: true; để an toàn ta giữ nguyên
    auth: true,
  });
  return Array.isArray(raw)
    ? raw.map(a => ({
        amenityId: a.AmenityId,
        amenityName: a.AmenityName,
      }))
    : [];
}

// POST: /api/ManageAmenity/amenities
// body: { AmenityName }
export async function createAmenity(name) {
  if (!name?.trim()) throw new Error("Amenity name is required");
  return await request(`/api/ManageAmenity/amenities`, {
    method: "POST",
    body: { AmenityName: name.trim() },
    auth: true,
  });
}
