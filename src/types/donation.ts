export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export type RequestStatus =
  | "pending"
  | "in_progress"
  | "fulfilled"
  | "cancelled";

export interface DonationRequest {
  id?: string;
  _id?: string;
  patientName?: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  hospitalName: string;
  district: string;
  upazila: string;
  status: RequestStatus | string;
  neededBy?: string;
  contactPhone?: string;
  notes?: string;
  createdAt?: string;
}

export type PublicDonationRequest = DonationRequest;
