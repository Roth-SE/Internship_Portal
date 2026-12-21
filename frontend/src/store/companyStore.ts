import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type {
  Company,
  CompanyStatus,
  CreateCompanyDto,
  RequestCompanyDto,
  UpdateCompanyDto,
} from '../types';
import {
  fetchCompanies as fetchFromService,
  createCompany as createFromService,
  requestCompany as requestFromService,
  fetchMyCompanyRequests as fetchMyRequestsFromService,
  approveCompany as approveFromService,
  rejectCompany as rejectFromService,
  updateCompany as updateFromService,
  deleteCompany as deleteFromService,
} from '../service/companyService';

export const useCompanyStore = defineStore('companies', () => {
  const companies = ref<Company[]>([]);
  const myRequests = ref<Company[]>([]);
  const isLoading = ref<boolean>(false);
  const error = ref<string | null>(null);
  const isLoadingRequests = ref<boolean>(false);
  const requestsError = ref<string | null>(null);

  const approvedCompanies = computed<Company[]>(() =>
    companies.value.filter((c) => c.status === 'APPROVED')
  );

  const pendingCompanies = computed<Company[]>(() =>
    companies.value.filter((c) => c.status === 'PENDING')
  );

  const fetchCompanies = async (status?: CompanyStatus): Promise<void> => {
    isLoading.value = true;
    error.value = null;
    try {
      companies.value = await fetchFromService(status);
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load companies';
    } finally {
      isLoading.value = false;
    }
  };

  const fetchMyRequests = async (): Promise<void> => {
    isLoadingRequests.value = true;
    requestsError.value = null;
    try {
      myRequests.value = await fetchMyRequestsFromService();
    } catch (err) {
      requestsError.value =
        err instanceof Error ? err.message : 'Failed to load your company requests';
    } finally {
      isLoadingRequests.value = false;
    }
  };

  const addCompany = async (dto: CreateCompanyDto): Promise<Company> => {
    const created = await createFromService(dto);
    companies.value.unshift(created);
    return created;
  };

  const requestCompany = async (dto: RequestCompanyDto): Promise<Company> => {
    const created = await requestFromService(dto);
    myRequests.value.unshift(created);
    return created;
  };

  const approveCompany = async (id: number): Promise<Company> => {
    const updated = await approveFromService(id);
    const index = companies.value.findIndex((c) => c.id === id);
    if (index !== -1) {
      companies.value[index] = updated;
    } else {
      companies.value.unshift(updated);
    }
    return updated;
  };

  const rejectCompany = async (id: number): Promise<Company> => {
    const updated = await rejectFromService(id);
    const index = companies.value.findIndex((c) => c.id === id);
    if (index !== -1) {
      companies.value[index] = updated;
    }
    return updated;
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
    myRequests.value = [];
    isLoading.value = false;
    error.value = null;
    isLoadingRequests.value = false;
    requestsError.value = null;
  };

  return {
    companies,
    myRequests,
    approvedCompanies,
    pendingCompanies,
    isLoading,
    error,
    isLoadingRequests,
    requestsError,
    fetchCompanies,
    fetchMyRequests,
    addCompany,
    requestCompany,
    approveCompany,
    rejectCompany,
    updateCompany,
    deleteCompany,
    reset,
  };
});
