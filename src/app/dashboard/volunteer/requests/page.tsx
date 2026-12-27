import { redirect } from "next/navigation";

export default function VolunteerRequestsRedirectPage() {
  redirect("/dashboard/all-blood-donation-request");
}
