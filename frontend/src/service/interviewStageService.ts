import type { CreateInterviewStageDto, InterviewStage } from '../types';
import { apiRequest } from './api';

export function fetchInterviewStages(): Promise<InterviewStage[]> {
  return apiRequest<InterviewStage[]>('/interview-stages');
}

export function createInterviewStage(dto: CreateInterviewStageDto): Promise<InterviewStage> {
  return apiRequest<InterviewStage>('/interview-stages', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateInterviewStage(
  id: number,
  dto: Partial<CreateInterviewStageDto>,
): Promise<InterviewStage> {
  return apiRequest<InterviewStage>(`/interview-stages/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteInterviewStage(id: number): Promise<InterviewStage> {
  return apiRequest<InterviewStage>(`/interview-stages/${id}`, {
    method: 'DELETE',
  });
}
