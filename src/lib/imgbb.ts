export const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;

const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_AVATAR_TYPES.has(file.type.toLowerCase())) {
    return "Please choose a JPG, PNG, WebP, or GIF image.";
  }
  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return "Avatar must be 5 MB or smaller.";
  }
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read the selected image."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}

export async function uploadAvatarToImgbb(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Avatar upload is not configured. Add NEXT_PUBLIC_IMGBB_API_KEY and try again.",
    );
  }

  const dataUrl = await readFileAsDataUrl(file);
  const base64 = dataUrl.split(",")[1];
  if (!base64) {
    throw new Error("Could not prepare the selected image for upload.");
  }

  const formData = new FormData();
  formData.append("image", base64);
  formData.append("name", `pulsebridge-avatar-${Date.now()}`);

  let res: Response;
  try {
    res = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      { method: "POST", body: formData },
    );
  } catch {
    throw new Error(
      "Could not reach the avatar upload service. Check your connection and try again.",
    );
  }

  const json = (await res.json().catch(() => null)) as
    | {
        success?: boolean;
        data?: { url?: unknown; display_url?: unknown };
        error?: { message?: unknown };
      }
    | null;

  const uploadedUrl =
    typeof json?.data?.url === "string"
      ? json.data.url
      : typeof json?.data?.display_url === "string"
        ? json.data.display_url
        : "";

  if (!res.ok || !json?.success || !uploadedUrl) {
    const apiMessage =
      typeof json?.error?.message === "string" ? json.error.message : "";
    throw new Error(
      apiMessage
        ? `Avatar upload failed: ${apiMessage}`
        : "Avatar upload failed. Please try another image.",
    );
  }

  return uploadedUrl;
}
