<script setup lang="ts">
import NavBar from '../components/NavBar.vue';
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useCompanyStore } from '../store/companyStore';
import { useAuthStore } from '../store/authStore';
import { useApplicationStore } from '../store/applicationStore';
import {
  COMPANY_STATUS_LABELS,
  type Company,
  type CompanyStatus,
  type CreateCompanyDto,
} from '../types';

const router = useRouter();
const authStore = useAuthStore();
const appStore = useApplicationStore();
const isAdmin = computed<boolean>(() => authStore.isAdmin);

const companyStore = useCompanyStore();
const approvedCompanies = computed<Company[]>(() => companyStore.approvedCompanies);
const pendingCompanies = computed<Company[]>(() => companyStore.pendingCompanies);
const myRequests = computed<Company[]>(() => companyStore.myRequests);

type AdminTab = 'approved' | 'pending';
type StudentTab = 'directory' | 'my-requests';
const activeTab = ref<AdminTab | StudentTab>('approved');

onMounted(async () => {
  if (!isAdmin.value) {
    activeTab.value = 'directory';
    await Promise.all([
      companyStore.fetchCompanies(),
      companyStore.fetchMyRequests(),
    ]);
  } else {
    activeTab.value = 'approved';
    await companyStore.fetchCompanies();
  }
});

function handleLogout(): void {
  authStore.logout();
  appStore.reset();
  router.push('/login');
}

// Feedback banner
const statusMessage = ref<string>('');
const actionError = ref<string>('');
let statusTimer: ReturnType<typeof setTimeout> | undefined;

function showSuccess(msg: string): void {
  actionError.value = '';
  statusMessage.value = msg;
  if (statusTimer) clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    statusMessage.value = '';
  }, 5000);
}

// Admin Add Company form
const form = reactive<CreateCompanyDto>({
  companyName: '',
  industry: '',
  websiteUrl: '',
});

const isSubmitting = ref<boolean>(false);
const submitError = ref<string>('');
const removingIds = ref<number[]>([]);
const reviewingIds = ref<number[]>([]);

const partnerCount = computed<number>(() => approvedCompanies.value.length);

// Student Request Company modal
const isRequestModalOpen = ref<boolean>(false);
const isRequesting = ref<boolean>(false);
const requestError = ref<string>('');
const requestForm = reactive<CreateCompanyDto>({
  companyName: '',
  industry: '',
  websiteUrl: '',
});

function openRequestModal(): void {
  requestError.value = '';
  requestForm.companyName = '';
  requestForm.industry = '';
  requestForm.websiteUrl = '';
  isRequestModalOpen.value = true;
}

function closeRequestModal(): void {
  isRequestModalOpen.value = false;
  requestError.value = '';
}

async function handleRequestCompany(): Promise<void> {
  requestError.value = '';
  const companyName = requestForm.companyName.trim();
  const industry = requestForm.industry.trim();
  const websiteUrl = requestForm.websiteUrl?.trim() ?? '';

  if (!companyName || !industry) {
    requestError.value = 'Company name and industry are required.';
    return;
  }

  isRequesting.value = true;
  try {
    const payload: CreateCompanyDto = { companyName, industry };
    if (websiteUrl) {
      payload.websiteUrl = websiteUrl;
    }
    const created = await companyStore.requestCompany(payload);
    closeRequestModal();
    activeTab.value = 'my-requests';
    showSuccess(`Request submitted for "${created.companyName}". Waiting for coordinator approval.`);
  } catch (err) {
    requestError.value = err instanceof Error ? err.message : 'Failed to submit company request.';
  } finally {
    isRequesting.value = false;
  }
}

// Admin Approve / Reject
async function handleApprove(company: Company): Promise<void> {
  actionError.value = '';
  reviewingIds.value.push(company.id);
  try {
    await companyStore.approveCompany(company.id);
    showSuccess(`"${company.companyName}" has been approved and added to the shared directory.`);
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : 'Failed to approve company.';
  } finally {
    reviewingIds.value = reviewingIds.value.filter((id) => id !== company.id);
  }
}

