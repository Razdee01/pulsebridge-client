import type { BloodGroup } from "@/types/donation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export interface SyncUserPayload {
  name?: string;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  phone?: string;
}

export async function syncUserProfile(
  payload: SyncUserPayload = {},
): Promise<void> {
  try {
    await fetch(`${API_URL}/api/users/sync`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking: /dashboard can retry once session cookies settle
  }
}
