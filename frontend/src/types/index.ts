// Shared types matching api/prisma/schema.prisma and NestJS DTOs

export type Role = 'STUDENT' | 'ADMIN';

export type HiringStatus =
  | 'APPLIED'
  | 'INTERVIEWING'
  | 'OFFER_EXTENDED'
  | 'OFFER_ACCEPTED'
  | 'WITHDRAWN'
  | 'REJECTED';

export type CreditStatus = 'APPROVED' | 'PENDING';

export type CompanyStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface MessageResponse {
  message: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export interface CreateUserDto {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Company {
  id: number;
  companyName: string;
  industry: string;
  websiteUrl?: string | null;
  status: CompanyStatus;
  requestedById?: number | null;
  requestedBy?: User | null;
}

export interface InterviewStage {
  id: number;
  stageName: string;
  scheduledDate: string;
  applicationId: number;
  application?: Application;
}

export interface Application {
  id: number;
  position: string;
  status: HiringStatus;
  creditStatus: CreditStatus;
  userId: number;
  companyId: number;
  academicTerm?: string | null;
  duration?: string | null;
  company?: Company;
  user?: User;
  interviewStages?: InterviewStage[];
}

// DTO payloads for POST / PATCH requests
export interface CreateCompanyDto {
  companyName: string;
  industry: string;
  websiteUrl?: string;
}

export type RequestCompanyDto = CreateCompanyDto;

export type UpdateCompanyDto = Partial<CreateCompanyDto>;

// Note: userId is assigned from the JWT on the backend; creditStatus defaults to PENDING
export interface CreateApplicationDto {
  position: string;
  companyId: number;
  status?: HiringStatus;
  academicTerm?: string;
  duration?: string;
}

export interface UpdateApplicationDto extends Partial<CreateApplicationDto> {
  creditStatus?: CreditStatus;
}

export interface CreateInterviewStageDto {
  stageName: string;
  scheduledDate: string;
  applicationId: number;
}

// Human-readable labels for Prisma enums
export const HIRING_STATUS_LABELS: Record<HiringStatus, string> = {
  APPLIED: 'Applied',
  INTERVIEWING: 'Interviewing',
  OFFER_EXTENDED: 'Offer Extended',
  OFFER_ACCEPTED: 'Offer Accepted',
  WITHDRAWN: 'Withdrawn',
  REJECTED: 'Rejected',
};

export const CREDIT_STATUS_LABELS: Record<CreditStatus, string> = {
  APPROVED: 'Approved',
  PENDING: 'Pending',
};

export const COMPANY_STATUS_LABELS: Record<CompanyStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export const ACADEMIC_TERMS = [
  'Semester 1 (2026–2027)',
  'Semester 2 (2026–2027)',
  'Summer 2027',
] as const;

export const DURATION_OPTIONS = [
  '1 month',
  '2 months',
  '3 months',
  '6 months',
] as const;
