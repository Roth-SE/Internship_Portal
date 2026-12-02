import type { Application, CreateApplicationDto, UpdateApplicationDto } from '../types';
import { apiRequest } from './api';

export function fetchApplications(): Promise<Application[]> {
  return apiRequest<Application[]>('/applications');
}

export function fetchApplicationById(id: number): Promise<Application> {
  return apiRequest<Application>(`/applications/${id}`);
}

export function createApplication(dto: CreateApplicationDto): Promise<Application> {
  return apiRequest<Application>('/applications', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateApplication(id: number, dto: UpdateApplicationDto): Promise<Application> {
  return apiRequest<Application>(`/applications/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteApplication(id: number): Promise<Application> {
  return apiRequest<Application>(`/applications/${id}`, {
    method: 'DELETE',
  });
}
