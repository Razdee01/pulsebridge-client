import RequestsQueue from "@/components/dashboard/RequestsQueue";

export default function AdminManageRequestsPage() {
  return (
    <RequestsQueue
      requireAdmin
      showDelete
      title="Manage Blood Donation Requests"
      description="Review every request in the queue, update donation statuses, and delete requests when necessary."
    />
  );
}
