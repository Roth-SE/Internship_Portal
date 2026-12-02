import type { Company, CreateCompanyDto, UpdateCompanyDto } from '../types';
import { apiRequest } from './api';

export function fetchCompanies(): Promise<Company[]> {
  return apiRequest<Company[]>('/companies');
}

export function createCompany(dto: CreateCompanyDto): Promise<Company> {
  return apiRequest<Company>('/companies', {
    method: 'POST',
    body: JSON.stringify(dto),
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
