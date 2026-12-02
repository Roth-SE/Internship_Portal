import type { User } from '../types';
import { apiRequest } from './api';

export function fetchUsers(): Promise<User[]> {
  return apiRequest<User[]>('/users');
}
