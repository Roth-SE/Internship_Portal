<script setup lang="ts">
import NavBar from '../components/NavBar.vue';
import { ref, computed, reactive, onMounted } from 'vue';
import { useApplicationStore } from '../store/applicationStore';
import { useCompanyStore } from '../store/companyStore';
import { fetchUsers } from '../service/userService';
import {
  HIRING_STATUS_LABELS,
  CREDIT_STATUS_LABELS,
  type HiringStatus,
  type CreditStatus,
  type User,
} from '../types';

interface ApplicationForm {
  companyId: number;
  position: string;
  status: HiringStatus;
  academicTerm: string;
}

const appStore = useApplicationStore();
const companyStore = useCompanyStore();
const users = ref<User[]>([]);

const applications = computed(() => appStore.applications);
const companies = computed(() => companyStore.companies);

// Pick the first STUDENT user (or first user) until auth/login session is wired
const activeUserId = computed<number | null>(() => {
  const student = users.value.find((u) => u.role === 'STUDENT');
  return student?.id ?? users.value[0]?.id ?? null;
});

onMounted(async () => {
  await Promise.all([
    appStore.fetchApplications(),
    companyStore.fetchCompanies(),
    fetchUsers()
      .then((list) => {
        users.value = list;
      })
      .catch(() => {
        users.value = [];
      }),
  ]);
});

// Summary Stats
const totalApplications = computed(() => applications.value.length);
const approvedCount = computed(
  () => applications.value.filter((app) => app.creditStatus === 'APPROVED').length
);
const pendingCount = computed(
  () => applications.value.filter((app) => app.creditStatus === 'PENDING').length
);

// Modal state & form
const isModalOpen = ref(false);
const isSubmitting = ref(false);
const submitError = ref('');

const form = reactive<ApplicationForm>({
  companyId: 0,
  position: '',
  status: 'APPLIED',
  academicTerm: 'Fall 2026',
});

function openModal(): void {
  submitError.value = '';
  if (form.companyId === 0 && companies.value.length > 0) {
    form.companyId = companies.value[0].id;
  }
  isModalOpen.value = true;
}

function closeModal(): void {
  isModalOpen.value = false;
  resetForm();
}

function resetForm(): void {
  form.companyId = companies.value[0]?.id ?? 0;
  form.position = '';
  form.status = 'APPLIED';
  form.academicTerm = 'Fall 2026';
  submitError.value = '';
}

async function handleSaveApplication(): Promise<void> {
  submitError.value = '';
  if (!form.companyId || !form.position.trim()) {
    submitError.value = 'Please select a company and enter a position title.';
    return;
  }
  if (!activeUserId.value) {
    submitError.value = 'No user found in database. Create a user via POST /users first.';
    return;
  }

  isSubmitting.value = true;
  try {
    await appStore.addApplication({
      companyId: form.companyId,
      userId: activeUserId.value,
      position: form.position.trim(),
      status: form.status,
      creditStatus: 'PENDING',
      academicTerm: form.academicTerm,
    });
    closeModal();
  } catch (err) {
    submitError.value = err instanceof Error ? err.message : 'Failed to save application.';
  } finally {
    isSubmitting.value = false;
  }
}

// Visual helpers
const avatarPalettes = [
  'bg-[#EDE9FE] border-[#DDD6FE]/60 text-[#7C67E8]',
  'bg-[#E0F2FE] border-[#BAE6FD]/60 text-[#0284C7]',
  'bg-[#F3E8FF] border-[#E9D5FF]/60 text-[#9333EA]',
  'bg-[#FEE2E2] border-[#FECACA]/60 text-[#DC2626]',
];

function getAvatarClass(id: number): string {
  return avatarPalettes[id % avatarPalettes.length];
}

function getAvatarLetter(companyName?: string): string {
  return (companyName?.trim().charAt(0) || '?').toUpperCase();
}

function getHiringBadgeClass(status: HiringStatus): string {
  switch (status) {
    case 'INTERVIEWING':
      return 'bg-[#E0E7FF] text-[#4338CA] border-[#C7D2FE]/60';
    case 'OFFER_EXTENDED':
    case 'OFFER_ACCEPTED':
      return 'bg-[#EDE9FE] text-[#6D28D9] border-[#DDD6FE]/60';
    case 'REJECTED':
    case 'WITHDRAWN':
      return 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]/60';
    case 'APPLIED':
    default:
      return 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]';
  }
}

