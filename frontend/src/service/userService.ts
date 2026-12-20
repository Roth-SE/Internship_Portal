import type { CreateUserDto, User } from '../types';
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
