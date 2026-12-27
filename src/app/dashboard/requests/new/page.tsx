import { redirect } from "next/navigation";

export default function LegacyCreateRequestPage() {
  redirect("/dashboard/create-donation-request");
}