async function handleReject(company: Company): Promise<void> {
  actionError.value = '';
  reviewingIds.value.push(company.id);
  try {
    await companyStore.rejectCompany(company.id);
    showSuccess(`"${company.companyName}" request has been rejected.`);
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : 'Failed to reject company.';
  } finally {
    reviewingIds.value = reviewingIds.value.filter((id) => id !== company.id);
  }
}

const avatarPalettes = [
  'bg-[#EDE9FE] border-[#DDD6FE]/60 text-[#7C67E8]',
  'bg-[#E0F2FE] border-[#BAE6FD]/60 text-[#0284C7]',
  'bg-[#F3E8FF] border-[#E9D5FF]/60 text-[#9333EA]',
  'bg-[#FEE2E2] border-[#FECACA]/60 text-[#DC2626]',
];

function avatarClassFor(id: number): string {
  return avatarPalettes[id % avatarPalettes.length];
}

function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}

function statusBadgeClass(status: CompanyStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]/70';
    case 'REJECTED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'PENDING':
    default:
      return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]/70';
  }
}

// POST /companies (Admin)
async function addCompany(): Promise<void> {
  submitError.value = '';
  const companyName = form.companyName.trim();
  const industry = form.industry.trim();
  const websiteUrl = form.websiteUrl?.trim() ?? '';
  if (!companyName || !industry) return;

  isSubmitting.value = true;
  try {
    const payload: CreateCompanyDto = { companyName, industry };
    if (websiteUrl) {
      payload.websiteUrl = websiteUrl;
    }
    await companyStore.addCompany(payload);
    form.companyName = '';
    form.industry = '';
    form.websiteUrl = '';
    showSuccess(`"${companyName}" added to the approved directory.`);
  } catch (err) {
    submitError.value = err instanceof Error ? err.message : 'Failed to create company.';
  } finally {
    isSubmitting.value = false;
  }
}

// DELETE /companies/:id (Admin)
function deleteCompany(id: number): void {
  removingIds.value.push(id);
  setTimeout(async () => {
    try {
      await companyStore.deleteCompany(id);
    } catch (err) {
      actionError.value = err instanceof Error ? err.message : 'Failed to delete company.';
    } finally {
      removingIds.value = removingIds.value.filter((rid) => rid !== id);
    }
  }, 200);
}

