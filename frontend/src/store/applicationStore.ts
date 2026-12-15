import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Application, CreateApplicationDto, UpdateApplicationDto } from '../types';
import {
  fetchApplications as fetchFromService,
  createApplication as createFromService,
  updateApplication as updateFromService,
  deleteApplication as deleteFromService,
} from '../service/applicationService';

export const useApplicationStore = defineStore('applications', () => {
  const applications = ref<Application[]>([]);
  const isLoading = ref<boolean>(false);
  const error = ref<string | null>(null);

  const fetchApplications = async (): Promise<void> => {
    isLoading.value = true;
    error.value = null;
    try {
      applications.value = await fetchFromService();
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load applications';
    } finally {
      isLoading.value = false;
    }
  };

  const addApplication = async (dto: CreateApplicationDto): Promise<Application> => {
    const created = await createFromService(dto);
    applications.value.unshift(created);
    return created;
  };

  const updateApplication = async (id: number, dto: UpdateApplicationDto): Promise<Application> => {
    const updated = await updateFromService(id, dto);
    const index = applications.value.findIndex((app) => app.id === id);
    if (index !== -1) {
      applications.value[index] = updated;
    }
    return updated;
  };

  const deleteApplication = async (id: number): Promise<void> => {
    await deleteFromService(id);
    applications.value = applications.value.filter((app) => app.id !== id);
  };

  const reset = (): void => {
    applications.value = [];
    isLoading.value = false;
    error.value = null;
  };

  return {
    applications,
    isLoading,
    error,
    fetchApplications,
    addApplication,
    updateApplication,
    deleteApplication,
    reset,
  };
});
