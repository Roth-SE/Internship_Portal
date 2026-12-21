<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import NavBar from '../components/NavBar.vue';
import { ref, computed, onMounted, watch } from 'vue';
import { useAuthStore } from '../store/authStore';
import { useApplicationStore } from '../store/applicationStore';
import { useReminderStore } from '../store/reminderStore';
import { fetchApplicationById, updateApplication } from '../service/applicationService';
import { createInterviewStage, deleteInterviewStage } from '../service/interviewStageService';
import {
  CREDIT_STATUS_LABELS,
  type Application,
  type HiringStatus,
  type InterviewStage,
} from '../types';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const appStore = useApplicationStore();
const reminderStore = useReminderStore();
const applicationId = computed<number>(() => Number(route.params.id));

function handleLogout(): void {
  authStore.logout();
  appStore.reset();
  router.push('/login');
}

// ---------- Application state ----------
const application = ref<Application | null>(null);
const isLoading = ref<boolean>(true);
const loadError = ref<string | null>(null);

// ---------- Hiring status ----------
const hiringStatus = ref<HiringStatus>('APPLIED');
const isSavingStatus = ref<boolean>(false);
const showToast = ref<boolean>(false);
let toastTimer: ReturnType<typeof setTimeout> | undefined;

// ---------- Interview & deadline stages ----------
const stages = ref<InterviewStage[]>([]);

async function loadApplication(): Promise<void> {
  isLoading.value = true;
  loadError.value = null;
  try {
    const data = await fetchApplicationById(applicationId.value);
    application.value = data;
    hiringStatus.value = data.status;
    stages.value = data.interviewStages ?? [];
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'Failed to load application details.';
  } finally {
    isLoading.value = false;
  }
}

onMounted(loadApplication);
watch(applicationId, loadApplication);

async function saveStatus(): Promise<void> {
  if (!application.value) return;
  isSavingStatus.value = true;
  try {
    const updated = await updateApplication(application.value.id, { status: hiringStatus.value });
    application.value = updated;
    showToast.value = true;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      showToast.value = false;
    }, 3000);
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'Failed to update status.';
  } finally {
    isSavingStatus.value = false;
  }
}

async function deleteStage(id: number): Promise<void> {
  try {
    await deleteInterviewStage(id);
    stages.value = stages.value.filter((stage) => stage.id !== id);
    if (!authStore.isAdmin) {
      await reminderStore.fetchReminders();
    }
  } catch (err) {
    console.error('Failed to delete stage:', err);
  }
}

