"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import {
  BD_DISTRICT_NAMES,
  getUpazilasForDistrict,
} from "@/lib/bd-locations";
import { uploadAvatarToImgbb, validateAvatarFile } from "@/lib/imgbb";
import { syncUserProfile } from "@/lib/sync-user";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { BloodGroup } from "@/types/donation";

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

export default function RegisterPage() {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const upazilaOptions = getUpazilasForDistrict(district);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setAvatarError(null);
    setAvatarUrl("");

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
      e.target.value = "";
      return;
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  function handleRemoveAvatar() {
    setAvatarFile(null);
    setAvatarPreview(null);
    setAvatarUrl("");
    setAvatarError(null);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
  }

  function handleDistrictChange(value: string) {
    setDistrict(value);
    setUpazila("");
  }

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setAvatarError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      const message = "Full name is required.";
      setError(message);
      toast.error("Registration failed", { description: message });
      return;
    }
    if (!trimmedEmail) {
      const message = "Email is required.";
      setError(message);
      toast.error("Registration failed", { description: message });
      return;
    }
    if (password.length < 8) {
      const message = "Password must be at least 8 characters.";
      setError(message);
      toast.error("Registration failed", { description: message });
      return;
    }
    if (password !== confirmPassword) {
      const message = "Passwords do not match.";
      setError(message);
      toast.error("Registration failed", { description: message });
      return;
    }
    if (!district) {
      const message = "Please select your district.";
      setError(message);
      toast.error("Registration failed", { description: message });
      return;
    }
    if (!upazila) {
      const message = "Please select your upazila / thana.";
      setError(message);
      toast.error("Registration failed", { description: message });
      return;
    }

    setSubmitting(true);

    try {
      let uploadedAvatarUrl = avatarUrl.trim();

      if (avatarFile && !uploadedAvatarUrl) {
        const fileError = validateAvatarFile(avatarFile);
        if (fileError) {
          setAvatarError(fileError);
          setError(fileError);
          toast.error("Avatar upload failed", { description: fileError });
          return;
        }

        setUploadingAvatar(true);
        try {
          uploadedAvatarUrl = await uploadAvatarToImgbb(avatarFile);
          setAvatarUrl(uploadedAvatarUrl);
        } catch (uploadError) {
          const message =
            uploadError instanceof Error
              ? uploadError.message
              : "Avatar upload failed. Please try another image.";
          setAvatarError(message);
          setError(message);
          toast.error("Avatar upload failed", { description: message });
          return;
        } finally {
          setUploadingAvatar(false);
        }
      }

      const { error: authError } = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
        image: uploadedAvatarUrl || undefined,
        callbackURL: "/dashboard",
      });

      if (authError) {
        const message = authError.message || "Could not create your account.";
        setError(message);
        toast.error("Registration failed", { description: message });
        return;
      }

      await syncUserProfile({
        name: trimmedName,
        bloodGroup,
        district,
        upazila,
        phone: phone.trim(),
        avatar: uploadedAvatarUrl || undefined,
      });

      toast.success("Account created", {
        description: "Welcome to PulseBridge.",
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      const message = "Registration failed. Please try again.";
      setError(message);
      toast.error("Registration failed", { description: message });
    } finally {
      setSubmitting(false);
      setUploadingAvatar(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full bg-[#f8fafc] text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-10 lg:py-16">
        <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12">
          <aside className="flex flex-col justify-between border-b border-slate-200 bg-[#f1f5f9] p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-10">
            <div className="space-y-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600 hover:text-rose-700"
              >
                ← Back to PulseBridge
              </Link>
              <h2 className="text-2xl font-bold leading-snug tracking-tight text-slate-950">
                Join the local response list before an emergency hits.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Setting your blood group and district once lets coordinators
                match hospital requests without back-and-forth delays.
              </p>
            </div>

            <div className="mt-10 space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">
                Quick readiness check
              </p>
              <p>
                18–65 yrs, 50+ kg, hydrated, and photo ID at screening. Lab
                cross-matching is always completed at the hospital.
              </p>
            </div>
          </aside>

          <section className="bg-white p-7 sm:p-10 lg:col-span-7 lg:p-12">
            <div className="mx-auto max-w-lg">
              <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
                Donor Onboarding
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                Create your account
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Already registered?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-rose-600 hover:underline"
                >
                  Sign in
                </Link>
              </p>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleRegister} className="mt-6 space-y-6">
                <fieldset className="space-y-3">
                  <legend className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Avatar
                  </legend>
                  <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <UserAvatar
                      name={name || "New donor"}
                      email={email}
                      image={avatarPreview || avatarUrl || null}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <label
                        htmlFor="avatar"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Profile photo{" "}
                        <span className="font-normal text-slate-500">
                          (optional)
                        </span>
                      </label>
                      <input
                        ref={avatarInputRef}
                        id="avatar"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        disabled={submitting}
                        className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-rose-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                      />
                      <p className="text-xs text-slate-500">
                        JPG, PNG, WebP, or GIF up to 5 MB.
                      </p>
                      {avatarFile && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span className="max-w-full truncate">
                            {avatarFile.name}
                          </span>
                          <button
                            type="button"
                            onClick={handleRemoveAvatar}
                            disabled={submitting}
                            className="font-semibold text-rose-600 hover:underline disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                      {avatarUrl && (
                        <p className="break-all text-xs text-emerald-700">
                          Uploaded avatar URL: {avatarUrl}
                        </p>
                      )}
                      <input type="hidden" name="avatar" value={avatarUrl} />
                      {avatarError && (
                        <p
                          role="alert"
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                        >
                          {avatarError}
                        </p>
                      )}
                    </div>
                  </div>
                </fieldset>

                <fieldset className="space-y-3">
                  <legend className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    1. Blood group
                  </legend>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {BLOOD_GROUPS.map((group) => {
                      const selected = bloodGroup === group;
                      return (
                        <button
                          key={group}
                          type="button"
                          onClick={() => setBloodGroup(group)}
                          aria-pressed={selected}
                          className={`rounded-xl border py-2 text-xs font-bold transition ${
                            selected
                              ? "border-rose-600 bg-rose-600 text-white shadow-xs"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                          }`}
                        >
                          {group}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="sr-only">Account credentials</legend>
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Full name
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Walid Rahman"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Phone number
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 1XXX-XXXXXX"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="email"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="password"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Password
                    </label>
                    <input
                      id="password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Confirm password
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    />
                  </div>
                </fieldset>

                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="sr-only">Location</legend>
                  <div>
                    <label
                      htmlFor="district"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      District
                    </label>
                    <select
                      id="district"
                      required
                      value={district}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                    >
                      <option value="">Select district</option>
                      {BD_DISTRICT_NAMES.map((districtName) => (
                        <option key={districtName} value={districtName}>
                          {districtName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="upazila"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Upazila / Thana
                    </label>
                    <select
                      id="upazila"
                      required
                      disabled={!district}
                      value={upazila}
                      onChange={(e) => setUpazila(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                    >
                      <option value="">
                        {district ? "Select upazila / thana" : "Select district first"}
                      </option>
                      {upazilaOptions.map((upazilaName) => (
                        <option key={upazilaName} value={upazilaName}>
                          {upazilaName}
                        </option>
                      ))}
                    </select>
                  </div>
                </fieldset>

                <button
                  type="submit"
                  disabled={submitting || uploadingAvatar}
                  className="w-full rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
                >
                  {uploadingAvatar
                    ? "Uploading avatar..."
                    : submitting
                      ? "Creating account..."
                      : "Create donor account"}
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
