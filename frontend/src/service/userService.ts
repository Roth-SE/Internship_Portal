import type { CreateUserDto, MessageResponse, User } from '../types';
import { apiRequest } from './api';

export function fetchUsers(): Promise<User[]> {
  return apiRequest<User[]>('/users');
}

export function createUser(dto: CreateUserDto): Promise<User> {
  return apiRequest<User>('/users', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function resetUserPassword(
  userId: number,
  newPassword: string,
): Promise<MessageResponse> {
  return apiRequest<MessageResponse>(`/users/${userId}/reset-password`, {
    method: 'PATCH',
    body: JSON.stringify({ newPassword }),
  });
}