function formatDate(iso: string): string {
  const datePart = iso.slice(0, 10);
  const [year, month, day] = datePart.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ---------- "Add New Stage" form ----------
const newStageName = ref<string>('');
const newStageDate = ref<string>('');
const isAddingStage = ref<boolean>(false);

function todayISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

const isPastDate = computed<boolean>(
  () => newStageDate.value !== '' && newStageDate.value < todayISO()
);

async function addStage(): Promise<void> {
  const stageName = newStageName.value.trim();
  if (!application.value || !stageName || !newStageDate.value || isPastDate.value) return;

  isAddingStage.value = true;
  try {
    const created = await createInterviewStage({
      stageName,
      scheduledDate: newStageDate.value,
      applicationId: application.value.id,
    });
    stages.value.push(created);
    newStageName.value = '';
    newStageDate.value = '';
    if (!authStore.isAdmin) {
      await reminderStore.fetchReminders();
    }
  } catch (err) {
    console.error('Failed to add stage:', err);
  } finally {
    isAddingStage.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <NavBar portal="student" active="My Applications" />
    <main class="w-full pt-16 bg-[#FAF8F5] flex-1">
      <div class="w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin py-space-xl">
        <div class="flex flex-col w-full">
          <!-- Breadcrumb & Status Header Row -->
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-space-sm mb-space-lg">
            <div class="flex items-center gap-space-xs font-body-sm text-body-sm">
              <RouterLink class="text-[#64748B] hover:text-[#2D3748] transition-colors" to="/application">My Applications</RouterLink>
              <span class="text-[#CBD5E1]">/</span>
              <span class="font-label-md text-label-md text-[#2D3748]">Application Details</span>
            </div>
            <div class="flex items-center gap-space-sm">
              <span class="font-label-sm text-label-sm uppercase tracking-wider text-[#64748B]">Reference ID:</span>
              <span class="font-label-md text-label-md text-[#2D3748] bg-[#F4EFEA] border border-[#EDE8E1] px-space-sm py-space-xs rounded-lg font-medium">
                APP-{{ applicationId }}
              </span>
            </div>
          </div>

          <!-- Loading / Error States -->
          <div v-if="isLoading" class="bg-white p-space-xl rounded-2xl shadow-soft border border-border-soft/60 text-center text-[#64748B]">
            Loading application details...
          </div>
          <div v-else-if="loadError || !application" class="bg-white p-space-xl rounded-2xl shadow-soft border border-border-soft/60 text-center text-rose-600">
            {{ loadError || 'Application not found.' }}
          </div>

          <!-- Main Content: Balanced Two-Column Layout -->
          <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
            <!-- Left Card: Application Info (7 Columns) -->
            <div class="lg:col-span-7 bg-white p-space-lg md:p-space-xl rounded-2xl shadow-soft border border-border-soft/60 flex flex-col gap-space-xl">
              <!-- Company & Position Metadata Header -->
              <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-space-md">
                <div class="flex flex-col gap-space-xs">
                  <div class="flex items-center gap-space-xs">
                    <span class="material-symbols-outlined text-[#0284C7] text-[22px]">domain</span>
                    <span class="font-headline-lg text-headline-lg text-[#2D3748] tracking-tight">
                      {{ application.company?.companyName ?? `Company #${application.companyId}` }}
                    </span>
                  </div>
                  <p class="font-body-lg text-body-lg text-[#64748B]">{{ application.position }}</p>
                  <div class="flex items-center gap-space-sm mt-space-xs text-[#64748B] font-body-sm text-body-sm">
                    <span class="material-symbols-outlined text-[16px]">location_on</span>
                    <span>{{ application.company?.industry ?? 'Partner Organization' }} • {{ application.academicTerm || 'Internship Placement' }}<span v-if="application.duration"> • {{ application.duration }}</span></span>
                  </div>
                </div>
                <!-- Department Credit Approval Badge -->
                <div
                  class="inline-flex items-center gap-space-xs px-3 py-1 rounded-full border font-label-md text-label-md self-start font-medium"
                  :class="
                    application.creditStatus === 'APPROVED'
                      ? 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]/60'
                      : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]/60'
                  "
                >
                  <span class="material-symbols-outlined text-[16px]" style="font-variation-settings: 'FILL' 1;">
                    {{ application.creditStatus === 'APPROVED' ? 'check_circle' : 'schedule' }}
                  </span>
                  <span>{{ CREDIT_STATUS_LABELS[application.creditStatus] }}</span>
                </div>
              </div>

              <!-- Update Hiring Status Segment -->
              <div class="bg-[#FAF8F5] border border-border-soft/70 p-space-md rounded-xl flex flex-col gap-space-sm">
                <label class="font-label-md text-label-md text-[#2D3748] font-medium" for="hiring-status-select">Update Hiring Status</label>
                <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-space-sm">
                  <div class="relative flex-1">
                    <select
                      id="hiring-status-select"
                      v-model="hiringStatus"
                      class="w-full h-10 px-space-md pr-space-xl bg-white text-[#2D3748] font-body-md text-body-md rounded-xl border border-border-soft/80 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 appearance-none cursor-pointer"
                    >
                      <option value="APPLIED">Applied</option>
                      <option value="INTERVIEWING">Interviewing</option>
                      <option value="OFFER_EXTENDED">Offer Extended</option>
                      <option value="OFFER_ACCEPTED">Offer Accepted</option>
                      <option value="WITHDRAWN">Withdrawn</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                    <span class="material-symbols-outlined absolute right-space-sm top-1/2 -translate-y-1/2 pointer-events-none text-[#64748B] text-[20px]">expand_more</span>
                  </div>
                  <button
                    :disabled="isSavingStatus"
                    class="h-10 px-space-lg bg-[#BAE6FD] hover:bg-[#A5DBF8] text-[#2D3748] font-label-md text-label-md rounded-xl shadow-sm transition-all duration-200 flex items-center justify-center gap-space-xs font-medium active:scale-95 disabled:opacity-60"
                    type="button"
                    @click="saveStatus"
                  >
                    <span class="material-symbols-outlined text-[18px]">done</span>
                    <span>{{ isSavingStatus ? 'Saving...' : 'Save Status' }}</span>
                  </button>
                </div>
                <p v-if="showToast" class="font-body-sm text-body-sm text-[#15803D] flex items-center gap-space-xs">
                  <span class="material-symbols-outlined text-[16px]">task_alt</span> Status updated successfully.
                </p>
              </div>

              <!-- Interview & Deadline Stages Section -->
              <div class="flex flex-col gap-space-md">
                <div class="flex items-center justify-between pb-space-xs">
                  <div class="flex items-center gap-space-xs">
                    <span class="material-symbols-outlined text-[#0284C7] text-[20px]">event_note</span>
                    <h3 class="font-headline-md text-headline-md text-[#2D3748]">Interview &amp; Deadline Stages</h3>
                  </div>
                  <span class="font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider">{{ stages.length }} Scheduled</span>
                </div>

                <!-- Stage Timeline Rows -->
                <div v-if="stages.length === 0" class="p-space-md bg-[#FAF8F5]/60 border border-border-soft/60 rounded-xl text-center text-body-sm text-[#64748B]">
                  No interview stages scheduled yet. Add one on the right.
                </div>
                <div v-else class="flex flex-col gap-space-sm" id="stages-container">
                  <div
                    v-for="(stage, index) in stages"
                    :key="stage.id"
                    class="flex items-center justify-between p-space-md bg-[#FAF8F5]/60 border border-border-soft/60 rounded-xl shadow-sm hover:bg-[#FAF8F5] transition-colors"
                  >
                    <div class="flex items-center gap-space-md min-w-0">
                      <div class="w-8 h-8 rounded-full bg-[#BAE6FD]/60 flex items-center justify-center shrink-0 text-[#2D3748] font-label-md text-label-md font-semibold">
                        {{ index + 1 }}
                      </div>
                      <div class="flex flex-col min-w-0">
                        <span class="font-headline-md text-headline-md text-[#2D3748] truncate">{{ stage.stageName }}</span>
                        <span class="font-body-sm text-body-sm text-[#64748B] flex items-center gap-space-xs mt-0.5">
                          <span class="material-symbols-outlined text-[15px]">calendar_today</span>
                          {{ formatDate(stage.scheduledDate) }}
                        </span>
                      </div>
                    </div>
                    <button
                      class="shrink-0 h-9 px-space-md rounded-xl text-rose-500 hover:bg-rose-50 hover:text-rose-600 font-label-md text-label-md transition-colors flex items-center gap-space-xs"
                      type="button"
                      @click="deleteStage(stage.id)"
                    >
                      <span class="material-symbols-outlined text-[18px]">delete</span>
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Right Card: Add New Stage (5 Columns) -->
            <div class="lg:col-span-5 bg-white p-space-lg md:p-space-xl rounded-2xl shadow-soft border border-border-soft/60 flex flex-col gap-space-lg sticky top-20">
              <div class="flex items-center gap-space-xs">
                <span class="material-symbols-outlined text-[#0284C7] text-[22px]">add_circle</span>
                <h2 class="font-headline-md text-headline-md text-[#2D3748]">Add New Stage</h2>
              </div>
              <p class="font-body-sm text-body-sm text-[#64748B] -mt-space-sm">
                Register an upcoming test, panel review, or submission milestone to track deadlines.
              </p>
              <form id="add-stage-form" class="flex flex-col gap-space-lg" @submit.prevent="addStage">
                <div class="flex flex-col gap-space-xs">
                  <label class="font-label-md text-label-md text-[#2D3748] font-medium" for="stage-name-input">Stage Name</label>
                  <input
                    id="stage-name-input"
                    v-model="newStageName"
                    class="h-10 px-space-md bg-white text-[#2D3748] font-body-md text-body-md rounded-xl border border-border-soft/80 shadow-sm placeholder:text-[#94A3B8] focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 transition-all"
                    placeholder="e.g., Final Partner Interview"
                    type="text"
                  />
                </div>
                <div class="flex flex-col gap-space-xs">
                  <label class="font-label-md text-label-md text-[#2D3748] font-medium" for="stage-date-input">Scheduled Date</label>
                  <div class="relative">
                    <input
                      id="stage-date-input"
                      v-model="newStageDate"
                      class="w-full h-10 px-space-md bg-white text-[#2D3748] font-body-md text-body-md rounded-xl border shadow-sm focus:outline-none focus:ring-2 transition-all"
                      :class="isPastDate ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-border-soft/80 focus:border-sky-300 focus:ring-sky-100'"
                      type="date"
                    />
                  </div>
                  <div v-if="isPastDate" class="flex items-center gap-space-xs text-rose-600 font-body-sm text-body-sm mt-0.5">
                    <span class="material-symbols-outlined text-[16px]">error</span>
                    <span>Date cannot be in the past</span>
                  </div>
                </div>
                <div class="pt-space-xs">
                  <button
                    :disabled="isAddingStage"
                    class="w-full h-10 bg-[#BAE6FD] hover:bg-[#A5DBF8] active:bg-[#93C5FD] text-[#2D3748] font-label-md text-label-md rounded-xl shadow-[0_2px_10px_rgba(186,230,253,0.45)] transition-all flex items-center justify-center gap-space-xs font-medium active:scale-95 disabled:opacity-60"
                    type="submit"
                  >
                    <span class="material-symbols-outlined text-[18px]">add</span>
                    <span>{{ isAddingStage ? 'Adding...' : 'Add Stage' }}</span>
                  </button>
                </div>
              </form>
              <div class="bg-[#FAF8F5] border border-border-soft/60 p-space-md rounded-xl flex items-start gap-space-sm mt-space-sm">
                <span class="material-symbols-outlined text-[#0284C7] text-[18px] shrink-0 mt-0.5">info</span>
                <p class="font-body-sm text-body-sm text-[#64748B]">
                  Stages submitted here are automatically shared with your assigned faculty coordinator for academic audit verification.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
    <footer class="w-full bg-[#FAF8F5] border-t border-[#F0ECE6] py-space-lg mt-space-2xl">
      <div class="w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin flex flex-col md:flex-row items-center justify-between gap-space-sm">
        <div class="font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider">© Department of Academic Affairs • Internship Administration</div>
        <div class="flex items-center gap-space-lg font-body-sm text-body-sm text-[#64748B]">
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/application">Student Portal</RouterLink>
          <RouterLink v-if="authStore.isAdmin" class="hover:text-[#2D3748] transition-colors" to="/admin/application">Coordinator Portal</RouterLink>
          <button type="button" class="hover:text-[#2D3748] transition-colors cursor-pointer" @click="handleLogout">Sign Out</button>
        </div>
      </div>
    </footer>
  </div>
</template>
