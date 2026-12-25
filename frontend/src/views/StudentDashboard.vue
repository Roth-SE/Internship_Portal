<script setup lang="ts">
import NavBar from '../components/NavBar.vue';
import { ref, computed, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useApplicationStore } from '../store/applicationStore';
import { useCompanyStore } from '../store/companyStore';
import { useAuthStore } from '../store/authStore';
import {
  useReminderStore,
  formatReminderRelativeTime,
  getReminderUrgency,
} from '../store/reminderStore';
import {
  ACADEMIC_TERMS,
  DURATION_OPTIONS,
  HIRING_STATUS_LABELS,
  CREDIT_STATUS_LABELS,
  type CreateApplicationDto,
  type HiringStatus,
  type CreditStatus,
} from '../types';

interface ApplicationForm {
  companyId: number;
  position: string;
  status: HiringStatus;
  academicTerm: string;
  duration: string;
}

const router = useRouter();
const authStore = useAuthStore();
const appStore = useApplicationStore();
const companyStore = useCompanyStore();
const reminderStore = useReminderStore();

const applications = computed(() => appStore.applications);
const approvedCompanies = computed(() =>
  companyStore.companies.filter((c) => c.status === 'APPROVED')
);
const bannerReminder = computed(() => reminderStore.bannerReminder);
const bannerUrgency = computed(() =>
  bannerReminder.value ? getReminderUrgency(bannerReminder.value.scheduledDate) : 'later'
);

onMounted(async () => {
  const tasks: Promise<unknown>[] = [
    appStore.fetchApplications(),
    companyStore.fetchCompanies(),
  ];
  if (!authStore.isAdmin) {
    tasks.push(reminderStore.fetchReminders());
  }
  await Promise.all(tasks);
});

function handleLogout(): void {
  authStore.logout();
  appStore.reset();
  router.push('/login');
}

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
  academicTerm: ACADEMIC_TERMS[0],
  duration: '',
});

function openModal(): void {
  submitError.value = '';
  if (form.companyId === 0 && approvedCompanies.value.length > 0) {
    form.companyId = approvedCompanies.value[0].id;
  }
  isModalOpen.value = true;
}

function closeModal(): void {
  isModalOpen.value = false;
  resetForm();
}

function goToCompanyDirectory(): void {
  closeModal();
  router.push('/companies');
}

function resetForm(): void {
  form.companyId = approvedCompanies.value[0]?.id ?? 0;
  form.position = '';
  form.status = 'APPLIED';
  form.academicTerm = ACADEMIC_TERMS[0];
  form.duration = '';
  submitError.value = '';
}