// PATCH /companies/:id (Admin)
async function editCompany(company: Company): Promise<void> {
  const newName = prompt('Update Company Name:', company.companyName);
  if (newName === null) return;

  const newIndustry = prompt('Update Industry:', company.industry);
  if (newIndustry === null) return;

  const newWebsite = prompt('Update Website URL (optional):', company.websiteUrl ?? '');
  if (newWebsite === null) return;

  try {
    await companyStore.updateCompany(company.id, {
      companyName: newName.trim() || company.companyName,
      industry: newIndustry.trim() || company.industry,
      websiteUrl: newWebsite.trim() || undefined,
    });
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : 'Failed to update company.';
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <NavBar
      :portal="isAdmin ? 'coordinator' : 'student'"
      :active="isAdmin ? 'Manage Companies' : 'Company Directory'"
    />

    <main class="w-full pt-16 bg-canvas flex-1">
      <div class="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-space-xl">
        <div class="flex flex-col w-full">
          <!-- Page introduction & partner count / request button -->
          <div class="w-full mb-space-lg flex flex-col md:flex-row md:items-end justify-between gap-space-md">
            <div>
              <div class="font-label-sm text-label-sm uppercase tracking-wider text-sky-600 mb-space-xs flex items-center gap-space-xs">
                <span class="w-2 h-2 rounded-full bg-sky-500 inline-block"></span>
                Department Directory Management
              </div>
              <h1 class="font-headline-xl text-headline-xl text-charcoal tracking-tight">
                {{ isAdmin ? 'Manage Company Directory' : 'Partner Company Directory' }}
              </h1>
              <p class="font-body-md text-body-md text-muted-slate mt-space-xs">
                {{
                  isAdmin
                    ? 'Register accredited institutional partner organizations and review student-submitted company requests.'
                    : 'Browse approved partner organizations or request a new company to be reviewed by your coordinator.'
                }}
              </p>
            </div>
            <div class="flex items-center gap-space-sm shrink-0">
              <div class="flex items-center gap-space-md bg-white border border-border-soft/60 shadow-soft px-space-md py-space-xs rounded-xl">
                <span class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">Approved</span>
                <span class="font-headline-md text-headline-md text-charcoal font-bold">{{ partnerCount }}</span>
              </div>
              <button
                v-if="!isAdmin"
                type="button"
                class="h-11 px-4 bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] font-label-md text-label-md rounded-xl shadow-[0_4px_14px_rgba(186,230,253,0.45)] transition-all flex items-center gap-space-xs font-medium cursor-pointer"
                @click="openRequestModal"
              >
                <span class="material-symbols-outlined text-[19px]">domain_add</span>
                <span>Request New Company</span>
              </button>
            </div>
          </div>

          <!-- Feedback banners -->
          <div
            v-if="statusMessage"
            class="w-full mb-space-lg px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-body-sm font-medium flex items-center justify-between gap-space-sm"
          >
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-emerald-600">check_circle</span>
              <span>{{ statusMessage }}</span>
            </div>
            <button type="button" class="text-emerald-600 hover:text-emerald-800 cursor-pointer" @click="statusMessage = ''">
              <span class="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
          <div
            v-if="actionError"
            class="w-full mb-space-lg px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-body-sm font-medium flex items-center justify-between gap-space-sm"
          >
            <span>{{ actionError }}</span>
            <button type="button" class="text-rose-600 hover:text-rose-800 cursor-pointer" @click="actionError = ''">
              <span class="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          <!-- 1. Add New Company card (only visible to Admin) -->
          <div v-if="isAdmin" class="w-full bg-white p-space-lg rounded-2xl shadow-soft border border-border-soft/60 mb-space-xl">
            <div class="flex items-center justify-between mb-space-md">
              <div>
                <h2 class="font-headline-md text-headline-md text-charcoal">Add New Company</h2>
                <p class="font-body-sm text-body-sm text-muted-slate">Admin-added companies are approved immediately for student applications.</p>
              </div>
              <div class="w-9 h-9 rounded-xl bg-primary/40 flex items-center justify-center text-charcoal">
                <span class="material-symbols-outlined text-[20px]">domain_add</span>
              </div>
            </div>

            <p v-if="submitError" class="mb-space-md text-body-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {{ submitError }}
            </p>

            <form class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-space-md items-end" @submit.prevent="addCompany">
              <div class="flex flex-col gap-space-xs">
                <label class="font-label-md text-label-md text-charcoal font-medium" for="company-name">Company Name</label>
                <input
                  id="company-name"
                  v-model="form.companyName"
                  class="h-11 px-3 bg-canvas/40 hover:bg-canvas/70 focus:bg-white text-charcoal placeholder:text-muted-slate/70 font-body-md text-body-md rounded-xl border border-transparent focus:border-sky-300 focus:outline-none focus:ring-3 focus:ring-sky-100 transition-all"
                  placeholder="Enter company name"
                  required
                  type="text"
                />
              </div>
              <div class="flex flex-col gap-space-xs">
                <label class="font-label-md text-label-md text-charcoal font-medium" for="industry">Industry</label>
                <input
                  id="industry"
                  v-model="form.industry"
                  class="h-11 px-3 bg-canvas/40 hover:bg-canvas/70 focus:bg-white text-charcoal placeholder:text-muted-slate/70 font-body-md text-body-md rounded-xl border border-transparent focus:border-sky-300 focus:outline-none focus:ring-3 focus:ring-sky-100 transition-all"
                  placeholder="e.g. Banking & Finance"
                  required
                  type="text"
                />
              </div>
              <div class="flex flex-col gap-space-xs">
                <label class="font-label-md text-label-md text-charcoal font-medium" for="website-url">Website URL (optional)</label>
                <input
                  id="website-url"
                  v-model="form.websiteUrl"
                  class="h-11 px-3 bg-canvas/40 hover:bg-canvas/70 focus:bg-white text-charcoal placeholder:text-muted-slate/70 font-body-md text-body-md rounded-xl border border-transparent focus:border-sky-300 focus:outline-none focus:ring-3 focus:ring-sky-100 transition-all"
                  placeholder="https://..."
                  type="url"
                />
              </div>
              <div>
                <button
                  :disabled="isSubmitting"
                  class="w-full h-11 bg-primary hover:bg-primary-hover text-charcoal font-label-md text-label-md rounded-xl flex items-center justify-center gap-space-xs transition-all shadow-sm active:scale-[0.98] cursor-pointer font-medium disabled:opacity-60"
                  type="submit"
                >
                  <span class="material-symbols-outlined text-[19px]">add_circle</span>
                  {{ isSubmitting ? 'Saving...' : 'Save Company' }}
                </button>
              </div>
            </form>
          </div>

          <!-- Tabs -->
          <div class="flex items-center gap-2 mb-space-md">
            <template v-if="isAdmin">
              <button
                type="button"
                class="px-4 py-2 rounded-xl font-label-md text-label-md transition-colors cursor-pointer"
                :class="activeTab === 'approved' ? 'bg-white text-charcoal shadow-soft border border-border-soft/80 font-semibold' : 'text-muted-slate hover:text-charcoal'"
                @click="activeTab = 'approved'"
              >
                Approved Directory ({{ approvedCompanies.length }})
              </button>
              <button
                type="button"
                class="px-4 py-2 rounded-xl font-label-md text-label-md transition-colors cursor-pointer flex items-center gap-2"
                :class="activeTab === 'pending' ? 'bg-white text-charcoal shadow-soft border border-border-soft/80 font-semibold' : 'text-muted-slate hover:text-charcoal'"
                @click="activeTab = 'pending'"
              >
                <span>Pending Requests</span>
                <span
                  v-if="pendingCompanies.length > 0"
                  class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold"
                >
                  {{ pendingCompanies.length }}
                </span>
              </button>
            </template>
            <template v-else>
              <button
                type="button"
                class="px-4 py-2 rounded-xl font-label-md text-label-md transition-colors cursor-pointer"
                :class="activeTab === 'directory' ? 'bg-white text-charcoal shadow-soft border border-border-soft/80 font-semibold' : 'text-muted-slate hover:text-charcoal'"
                @click="activeTab = 'directory'"
              >
                Approved Directory ({{ approvedCompanies.length }})
              </button>
              <button
                type="button"
                class="px-4 py-2 rounded-xl font-label-md text-label-md transition-colors cursor-pointer flex items-center gap-2"
                :class="activeTab === 'my-requests' ? 'bg-white text-charcoal shadow-soft border border-border-soft/80 font-semibold' : 'text-muted-slate hover:text-charcoal'"
                @click="activeTab = 'my-requests'"
              >
                <span>My Requests</span>
                <span
                  v-if="myRequests.length > 0"
                  class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-bold"
                >
                  {{ myRequests.length }}
                </span>
              </button>
            </template>
          </div>

          <!-- 2A. Approved Company Directory table -->
          <div
            v-if="activeTab === 'approved' || activeTab === 'directory'"
            class="w-full bg-white rounded-2xl shadow-soft border border-border-soft/60 overflow-hidden flex flex-col"
          >
            <div class="p-space-lg bg-canvas/40 border-b border-border-soft/60 flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
              <div class="flex items-center gap-space-sm">
                <span class="material-symbols-outlined text-sky-600 text-[22px]">corporate_fare</span>
                <h2 class="font-headline-md text-headline-md text-charcoal">Company Directory</h2>
              </div>
              <span class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">
                Showing {{ approvedCompanies.length }} Approved Employers
              </span>
            </div>

            <div class="w-full overflow-x-auto">
              <div v-if="companyStore.isLoading" class="py-space-2xl text-center text-muted-slate">
                Loading partner companies...
              </div>
              <div v-else-if="companyStore.error" class="py-space-2xl text-center text-rose-600">
                {{ companyStore.error }}
              </div>
              <table v-else-if="approvedCompanies.length > 0" class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-canvas/60 text-muted-slate font-label-sm text-label-sm uppercase tracking-wider border-b border-border-soft/80">
                    <th class="py-3.5 px-space-lg w-1/4">Company Name</th>
                    <th class="py-3.5 px-space-lg w-1/3">Industry</th>
                    <th class="py-3.5 px-space-lg w-1/4">Website</th>
                    <th v-if="isAdmin" class="py-3.5 px-space-lg text-right w-1/6">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border-soft/60 font-body-md text-body-md">
                  <tr
                    v-for="company in approvedCompanies"
                    :key="company.id"
                    class="hover:bg-canvas/40 transition-all duration-200"
                    :class="{ 'opacity-0': removingIds.includes(company.id) }"
                  >
                    <td class="py-space-lg px-space-lg">
                      <div class="flex items-center gap-space-sm">
                        <div
                          class="w-10 h-10 rounded-xl border flex items-center justify-center font-bold font-headline-md text-headline-md"
                          :class="avatarClassFor(company.id)"
                        >
                          {{ initialOf(company.companyName) }}
                        </div>
                        <div class="flex flex-col">
                          <span class="font-semibold text-charcoal">{{ company.companyName }}</span>
                          <span class="font-body-sm text-body-sm text-muted-slate">Accredited Partner</span>
                        </div>
                      </div>
                    </td>
                    <td class="py-space-lg px-space-lg text-muted-slate font-body-md text-body-md">
                      {{ company.industry }}
                    </td>
                    <td class="py-space-lg px-space-lg">
                      <a
                        v-if="company.websiteUrl"
                        :href="company.websiteUrl"
                        class="text-sky-600 hover:text-sky-700 font-label-md text-label-md inline-flex items-center gap-space-xs hover:underline"
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {{ company.websiteUrl }}
                        <span class="material-symbols-outlined text-[14px]">open_in_new</span>
                      </a>
                      <span v-else class="text-muted-slate">—</span>
                    </td>
                    <td v-if="isAdmin" class="py-space-lg px-space-lg text-right">
                      <div class="inline-flex items-center justify-end gap-space-xs">
                        <button
                          class="h-8 px-space-sm bg-canvas/70 hover:bg-canvas text-charcoal rounded-lg border border-border-soft/80 font-label-sm text-label-sm transition-colors flex items-center gap-space-xs cursor-pointer"
                          type="button"
                          @click="editCompany(company)"
                        >
                          <span class="material-symbols-outlined text-[16px]">edit</span>
                          Edit
                        </button>
                        <button
                          class="h-8 px-space-sm bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 rounded-lg font-label-sm text-label-sm transition-colors flex items-center gap-space-xs cursor-pointer"
                          type="button"
                          @click="deleteCompany(company.id)"
                        >
                          <span class="material-symbols-outlined text-[16px]">delete</span>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="py-space-2xl text-center">
                <p class="font-body-md text-body-md text-muted-slate">No approved companies registered yet.</p>
              </div>
            </div>

            <div class="p-space-md bg-canvas/40 border-t border-border-soft/60 flex flex-col sm:flex-row items-center justify-between text-muted-slate font-body-sm text-body-sm gap-space-xs">
              <div class="flex items-center gap-space-xs">
                <span class="material-symbols-outlined text-[16px] text-muted-slate">verified_user</span>
                <span>All approved entries are automatically selectable in student applications.</span>
              </div>
              <div class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">
                Academic Directory v2.4
              </div>
            </div>
          </div>

          <!-- 2B. Admin Pending Requests table -->
          <div
            v-else-if="isAdmin && activeTab === 'pending'"
            class="w-full bg-white rounded-2xl shadow-soft border border-border-soft/60 overflow-hidden flex flex-col"
          >
            <div class="p-space-lg bg-canvas/40 border-b border-border-soft/60 flex items-center justify-between">
              <div class="flex items-center gap-space-sm">
                <span class="material-symbols-outlined text-amber-600 text-[22px]">pending_actions</span>
                <h2 class="font-headline-md text-headline-md text-charcoal">Pending Company Requests</h2>
              </div>
              <span class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">
                {{ pendingCompanies.length }} Awaiting Review
              </span>
            </div>

            <div class="w-full overflow-x-auto">
              <table v-if="pendingCompanies.length > 0" class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-canvas/60 text-muted-slate font-label-sm text-label-sm uppercase tracking-wider border-b border-border-soft/80">
                    <th class="py-3.5 px-space-lg">Company Name</th>
                    <th class="py-3.5 px-space-lg">Industry</th>
                    <th class="py-3.5 px-space-lg">Website</th>
                    <th class="py-3.5 px-space-lg">Requested By</th>
                    <th class="py-3.5 px-space-lg text-right">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border-soft/60 font-body-md text-body-md">
                  <tr v-for="company in pendingCompanies" :key="company.id" class="hover:bg-canvas/40 transition-colors">
                    <td class="py-space-lg px-space-lg font-semibold text-charcoal">
                      {{ company.companyName }}
                    </td>
                    <td class="py-space-lg px-space-lg text-muted-slate">
                      {{ company.industry }}
                    </td>
                    <td class="py-space-lg px-space-lg">
                      <a
                        v-if="company.websiteUrl"
                        :href="company.websiteUrl"
                        class="text-sky-600 hover:underline inline-flex items-center gap-1"
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {{ company.websiteUrl }}
                        <span class="material-symbols-outlined text-[14px]">open_in_new</span>
                      </a>
                      <span v-else class="text-muted-slate">—</span>
                    </td>
                    <td class="py-space-lg px-space-lg">
                      <div v-if="company.requestedBy" class="flex flex-col">
                        <span class="font-medium text-charcoal">{{ company.requestedBy.name }}</span>
                        <span class="font-body-sm text-body-sm text-muted-slate">{{ company.requestedBy.email }}</span>
                      </div>
                      <span v-else class="text-muted-slate">—</span>
                    </td>
                    <td class="py-space-lg px-space-lg text-right">
                      <div class="inline-flex items-center justify-end gap-space-xs">
                        <button
                          type="button"
                          :disabled="reviewingIds.includes(company.id)"
                          class="h-8 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-label-sm text-label-sm transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          @click="handleApprove(company)"
                        >
                          <span class="material-symbols-outlined text-[16px]">check</span>
                          Approve
                        </button>
                        <button
                          type="button"
                          :disabled="reviewingIds.includes(company.id)"
                          class="h-8 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg font-label-sm text-label-sm transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          @click="handleReject(company)"
                        >
                          <span class="material-symbols-outlined text-[16px]">close</span>
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="py-space-2xl text-center">
                <p class="font-body-md text-body-md text-muted-slate">No pending company requests right now.</p>
              </div>
            </div>
          </div>

          <!-- 2C. Student My Requests table -->
          <div
            v-else-if="!isAdmin && activeTab === 'my-requests'"
            class="w-full bg-white rounded-2xl shadow-soft border border-border-soft/60 overflow-hidden flex flex-col"
          >
            <div class="p-space-lg bg-canvas/40 border-b border-border-soft/60 flex items-center justify-between">
              <div class="flex items-center gap-space-sm">
                <span class="material-symbols-outlined text-sky-600 text-[22px]">history</span>
                <h2 class="font-headline-md text-headline-md text-charcoal">My Company Requests</h2>
              </div>
              <span class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">
                {{ myRequests.length }} Submitted
              </span>
            </div>

            <div class="w-full overflow-x-auto">
              <div v-if="companyStore.isLoadingRequests" class="py-space-2xl text-center text-muted-slate">
                Loading your requests...
              </div>
              <div v-else-if="companyStore.requestsError" class="py-space-2xl text-center text-rose-600">
                {{ companyStore.requestsError }}
              </div>
              <table v-else-if="myRequests.length > 0" class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-canvas/60 text-muted-slate font-label-sm text-label-sm uppercase tracking-wider border-b border-border-soft/80">
                    <th class="py-3.5 px-space-lg">Company Name</th>
                    <th class="py-3.5 px-space-lg">Industry</th>
                    <th class="py-3.5 px-space-lg">Website</th>
                    <th class="py-3.5 px-space-lg">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border-soft/60 font-body-md text-body-md">
                  <tr v-for="req in myRequests" :key="req.id" class="hover:bg-canvas/40 transition-colors">
                    <td class="py-space-lg px-space-lg font-semibold text-charcoal">{{ req.companyName }}</td>
                    <td class="py-space-lg px-space-lg text-muted-slate">{{ req.industry }}</td>
                    <td class="py-space-lg px-space-lg">
                      <a
                        v-if="req.websiteUrl"
                        :href="req.websiteUrl"
                        class="text-sky-600 hover:underline inline-flex items-center gap-1"
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {{ req.websiteUrl }}
                        <span class="material-symbols-outlined text-[14px]">open_in_new</span>
                      </a>
                      <span v-else class="text-muted-slate">—</span>
                    </td>
                    <td class="py-space-lg px-space-lg">
                      <span
                        class="inline-flex items-center px-3 py-1 rounded-full font-label-sm text-label-sm border whitespace-nowrap"
                        :class="statusBadgeClass(req.status)"
                      >
                        {{ COMPANY_STATUS_LABELS[req.status] }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="py-space-2xl text-center">
                <p class="font-body-md text-body-md text-muted-slate">
                  You have not requested any companies yet. Click "Request New Company" above to submit one.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Student Request New Company Modal -->
    <Transition name="modal-fade">
      <div
        v-if="isRequestModalOpen"
        class="fixed inset-0 bg-[#2D3748]/30 backdrop-blur-sm z-50 flex items-center justify-center p-space-md"
        @click.self="closeRequestModal"
      >
        <div class="modal-card bg-white rounded-2xl max-w-lg w-full p-space-xl shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] border border-border-soft/60 flex flex-col gap-space-lg">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-headline-md text-headline-md text-charcoal font-semibold">Request New Company</h3>
              <p class="font-body-sm text-body-sm text-muted-slate mt-0.5">
                Submit an employer for coordinator approval before logging an application.
              </p>
            </div>
            <button
              type="button"
              class="text-muted-slate hover:text-charcoal cursor-pointer flex items-center justify-center"
              aria-label="Close modal"
              @click="closeRequestModal"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <p
            v-if="requestError"
            class="text-body-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
          >
            {{ requestError }}
          </p>

          <form class="flex flex-col gap-space-md font-body-md text-body-md text-charcoal" @submit.prevent="handleRequestCompany">
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="req-company-name">
                Company Name
              </label>
              <input
                id="req-company-name"
                v-model="requestForm.companyName"
                class="w-full h-10 px-3 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
                placeholder="e.g. Acme Tech Cambodia"
                required
                type="text"
              />
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="req-industry">
                Industry
              </label>
              <input
                id="req-industry"
                v-model="requestForm.industry"
                class="w-full h-10 px-3 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
                placeholder="e.g. Software Development"
                required
                type="text"
              />
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="req-website">
                Website URL (optional)
              </label>
              <input
                id="req-website"
                v-model="requestForm.websiteUrl"
                class="w-full h-10 px-3 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
                placeholder="https://..."
                type="url"
              />
            </div>

            <div class="flex items-center justify-end gap-space-sm pt-space-xs">
              <button
                type="button"
                class="px-space-md py-space-xs font-label-md text-label-md text-muted-slate hover:text-charcoal rounded-lg cursor-pointer"
                @click="closeRequestModal"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="isRequesting"
                class="px-space-lg py-space-xs font-label-md text-label-md bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] rounded-xl shadow-sm font-medium disabled:opacity-60 cursor-pointer"
              >
                {{ isRequesting ? 'Submitting...' : 'Submit Request' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>

    <footer class="w-full bg-canvas border-t border-border-soft/60 py-space-lg mt-space-2xl">
      <div class="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 flex flex-col md:flex-row items-center justify-between gap-space-sm">
        <div class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">© Department of Academic Affairs • Internship Administration</div>
        <div class="flex items-center gap-space-lg font-body-sm text-body-sm text-muted-slate">
          <RouterLink v-if="!isAdmin" class="hover:text-[#2D3748] transition-colors" to="/application">Student Portal</RouterLink>
          <RouterLink v-if="isAdmin" class="hover:text-[#2D3748] transition-colors" to="/admin/application">Coordinator Portal</RouterLink>
          <button type="button" class="hover:text-[#2D3748] transition-colors cursor-pointer" @click="handleLogout">Sign Out</button>
        </div>
      </div>
    </footer>
  </div>
</template>
