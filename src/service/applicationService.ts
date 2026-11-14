import type { Application } from '../types';

export async function fetchApplications(): Promise<Application[]> {
  const response = await fetch('/mock/applications.json');
  if (!response.ok) {
    throw new Error('Failed to load applications');
  }
  return response.json();
}