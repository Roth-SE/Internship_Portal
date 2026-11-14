// src/types/index.ts
export type HiringStatus = 'Applied' | 'Interviewing' | 'Offer Received' | 'Rejected';
export type CreditStatus = 'Approved' | 'Pending' | 'Rejected';

export interface Application {
  id: number;
  companyName: string;
  division?: string;
  position: string;
  skills?: string;
  hiringStatus: HiringStatus;
  creditStatus: CreditStatus;
  avatarLetter: string;
  avatarBg: string;
  avatarBorder: string;
  avatarText: string;
}