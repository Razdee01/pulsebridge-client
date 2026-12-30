"use client";

import { FormEvent, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  BD_DISTRICT_NAMES,
  getUpazilasForDistrict,
} from "@/lib/bd-locations";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

interface DonorItem {
  _id?: string;
  authUserId?: string;
  name: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  phone?: string;
  status?: "active" | "blocked";
}

export default function FindDonorPage() {
  const [bloodGroup, setBloodGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");

  const [hasSearched, setHasSearched] = useState(false);
  const [donors, setDonors] = useState<DonorItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upazilaOptions = getUpazilasForDistrict(district);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!bloodGroup && !district.trim() && !upazila.trim()) {
      setError("Pick a blood group, district, or upazila to search.");
      return;
    }

    setHasSearched(true);
    setLoading(true);

    try {
      const params = new URLSearchParams();
      if (bloodGroup) params.set("bloodGroup", bloodGroup);
      if (district.trim()) params.set("district", district.trim());
      if (upazila.trim()) params.set("upazila", upazila.trim());

      const res = await fetch(`${API_URL}/api/donors?${params.toString()}`, {
        cache: "no-store",
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.message || `Search failed (${res.status})`);
      }

      const list: DonorItem[] = Array.isArray(json)
        ? json
        : (json?.donors ?? json?.data ?? []);
      setDonors(list);
    } catch (err) {
      setDonors([]);
      setError(err instanceof Error ? err.message : "Could not search donors.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
          Donor Directory
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
          Find a Donor
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Search by blood group and location to view matching active donors.
        </p>
      </div>

      <Card className="border-slate-200 shadow-xs">
        <CardContent className="pt-6">
          <form
            onSubmit={handleSearch}
            className="grid gap-4 sm:grid-cols-4 sm:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="donor-blood-group">Blood Group</Label>
              <select
                id="donor-blood-group"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500"
              >
                <option value="">Any group</option>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="donor-district">District</Label>
              <select
                id="donor-district"
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setUpazila("");
                }}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500"
              >
                <option value="">Any district</option>
                {BD_DISTRICT_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="donor-upazila">Upazila</Label>
              <select
                id="donor-upazila"
                value={upazila}
                onChange={(e) => setUpazila(e.target.value)}
                disabled={!district}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs outline-none focus:border-rose-500 disabled:bg-slate-50 disabled:text-slate-500"
              >
                <option value="">
                  {district ? "Any upazila" : "Select district first"}
                </option>
                {upazilaOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="bg-rose-600 hover:bg-rose-700"
            >
              {loading ? "Searching..." : "Search Donors"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {!hasSearched && !error && (
        <Card className="border-dashed border-slate-300 shadow-none">
          <CardContent className="py-12 text-center text-sm text-slate-500">
            No donors shown yet. Select criteria above and click{" "}
            <span className="font-medium text-slate-700">Search Donors</span>.
          </CardContent>
        </Card>
      )}

      {hasSearched && !loading && !error && donors.length === 0 && (
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="py-10 text-center text-sm text-slate-600">
            No matching donors found for that search.
          </CardContent>
        </Card>
      )}

      {hasSearched && donors.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {donors.map((donor, idx) => (
            <Card
              key={donor._id || donor.authUserId || idx}
              className="border-slate-200 shadow-xs"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-semibold text-slate-950">
                  {donor.name}
                </CardTitle>
                {donor.bloodGroup && (
                  <Badge
                    variant="outline"
                    className="border-rose-200 bg-rose-50 text-rose-700"
                  >
                    {donor.bloodGroup}
                  </Badge>
                )}
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-slate-600">
                <p>
                  {[donor.district, donor.upazila].filter(Boolean).join(", ") ||
                    "Location not listed"}
                </p>
                {donor.phone && <p className="text-slate-500">{donor.phone}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
