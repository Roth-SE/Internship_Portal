import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Application } from '../types';
import { fetchApplications as fetchFromService } from '../service/applicationService';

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

  const addApplication = (newApp: Application): void => {
    applications.value.unshift(newApp);
  };

  return { applications, isLoading, error, fetchApplications, addApplication };
});