"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient, useSession } from "@/lib/auth-client";
import { fetchWithJwt } from "@/lib/jwt";
import {
  BD_DISTRICT_NAMES,
  getUpazilasForDistrict,
} from "@/lib/bd-locations";
import { uploadAvatarToImgbb, validateAvatarFile } from "@/lib/imgbb";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

const BLOOD_GROUPS: BloodGroup[] = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

interface UserProfile {
  authUserId: string;
  name: string;
  email: string;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  phone?: string;
  avatar?: string;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
}

interface ProfileForm {
  name: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  avatar: string;
}

function toForm(profile: UserProfile): ProfileForm {
  return {
    name: profile.name ?? "",
    bloodGroup: profile.bloodGroup ?? "",
    district: profile.district ?? "",
    upazila: profile.upazila ?? "",
    avatar: profile.avatar ?? "",
  };
}

function statusBadgeClass(status: UserProfile["status"]) {
  return status === "active"
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : "border-rose-200 bg-rose-50 text-rose-700";
}

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading, refetch: refetchSession } =
    useSession();
  const isLoggedIn = Boolean(session?.user);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    name: "",
    bloodGroup: "",
    district: "",
    upazila: "",
    avatar: "",
  });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    setAvatarError(null);
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setAvatarFile(null);
      setAvatarPreview(null);
      return;
    }
    const validationError = validateAvatarFile(file);
    if (validationError) {
      setAvatarError(validationError);
      setAvatarFile(null);
      setAvatarPreview(null);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  function handleRemoveAvatar() {
    setAvatarFile(null);
    setAvatarPreview(null);
    setAvatarError(null);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
  }

  const upazilaOptions = getUpazilasForDistrict(form.district);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isLoggedIn) {
      router.replace("/login");
      return;
    }

    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchWithJwt(`${API_URL}/api/users/me`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          if (active) router.replace("/login");
          return;
        }

        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(json?.message || `Failed to load profile (${res.status})`);
        }

        const data = (json?.data ?? json) as UserProfile;
        if (active) {
          setProfile(data);
          setForm(toForm(data));
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load your profile.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [isLoggedIn, sessionLoading, router]);

  async function handleSave() {
    if (!profile) return;
    setError(null);
    setSuccess(null);

    const name = form.name.trim();
    if (!name) {
      const message = "Name is required.";
      setError(message);
      toast.error("Profile not saved", { description: message });
      return;
    }

    const bloodGroup = form.bloodGroup.trim();
    if (bloodGroup && !BLOOD_GROUPS.includes(bloodGroup as BloodGroup)) {
      const message =
        "Blood group must be one of A+, A-, B+, B-, AB+, AB-, O+, O-.";
      setError(message);
      toast.error("Profile not saved", { description: message });
      return;
    }

    setSaving(true);
    try {
      let avatarValue = form.avatar.trim();
      if (avatarFile) {
        setAvatarUploading(true);
        try {
          avatarValue = await uploadAvatarToImgbb(avatarFile);
        } catch (uploadErr) {
          const message =
            uploadErr instanceof Error
              ? uploadErr.message
              : "Avatar upload failed. Please try another image.";
          setAvatarError(message);
          toast.error("Avatar upload failed", { description: message });
          return;
        } finally {
          setAvatarUploading(false);
        }
      }

      const payload: Record<string, string> = {
        name,
        district: form.district.trim(),
        upazila: form.upazila.trim(),
        avatar: avatarValue,
      };
      if (bloodGroup) payload.bloodGroup = bloodGroup;

      const res = await fetchWithJwt(`${API_URL}/api/users/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const fieldErrors =
          json?.errors && typeof json.errors === "object"
            ? Object.values(json.errors).flat().filter(Boolean).join(" ")
            : "";
        throw new Error(
          fieldErrors ||
            json?.message ||
            `Failed to save profile (${res.status})`,
        );
      }

      const updated = (json?.data ?? json) as UserProfile;
      setProfile(updated);
      setForm(toForm(updated));

      // Keep Better Auth's user record/session (navbar, dashboard welcome)
      // in sync with the profile name and avatar.
      const { error: authError } = await authClient.updateUser({
        name: updated.name,
        image: updated.avatar?.trim() || null,
      });

      if (authError) {
        const message =
          authError.message ||
          "Profile saved, but your sign-in session could not be updated. Please try again.";
        setError(message);
        toast.error("Profile partially saved", { description: message });
        return;
      }

      await refetchSession();
      setAvatarFile(null);
      setAvatarPreview(null);
      setAvatarError(null);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
      setEditing(false);
      const message = "Profile updated successfully.";
      setSuccess(message);
      toast.success("Profile updated", {
        description: "Your donor details have been saved.",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not save your profile.";
      setError(message);
      toast.error("Could not save profile", { description: message });
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    if (profile) setForm(toForm(profile));
    setEditing(false);
    setError(null);
    setSuccess(null);
    handleRemoveAvatar();
  }

  if (sessionLoading || !isLoggedIn) {
    return (
      <div className="py-10 text-sm text-slate-600">Checking session...</div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
          Account
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your donor details up to date for coordinators.
        </p>
      </div>

      {loading && (
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="py-8 text-sm text-slate-600">
            Loading profile...
          </CardContent>
        </Card>
      )}

      {!loading && !profile && (
        <Card className="border-rose-200 bg-rose-50 shadow-xs">
          <CardContent className="py-6 text-sm text-rose-800" role="alert">
            {error || "Could not load your profile."}
          </CardContent>
        </Card>
      )}

      {!loading && profile && (
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="text-xl font-bold text-slate-950">
                Profile Details
              </CardTitle>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="outline" className="capitalize">
                  {profile.role}
                </Badge>
                <Badge
                  variant="outline"
                  className={`capitalize ${statusBadgeClass(profile.status)}`}
                >
                  {profile.status}
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {editing ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-rose-600 hover:bg-rose-700"
                  >
                    {saving ? "Saving..." : "Save"}
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  onClick={() => {
                    setEditing(true);
                    setError(null);
                    setSuccess(null);
                  }}
                  className="bg-rose-600 hover:bg-rose-700"
                >
                  Edit
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              >
                {success}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="profile-email">
                  Email
                  <span className="text-xs font-normal text-slate-400">
                    (locked)
                  </span>
                </Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  readOnly
                  className="bg-slate-50 text-slate-600"
                />
                <p className="text-xs text-slate-500">
                  Email is managed by your login account and cannot be edited.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full Name</Label>
                <Input
                  id="profile-name"
                  value={form.name}
                  readOnly={!editing}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-blood-group">Blood Group</Label>
                <select
                  id="profile-blood-group"
                  value={form.bloodGroup}
                  disabled={!editing}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      bloodGroup: e.target.value,
                    }))
                  }
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500 disabled:bg-slate-50 disabled:text-slate-600"
                >
                  <option value="">Select blood group</option>
                  {form.bloodGroup &&
                    !BLOOD_GROUPS.includes(form.bloodGroup as BloodGroup) && (
                      <option value={form.bloodGroup}>{form.bloodGroup}</option>
                    )}
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-district">District</Label>
                <select
                  id="profile-district"
                  value={form.district}
                  disabled={!editing}
                  onChange={(e) => {
                    const district = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      district,
                      upazila:
                        prev.district === district ? prev.upazila : "",
                    }));
                  }}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500 disabled:bg-slate-50 disabled:text-slate-600"
                >
                  <option value="">Select district</option>
                  {form.district &&
                    !BD_DISTRICT_NAMES.includes(form.district) && (
                      <option value={form.district}>{form.district}</option>
                    )}
                  {BD_DISTRICT_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-upazila">Upazila / Thana</Label>
                <select
                  id="profile-upazila"
                  value={form.upazila}
                  disabled={!editing || !form.district}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, upazila: e.target.value }))
                  }
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500 disabled:bg-slate-50 disabled:text-slate-600"
                >
                  <option value="">Select upazila</option>
                  {form.upazila &&
                    !upazilaOptions.includes(form.upazila) && (
                      <option value={form.upazila}>{form.upazila}</option>
                    )}
                  {upazilaOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3 sm:col-span-2">
                <Label>Profile Picture</Label>
                <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <UserAvatar
                    name={form.name || profile.name}
                    email={profile.email}
                    image={avatarPreview || form.avatar || null}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    {editing ? (
                      <>
                        <input
                          ref={avatarInputRef}
                          id="profile-avatar-file"
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleAvatarChange}
                          disabled={saving || avatarUploading}
                          className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-rose-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        <p className="text-xs text-slate-500">
                          JPG, PNG, WebP, or GIF up to 5 MB. Uploaded to ImgBB
                          when you save.
                        </p>
                        {avatarUploading && (
                          <p className="text-xs text-slate-600">
                            Uploading avatar...
                          </p>
                        )}
                        {avatarFile && (
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                            <span className="max-w-full truncate">
                              {avatarFile.name}
                            </span>
                            <button
                              type="button"
                              onClick={handleRemoveAvatar}
                              disabled={saving || avatarUploading}
                              className="font-semibold text-rose-600 hover:underline disabled:opacity-50"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                        {avatarError && (
                          <p
                            role="alert"
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                          >
                            {avatarError}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-slate-600">
                        {form.avatar
                          ? "Profile photo synced with your account."
                          : "No profile photo uploaded yet."}
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-avatar">Avatar URL</Label>
                  <Input
                    id="profile-avatar"
                    type="url"
                    value={form.avatar}
                    readOnly={!editing}
                    placeholder="https://example.com/avatar.jpg"
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, avatar: e.target.value }))
                    }
                  />
                  {editing && (
                    <p className="text-xs text-slate-500">
                      Optional: paste an image URL, or upload a file above
                      (the uploaded file takes precedence on save).
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
