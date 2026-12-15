import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Company, CreateCompanyDto, UpdateCompanyDto } from '../types';
import {
  fetchCompanies as fetchFromService,
  createCompany as createFromService,
  updateCompany as updateFromService,
  deleteCompany as deleteFromService,
} from '../service/companyService';

export const useCompanyStore = defineStore('companies', () => {
  const companies = ref<Company[]>([]);
  const isLoading = ref<boolean>(false);
  const error = ref<string | null>(null);

  const fetchCompanies = async (): Promise<void> => {
    isLoading.value = true;
    error.value = null;
    try {
      companies.value = await fetchFromService();
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load companies';
    } finally {
      isLoading.value = false;
    }
  };

  const addCompany = async (dto: CreateCompanyDto): Promise<Company> => {
    const created = await createFromService(dto);
    companies.value.unshift(created);
    return created;
  };

  const updateCompany = async (id: number, dto: UpdateCompanyDto): Promise<Company> => {
    const updated = await updateFromService(id, dto);
    const index = companies.value.findIndex((c) => c.id === id);
    if (index !== -1) {
      companies.value[index] = updated;
    }
    return updated;
  };

  const deleteCompany = async (id: number): Promise<void> => {
    await deleteFromService(id);
    companies.value = companies.value.filter((c) => c.id !== id);
  };

  const reset = (): void => {
    companies.value = [];
    isLoading.value = false;
    error.value = null;
  };

  return {
    companies,
    isLoading,
    error,
    fetchCompanies,
    addCompany,
    updateCompany,
    deleteCompany,
    reset,
  };
});
