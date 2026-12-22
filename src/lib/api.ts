
import { PublicDonationRequest } from "@/types/donation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function fetchPublicRequests(): Promise<PublicDonationRequest[]> {
  try {
    const res = await fetch(`${API_URL}/api/requests/public`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}