async function handleSaveApplication(): Promise<void> {
  submitError.value = '';
  if (!form.companyId || !form.position.trim()) {
    submitError.value = 'Please select a company and enter a position title.';
    return;
  }

  isSubmitting.value = true;
  try {
    // userId is assigned automatically on the backend from the JWT (req.user.sub)
    const payload: CreateApplicationDto = {
      companyId: form.companyId,
      position: form.position.trim(),
      status: form.status,
      academicTerm: form.academicTerm,
    };
    const duration = form.duration.trim();
    if (duration) {
      payload.duration = duration;
    }
    await appStore.addApplication(payload);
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
      <div class="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-space-xl">
        <div class="flex flex-col w-full">
          <!-- Dismissible Upcoming Deadline Alert Banner -->
          <Transition name="banner-fade">
            <section v-if="!authStore.isAdmin && bannerReminder" class="w-full mb-space-xl">
              <div
                class="w-full border rounded-2xl p-space-md md:p-space-lg flex items-center justify-between gap-space-md shadow-[0_4px_20px_-2px_rgba(249,115,22,0.05)]"
                :class="
                  bannerUrgency === 'urgent'
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-[#FFF7EE] border-[#FDE3CE]'
                "
              >
                <div class="flex items-center gap-space-md min-w-0">
                  <div
                    class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    :class="
                      bannerUrgency === 'urgent'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-[#FEEADB] text-[#C25E1A]'
                    "
                  >
                    <span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">notifications_active</span>
                  </div>
                  <div class="flex flex-col min-w-0">
                    <span
                      class="font-label-sm text-label-sm uppercase tracking-wider font-semibold"
                      :class="bannerUrgency === 'urgent' ? 'text-rose-700' : 'text-[#C25E1A]'"
                    >
                      {{ bannerUrgency === 'urgent' ? 'Urgent Deadline' : 'Upcoming Event' }}
                    </span>
                    <p
                      class="font-body-md text-body-md truncate"
                      :class="bannerUrgency === 'urgent' ? 'text-rose-900' : 'text-[#7C4018]'"
                    >
                      Upcoming: {{ bannerReminder.stageName }} at
                      {{ bannerReminder.application?.company?.companyName ?? `Application #${bannerReminder.applicationId}` }}
                      — {{ formatReminderRelativeTime(bannerReminder.scheduledDate) }}
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-space-xs shrink-0">
                  <button
                    type="button"
                    class="font-label-sm text-label-sm px-3 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap"
                    :class="
                      bannerUrgency === 'urgent'
                        ? 'bg-white text-rose-700 border-rose-200 hover:bg-rose-100/60'
                        : 'bg-white text-[#A75218] border-[#FDE3CE] hover:bg-[#FEEADB]/60'
                    "
                    @click="reminderStore.openDrawer()"
                  >
                    View all
                  </button>
                  <button
                    type="button"
                    class="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                    :class="
                      bannerUrgency === 'urgent'
                        ? 'text-rose-600 hover:bg-rose-100'
                        : 'text-[#A75218] hover:bg-[#FEEADB]'
                    "
                    aria-label="Dismiss reminder"
                    @click="reminderStore.dismiss(bannerReminder.id)"
                  >
                    <span class="material-symbols-outlined text-[18px]">close</span>
                  </button>
                </div>
              </div>
            </section>
          </Transition>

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
                          {{ app.academicTerm || 'Academic Placement' }}<span v-if="app.duration"> • {{ app.duration }}</span>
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
    <Transition name="modal-fade">
      <div
        v-if="isModalOpen"
        class="fixed inset-0 bg-[#2D3748]/30 backdrop-blur-sm z-50 flex items-center justify-center p-space-md"
        @click.self="closeModal"
      >
        <div class="modal-card bg-[#FFFFFF] rounded-2xl max-w-lg w-full p-space-xl shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] border border-[#F0ECE6] flex flex-col gap-space-lg">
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
                <option :value="0" disabled>Select an approved partner company...</option>
                <option v-for="company in approvedCompanies" :key="company.id" :value="company.id">
                  {{ company.companyName }}
                </option>
              </select>
              <p class="mt-1.5 text-[12px] text-[#64748B]">
                Can't find your company?
                <button
                  type="button"
                  class="text-[#0284C7] hover:underline font-medium cursor-pointer"
                  @click="goToCompanyDirectory"
                >
                  Request it in the Company Directory
                </button>
              </p>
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
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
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
                  <option v-for="term in ACADEMIC_TERMS" :key="term" :value="term">
                    {{ term }}
                  </option>
                </select>
              </div>
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider mb-1">Duration (optional)</label>
              <select
                v-model="form.duration"
                class="w-full h-10 px-3 rounded-xl border border-[#E2DDD7] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#396477] focus:outline-none transition-colors"
              >
                <option value="">Select duration (optional)</option>
                <option v-for="opt in DURATION_OPTIONS" :key="opt" :value="opt">
                  {{ opt }}
                </option>
              </select>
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
    </Transition>

    <!-- Footer -->
    <footer class="w-full bg-[#FAF8F5] border-t border-[#F0ECE6] py-space-lg mt-space-2xl">
      <div class="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 flex flex-col md:flex-row items-center justify-between gap-space-sm">
        <div class="font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider">
          © Department of Academic Affairs • Internship Administration
        </div>
        <div class="flex items-center gap-space-lg font-body-sm text-body-sm text-[#64748B]">
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/application">Student Portal</RouterLink>
          <RouterLink v-if="authStore.isAdmin" class="hover:text-[#2D3748] transition-colors" to="/admin/application">Coordinator Portal</RouterLink>
          <button type="button" class="hover:text-[#2D3748] transition-colors cursor-pointer" @click="handleLogout">Sign Out</button>
        </div>
      </div>
    </footer>
  </div>
</template>
