import type { BloodGroup } from "@/types/donation";
import { fetchWithJwt } from "@/lib/jwt";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export interface SyncUserPayload {
  name?: string;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  phone?: string;
  avatar?: string;
  image?: string;
}

export async function syncUserProfile(
  payload: SyncUserPayload = {},
): Promise<void> {
  try {
    await fetchWithJwt(`${API_URL}/api/users/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking: /dashboard can retry once session cookies settle
  }
}
