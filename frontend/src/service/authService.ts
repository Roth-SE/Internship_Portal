import type { AuthResponse, User } from '../types';
import { apiRequest } from './api';

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function me(): Promise<User> {
  return apiRequest<User>('/auth/me');
}
