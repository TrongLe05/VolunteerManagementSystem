export interface PageResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export type CampaignStatus =
  | "DRAFT"
  | "UPCOMING"
  | "PUBLISHED"
  | "ONGOING"
  | "COMPLETED"
  | "CANCELLED";

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  startDate: string;
  endDate: string;
  status: CampaignStatus | string;
  organizationId: string;
  organizationName: string;
  createdBy: string;
}

export interface CreateCampaignRequest {
  organizationId: string;
  name: string;
  description?: string | null;
  startDate: string;
  endDate: string;
}

export interface UpdateCampaignRequest {
  id: string;
  name: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  status: string;
}

export interface ActivityLocation {
  id: string;
  activityId: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  allowedRadiusMeters: number;
}

export interface ActivityLocationInput {
  name: string;
  address?: string | null;
  latitude: number;
  longitude: number;
  allowedRadiusMeters: number;
}

export type ActivityStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "OPEN"
  | "PUBLISHED"
  | "ONGOING"
  | "COMPLETED"
  | "CANCELLED";

export interface Activity {
  id: string;
  campaignId: string | null;
  campaignName: string | null;
  organizationId: string;
  organizationName: string;
  name: string;
  description: string | null;
  startTime: string;
  endTime: string;
  registrationDeadline?: string | null;
  capacity: number | null;
  creditDays: number;
  status: ActivityStatus | string;
  createdBy: string;
  registeredCount: number;
  locations: ActivityLocation[];
  requiresRegistration?: boolean;
  imageUrl?: string | null;
  submittedAt?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
}

export interface ActivityCoordinator {
  userId: string;
  username: string;
  email: string;
  fullName: string | null;
  assignedBy: string;
  assignedByName: string;
  assignedAt: string;
}

export interface ReviewActivityRequest {
  approve: boolean;
  rejectionReason?: string | null;
}

export interface AssignActivityCoordinatorRequest {
  userId?: string;
  email?: string;
}

export interface CreateActivityRequest {
  campaignId?: string | null;
  organizationId?: string | null;
  name: string;
  description?: string | null;
  startTime: string;
  endTime: string;
  registrationDeadline?: string | null;
  capacity: number | null;
  creditDays: number;
  requiresRegistration?: boolean;
  locations: ActivityLocationInput[];
}

export interface UpdateActivityRequest {
  id: string;
  name: string;
  description?: string | null;
  startTime: string;
  endTime: string;
  registrationDeadline?: string | null;
  capacity: number | null;
  creditDays: number;
  status: string;
  requiresRegistration?: boolean;
  locations: ActivityLocationInput[];
}

export type RegistrationStatus =
  | "REGISTERED"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export interface MyAttendanceRecord {
  id: string;
  sessionType: "CHECK_IN" | "CHECK_OUT" | string;
  attendedAt: string;
  locationStatus: string;
  locationAccuracyMeters?: number | null;
  verificationMethod: string;
  faceSimilarity?: number | null;
  isLivenessVerified: boolean;
  capturedImageUrl?: string | null;
  status: string;
  creditEarned: number;
  note?: string | null;
}

export interface MyActivityRegistration {
  registrationId: string;
  activityId: string;
  activityName: string;
  campaignName: string;
  organizationName: string;
  startTime: string;
  endTime: string;
  creditDay: number;
  earnedCreditDays?: number;
  isAttendanceCompleted?: boolean;
  activityStatus: string;
  registrationStatus: RegistrationStatus | string;
  registeredAt: string;
  approveAt: string | null;
  attendances?: MyAttendanceRecord[];
}

export interface ActivityRegistrationItem {
  id: string;
  activityId: string;
  volunteerId: string;
  volunteerCode: string;
  fullName: string;
  studentCode: string | null;
  className: string | null;
  phone: string | null;
  organizationName: string;
  status: RegistrationStatus | string;
  registeredAt: string;
  approvedAt: string | null;
  approvedBy: string | null;
}

export interface VolunteerProfile {
  id: string;
  userId: string | null;
  organizationId: string;
  organizationName: string;
  volunteerCode: string;
  email?: string | null;
  studentCode: string | null;
  fullName: string;
  gender: string | null;
  phone: string | null;
  className: string | null;
  dateOfBirth: string | null;
  joinedAt: string;
  isActive?: boolean;
  consentFaceAuth: boolean;
  consentGivenAt: string | null;
}

export interface CreateVolunteerRequest {
  organizationId: string;
  fullName: string;
  email: string;
  studentCode?: string | null;
  className?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  phone?: string | null;
}

export interface UpdateVolunteerRequest {
  id: string;
  organizationId: string;
  fullName: string;
  email?: string | null;
  studentCode?: string | null;
  className?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  phone?: string | null;
  isActive: boolean;
}

export interface DeleteVolunteerResult {
  deleted: boolean;
  softDeactivated: boolean;
  message: string;
}

export interface VolunteerCreditRecord {
  id: string;
  activityId?: string | null;
  activityName?: string | null;
  activityRegistrationId?: string | null;
  creditDays: number;
  recordType:
    | "ACTIVITY_COMPLETION"
    | "MANUAL_AWARD"
    | "BLOOD_DONATION"
    | "ADJUSTMENT"
    | "PENALTY"
    | string;
  awardedAt: string;
  awardedBy?: string | null;
  awardedByName?: string | null;
  reason?: string | null;
  status: "OFFICIAL" | "REVOKED" | string;
}

export interface VolunteerCreditSummary {
  volunteerId: string;
  fullName: string;
  studentCode?: string | null;
  totalCreditDays: number;
  totalOfficialRecords: number;
  records: VolunteerCreditRecord[];
}

export interface GrantManualCreditRequest {
  volunteerId: string;
  creditDays: number;
  recordType: string;
  reason: string;
  activityId?: string | null;
}
