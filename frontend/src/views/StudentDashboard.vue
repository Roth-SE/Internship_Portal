<script setup lang="ts">
import NavBar from '../components/NavBar.vue';
import { ref, computed, reactive, onMounted } from 'vue';
import { useApplicationStore } from '../store/applicationStore.ts';

export type HiringStatus = 'Applied' | 'Interviewing' | 'Offer Received' | 'Rejected';
export type CreditStatus = 'Approved' | 'Pending' | 'Rejected';

export interface Application {
  id: number;
  companyName: string;
  division: string;
  position: string;
  skills: string;
  hiringStatus: HiringStatus;
  creditStatus: CreditStatus;
  avatarLetter: string;
  avatarBg: string;
  avatarBorder: string;
  avatarText: string;
}

export interface ApplicationForm {
  company: string;
  division: string;
  position: string;
  skills: string;
  status: HiringStatus;
  term: string;
}

// Applications state
const appStore = useApplicationStore();
const applications = computed(() => appStore.applications);
onMounted(() => {
  if (appStore.applications.length === 0) {
    appStore.fetchApplications();
  }
});

// Summary Stats
const totalApplications = computed(() => applications.value.length);
const approvedCount = computed(
  () => applications.value.filter((app) => app.creditStatus === 'Approved').length
);
const pendingCount = computed(
  () => applications.value.filter((app) => app.creditStatus === 'Pending').length
);

// Modal state & form
const isModalOpen = ref(false);

const form = reactive<ApplicationForm>({
  company: '',
  division: '',
  position: '',
  skills: '',
  status: 'Applied',
  term: 'Fall 2024',
});

function openModal(): void {
  isModalOpen.value = true;
}

function closeModal(): void {
  isModalOpen.value = false;
  resetForm();
}

function resetForm(): void {
  form.company = '';
  form.division = '';
  form.position = '';
  form.skills = '';
  form.status = 'Applied';
  form.term = 'Fall 2024';
}

function handleSaveApplication(): void {
  if (!form.company.trim() || !form.position.trim()) {
    return;
  }

  const initial = form.company.trim().charAt(0).toUpperCase() || 'A';
  const newApp: Application = {
    id: Date.now(),
    companyName: form.company.trim(),
    division: form.division.trim() || 'General Department',
    position: form.position.trim(),
    skills: form.skills.trim() || 'Internship Role',
    hiringStatus: form.status,
    creditStatus: 'Pending',
    avatarLetter: initial,
    avatarBg: 'bg-[#E0F2FE]',
    avatarBorder: 'border-[#BAE6FD]/60',
    avatarText: 'text-[#0284C7]',
  };

  appStore.addApplication(newApp);
  closeModal();
}

// Styling helpers with strict types
function getHiringBadgeClass(status: HiringStatus): string {
  switch (status) {
    case 'Interviewing':
      return 'bg-[#E0E7FF] text-[#4338CA] border-[#C7D2FE]/60';
    case 'Offer Received':
      return 'bg-[#EDE9FE] text-[#6D28D9] border-[#DDD6FE]/60';
    case 'Applied':
    default:
      return 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]';
  }
}

function getCreditBadgeClass(status: CreditStatus): string {
  switch (status) {
    case 'Approved':
      return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]/60';
    case 'Pending':
      return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]/60';
    case 'Rejected':
    default:
      return 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]/60';
  }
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
                    Reminder: You have 1 interview scheduled within the next 24 hours.
                  </p>
                </div>
              </div>
              <div class="hidden sm:flex items-center gap-space-xs text-[#A75218]">
                <span class="font-label-sm text-label-sm tracking-wide bg-[#FEEADB]/80 px-2.5 py-1 rounded-full">Tomorrow • 10:00 AM</span>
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
                No applications found. Click "+ Log Application" to add one.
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
                            :class="[app.avatarBg, app.avatarBorder, app.avatarText]"
                          >
                            {{ app.avatarLetter }}
                          </div>
                          <div class="flex flex-col">
                            <span class="font-label-md text-label-md text-[#2D3748] font-medium">{{ app.companyName }}</span>
                            <span class="font-body-sm text-body-sm text-[#64748B]">{{ app.division }}</span>
                          </div>
                        </div>
                      </td>
                      <td class="py-space-lg px-space-lg">
                        <span class="font-body-md text-body-md text-[#2D3748] font-medium">{{ app.position }}</span>
                        <span class="block font-body-sm text-body-sm text-[#64748B]">{{ app.skills }}</span>
                      </td>
                      <td class="py-space-lg px-space-lg">
                        <span
                          class="inline-flex items-center px-3 py-1 rounded-full font-label-sm text-label-sm border"
                          :class="getHiringBadgeClass(app.hiringStatus)"
                        >
                          {{ app.hiringStatus }}
                        </span>
                      </td>
                      <td class="py-space-lg px-space-lg">
                        <span
                          class="inline-flex items-center px-3 py-1 rounded-full font-label-sm text-label-sm border"
                          :class="getCreditBadgeClass(app.creditStatus)"
                        >
                          {{ app.creditStatus }}
                        </span>
                      </td>
                      <td class="py-space-sm px-space-sm, text-left">
                        <RouterLink
                          :to="`/application/${app.id}`"
                          class="inline-flex items-center text-[#2D3748] hover:text-[#0284C7] font-label-md text-label-md gap-0.1 group transition-colors"
                        >
                          <span class="bg-[#BAE6FD]/40 group-hover:bg-[#BAE6FD] px-1.5 py-1.5 rounded-lg transition-colors flex items-center gap-1">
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
              <span>Showing {{ totalApplications }} active applications for Academic Term 2024-2025</span>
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
        <div class="flex flex-col gap-space-md font-body-md text-body-md text-[#2D3748]">
          <div>
            <label class="block font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider mb-1">Company</label>
            <input
              v-model="form.company"
              class="w-full h-10 px-3 rounded-xl border border-[#E2DDD7] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#396477] focus:outline-none transition-colors"
              placeholder="e.g. ABA Bank, Smart Axiata"
              type="text"
            />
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
                <option value="Applied">Applied</option>
                <option value="Interviewing">Interviewing</option>
                <option value="Offer Received">Offer Received</option>
              </select>
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider mb-1">Academic Term</label>
              <select
                v-model="form.term"
                class="w-full h-10 px-3 rounded-xl border border-[#E2DDD7] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#396477] focus:outline-none transition-colors"
              >
                <option value="Fall 2024">Fall 2024</option>
                <option value="Spring 2025">Spring 2025</option>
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
            class="px-space-lg py-space-xs font-label-md text-label-md bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] rounded-xl shadow-sm transition-colors font-medium"
            @click="handleSaveApplication"
          >
            Save Application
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