function getCreditBadgeClass(status: CreditStatus): string {
  return status === 'APPROVED'
    ? 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]/60'
    : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]/60';
}
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <NavBar portal="student" active="My Applications" />

    <!-- Main Content -->
    <main class="w-full pt-20 flex-1">
      <div class="w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin py-space-xl">
        <div class="flex flex-col w-full">
          <!-- Alert Notification -->
          <section class="w-full mb-space-xl">
            <div class="w-full bg-[#FFF7EE] border border-[#FDE3CE] rounded-2xl p-space-md md:p-space-lg flex items-center justify-between shadow-[0_4px_20px_-2px_rgba(249,115,22,0.05)]">
              <div class="flex items-center gap-space-md">
                <div class="w-10 h-10 rounded-xl bg-[#FEEADB] flex items-center justify-center shrink-0 text-[#C25E1A]">
                  <span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">notifications_active</span>
                </div>
                <div class="flex flex-col">
                  <span class="font-label-sm text-label-sm text-[#C25E1A] uppercase tracking-wider font-semibold">Scheduled Event</span>
                  <p class="font-body-md text-body-md text-[#7C4018]">
                    Reminder: Keep your interview stages and application statuses up to date.
                  </p>
                </div>
              </div>
              <div class="hidden sm:flex items-center gap-space-xs text-[#A75218]">
                <span class="font-label-sm text-label-sm tracking-wide bg-[#FEEADB]/80 px-2.5 py-1 rounded-full">Academic Term</span>
              </div>
            </div>
          </section>

          <!-- Page Header & Action Bar -->
          <section class="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-space-md mb-space-lg">
            <div>
              <div class="flex items-center gap-space-xs text-[#64748B] font-label-sm text-label-sm uppercase tracking-wider mb-1">
                <span>Department of Academic Affairs</span>
                <span>/</span>
                <span>Student Placement</span>
              </div>
              <h1 class="font-headline-xl text-headline-xl text-[#2D3748] tracking-tight">
                My Applications
              </h1>
            </div>
            <div class="flex items-center gap-space-sm">
              <button
                class="bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] font-label-md text-label-md px-5 py-2.5 rounded-xl shadow-[0_4px_14px_rgba(186,230,253,0.45)] transition-all duration-200 flex items-center gap-space-xs active:scale-95 font-medium"
                @click="openModal"
              >
                <span class="material-symbols-outlined text-[19px]">add</span>
                <span>Log Application</span>
              </button>
            </div>
          </section>

          <!-- Main Single-Column Applications Table -->
          <section class="w-full bg-[#FFFFFF] rounded-2xl border border-[#F0ECE6] shadow-[0_4px_24px_-2px_rgba(0,0,0,0.04)] overflow-hidden">
            <div class="w-full overflow-x-auto">
              <div v-if="appStore.isLoading" class="p-space-xl text-center text-[#64748B]">
                Loading applications...
              </div>
              <div v-else-if="appStore.error" class="p-space-xl text-center text-rose-600">
                {{ appStore.error }}
              </div>
              <div v-else-if="applications.length === 0" class="p-space-xl text-center text-[#64748B]">
                No applications found. Click "Log Application" to add one.
              </div>
              <table v-else class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-[#FAF8F5] text-[#64748B] font-label-sm text-label-sm uppercase tracking-wider border-b border-[#F0ECE6]">
                    <th class="py-space-md px-space-lg">Company Name</th>
                    <th class="py-space-md px-space-lg">Position</th>
                    <th class="py-space-md px-space-lg">Hiring Status</th>
                    <th class="py-space-md px-space-lg">Credit Status</th>
                    <th class="py-space-md px-space-lg text-right">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-none text-[#2D3748] font-body-md text-body-md">
                  <template v-for="(app, index) in applications" :key="app.id">
                    <tr class="hover:bg-[#FAF8F5]/70 transition-colors">
                      <td class="py-space-lg px-space-lg">
                        <div class="flex items-center gap-space-md">
                          <div
                            class="w-10 h-10 rounded-xl border flex items-center justify-center font-headline-md text-headline-md shrink-0 font-medium"
                            :class="getAvatarClass(app.companyId)"
                          >
                            {{ getAvatarLetter(app.company?.companyName) }}
                          </div>
                          <div class="flex flex-col">
                            <span class="font-label-md text-label-md text-[#2D3748] font-medium">
                              {{ app.company?.companyName ?? `Company #${app.companyId}` }}
                            </span>
                            <span class="font-body-sm text-body-sm text-[#64748B]">
                              {{ app.company?.industry ?? 'Partner Organization' }}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td class="py-space-lg px-space-lg">
                        <span class="font-body-md text-body-md text-[#2D3748] font-medium">{{ app.position }}</span>
                        <span class="block font-body-sm text-body-sm text-[#64748B]">
                          {{ app.academicTerm || 'Academic Placement' }}
                        </span>
                      </td>
                      <td class="py-space-lg px-space-lg">
                        <span
                          class="inline-flex items-center px-3 py-1 rounded-full font-label-sm text-label-sm border whitespace-nowrap"
                          :class="getHiringBadgeClass(app.status)"
                        >
                          {{ HIRING_STATUS_LABELS[app.status] }}
                        </span>
                      </td>
                      <td class="py-space-lg px-space-lg">
                        <span
                          class="inline-flex items-center px-3 py-1 rounded-full font-label-sm text-label-sm border whitespace-nowrap"
                          :class="getCreditBadgeClass(app.creditStatus)"
                        >
                          {{ CREDIT_STATUS_LABELS[app.creditStatus] }}
                        </span>
                      </td>
                      <td class="py-space-lg px-space-lg text-right">
                        <RouterLink
                          :to="`/application/${app.id}`"
                          class="inline-flex items-center text-[#2D3748] hover:text-[#0284C7] font-label-md text-label-md group transition-colors"
                        >
                          <span class="whitespace-nowrap bg-[#BAE6FD]/40 group-hover:bg-[#BAE6FD] px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1">
                            <span>View Details</span>
                            <span class="material-symbols-outlined text-[16px] transition-transform group-hover:translate-x-0.5 text-[#0284C7]">arrow_forward</span>
                          </span>
                        </RouterLink>
                      </td>
                    </tr>
                    <!-- Divider row between items -->
                    <tr v-if="index < applications.length - 1" class="bg-[#F4EFEA]/60 h-[1px]">
                      <td class="p-0" colspan="5"></td>
                    </tr>
                  </template>
                </tbody>
              </table>
            </div>

            <!-- Table Footer Meta -->
            <div class="p-space-lg bg-[#FAF8F5]/70 border-t border-[#F0ECE6] flex flex-col sm:flex-row items-center justify-between gap-space-sm text-[#64748B] font-body-sm text-body-sm">
              <span>Showing {{ totalApplications }} active applications</span>
              <div class="flex items-center gap-space-md">
                <span class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-[#15803D]"></span> {{ approvedCount }} Approved
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-[#B45309]"></span> {{ pendingCount }} Pending Review
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>

    <!-- Interactive Modal for "+ Log Application" -->
    <div
      v-if="isModalOpen"
      class="fixed inset-0 bg-[#2D3748]/30 backdrop-blur-sm z-50 flex items-center justify-center p-space-md"
      @click.self="closeModal"
    >
      <div class="bg-[#FFFFFF] rounded-2xl max-w-lg w-full p-space-xl shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] border border-[#F0ECE6] flex flex-col gap-space-lg">
        <div class="flex items-center justify-between">
          <h3 class="font-headline-md text-headline-md text-[#2D3748] font-semibold">Log New Application</h3>
          <button
            class="text-[#64748B] hover:text-[#2D3748] transition-colors flex items-center justify-center"
            @click="closeModal"
          >
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <p v-if="submitError" class="text-body-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {{ submitError }}
        </p>

        <div class="flex flex-col gap-space-md font-body-md text-body-md text-[#2D3748]">
          <div>
            <label class="block font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider mb-1">Company</label>
            <select
              v-model.number="form.companyId"
              class="w-full h-10 px-3 rounded-xl border border-[#E2DDD7] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#396477] focus:outline-none transition-colors"
            >
              <option :value="0" disabled>Select a partner company...</option>
              <option v-for="company in companies" :key="company.id" :value="company.id">
                {{ company.companyName }}
              </option>
            </select>
          </div>
          <div>
            <label class="block font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider mb-1">Position Title</label>
            <input
              v-model="form.position"
              class="w-full h-10 px-3 rounded-xl border border-[#E2DDD7] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#396477] focus:outline-none transition-colors"
              placeholder="e.g. Software Engineer Intern"
              type="text"
            />
          </div>
          <div class="grid grid-cols-2 gap-space-md">
            <div>
              <label class="block font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider mb-1">Current Status</label>
              <select
                v-model="form.status"
                class="w-full h-10 px-3 rounded-xl border border-[#E2DDD7] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#396477] focus:outline-none transition-colors"
              >
                <option value="APPLIED">Applied</option>
                <option value="INTERVIEWING">Interviewing</option>
                <option value="OFFER_EXTENDED">Offer Extended</option>
                <option value="OFFER_ACCEPTED">Offer Accepted</option>
                <option value="WITHDRAWN">Withdrawn</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider mb-1">Academic Term</label>
              <select
                v-model="form.academicTerm"
                class="w-full h-10 px-3 rounded-xl border border-[#E2DDD7] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#396477] focus:outline-none transition-colors"
              >
                <option value="Fall 2026">Fall 2026</option>
                <option value="Spring 2027">Spring 2027</option>
              </select>
            </div>
          </div>
        </div>
        <div class="flex items-center justify-end gap-space-sm pt-space-sm">
          <button
            class="px-space-md py-space-xs font-label-md text-label-md text-[#64748B] hover:text-[#2D3748] rounded-lg transition-colors"
            @click="closeModal"
          >
            Cancel
          </button>
          <button
            :disabled="isSubmitting"
            class="px-space-lg py-space-xs font-label-md text-label-md bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] rounded-xl shadow-sm transition-colors font-medium disabled:opacity-60"
            @click="handleSaveApplication"
          >
            {{ isSubmitting ? 'Saving...' : 'Save Application' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <footer class="w-full bg-[#FAF8F5] border-t border-[#F0ECE6] py-space-lg mt-space-2xl">
      <div class="w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin flex flex-col md:flex-row items-center justify-between gap-space-sm">
        <div class="font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider">
          © Department of Academic Affairs • Internship Administration
        </div>
        <div class="flex items-center gap-space-lg font-body-sm text-body-sm text-[#64748B]">
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/application">Student Portal</RouterLink>
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/admin/application">Coordinator Portal</RouterLink>
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/">Sign Out</RouterLink>
        </div>
      </div>
    </footer>
  </div>
</template>
