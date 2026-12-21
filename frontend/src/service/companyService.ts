import type {
  Company,
  CompanyStatus,
  CreateCompanyDto,
  RequestCompanyDto,
  UpdateCompanyDto,
} from '../types';
import { apiRequest } from './api';

export function fetchCompanies(status?: CompanyStatus): Promise<Company[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<Company[]>(`/companies${query}`);
}

export function createCompany(dto: CreateCompanyDto): Promise<Company> {
  return apiRequest<Company>('/companies', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function requestCompany(dto: RequestCompanyDto): Promise<Company> {
  return apiRequest<Company>('/companies/request', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function fetchMyCompanyRequests(): Promise<Company[]> {
  return apiRequest<Company[]>('/companies/my-requests');
}

export function approveCompany(id: number): Promise<Company> {
  return apiRequest<Company>(`/companies/${id}/approve`, {
    method: 'PATCH',
  });
}

export function rejectCompany(id: number): Promise<Company> {
  return apiRequest<Company>(`/companies/${id}/reject`, {
    method: 'PATCH',
  });
}

export function updateCompany(id: number, dto: UpdateCompanyDto): Promise<Company> {
  return apiRequest<Company>(`/companies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteCompany(id: number): Promise<Company> {
  return apiRequest<Company>(`/companies/${id}`, {
    method: 'DELETE',
  });
}
