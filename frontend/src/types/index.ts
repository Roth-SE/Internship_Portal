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
  websiteUrl: string;
}

export interface InterviewStage {
  id: number;
  stageName: string;
  scheduledDate: string;
  applicationId: number;
}

export interface Application {
  id: number;
  position: string;
  status: HiringStatus;
  creditStatus: CreditStatus;
  userId: number;
  companyId: number;
  academicTerm?: string | null;
  company?: Company;
  user?: User;
  interviewStages?: InterviewStage[];
}

// DTO payloads for POST / PATCH requests
export interface CreateCompanyDto {
  companyName: string;
  industry: string;
  websiteUrl: string;
}

export type UpdateCompanyDto = Partial<CreateCompanyDto>;

// Note: userId is assigned from the JWT on the backend; creditStatus defaults to PENDING
export interface CreateApplicationDto {
  position: string;
  companyId: number;
  status?: HiringStatus;
  academicTerm?: string;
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
