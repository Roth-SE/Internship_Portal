<script setup lang="ts">
import { useRoute } from 'vue-router';
import NavBar from '../components/NavBar.vue';
import { ref, computed } from 'vue';

// Router
const route = useRoute();
const applicationId = route.params.id;

// ---------- Types ----------
type HiringStatus = 'Applied' | 'Interviewing' | 'Offer Extended' | 'Offer Accepted' | 'Withdrawn';

interface Stage {
  id: number;
  name: string;
  date: string; // ISO format: YYYY-MM-DD
}

// ---------- Hiring status ----------
// Currently selected value of the "Update Hiring Status" dropdown (v-model)
const hiringStatus = ref<HiringStatus>('Interviewing');

// Controls the green "Status updated successfully." message
const showToast = ref<boolean>(false);
let toastTimer: ReturnType<typeof setTimeout> | undefined;

// Show the toast for 3 seconds (replaces the old getElementById click listener)
function saveStatus(): void {
  showToast.value = true;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    showToast.value = false;
  }, 3000);
}

// ---------- Interview & deadline stages ----------
const stages = ref<Stage[]>([
  { id: 1, name: 'Coding Assessment', date: '2026-11-05' },
  { id: 2, name: 'Technical Interview', date: '2026-11-12' },
]);

// Remove a stage from the list (replaces inline onclick="...remove()")
function deleteStage(id: number): void {
  stages.value = stages.value.filter((stage) => stage.id !== id);
}

// Turns "2026-11-05" into "Nov 5, 2026" for display
function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ---------- "Add New Stage" form ----------
const newStageName = ref<string>('');
const newStageDate = ref<string>('');

// Today as YYYY-MM-DD (local time), used to block past dates
function todayISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// Only show the "past date" error once the user has picked a date
const isPastDate = computed<boolean>(
  () => newStageDate.value !== '' && newStageDate.value < todayISO()
);

// Add the stage only if the name is filled and the date is today or later
function addStage(): void {
  const name = newStageName.value.trim();
  if (!name || !newStageDate.value || isPastDate.value) return;

  stages.value.push({ id: Date.now(), name, date: newStageDate.value });
  newStageName.value = '';
  newStageDate.value = '';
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
                            <RouterLink class="text-[#64748B] hover:text-[#2D3748] transition-colors" to="/application" >My Applications</RouterLink>
                            <span class="text-[#CBD5E1]">/</span>
                            <span class="font-label-md text-label-md text-[#2D3748]">Application Details</span>
                        </div>
                        <div class="flex items-center gap-space-sm">
                            <span class="font-label-sm text-label-sm uppercase tracking-wider text-[#64748B]">Reference ID:</span>
                            <span class="font-label-md text-label-md text-[#2D3748] bg-[#F4EFEA] border border-[#EDE8E1] px-space-sm py-space-xs rounded-lg font-medium">APP-2026-8841{{ applicationId }}</span>
                        </div>
                    </div>
                    <!-- Main Content: Balanced Two-Column Layout -->
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
                        <!-- Left Card: Application Info (7 Columns) -->
                        <div class="lg:col-span-7 bg-white p-space-lg md:p-space-xl rounded-2xl shadow-soft border border-border-soft/60 flex flex-col gap-space-xl">
                            <!-- Company & Position Metadata Header -->
                            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-space-md">
                                <div class="flex flex-col gap-space-xs">
                                    <div class="flex items-center gap-space-xs">
                                        <span class="material-symbols-outlined text-[#0284C7] text-[22px]">domain</span>
                                        <span class="font-headline-lg text-headline-lg text-[#2D3748] tracking-tight">ABA Bank</span>
                                    </div>
                                    <p class="font-body-lg text-body-lg text-[#64748B]">Software Engineer Intern</p>
                                    <div class="flex items-center gap-space-sm mt-space-xs text-[#64748B] font-body-sm text-body-sm">
                                        <span class="material-symbols-outlined text-[16px]">location_on</span>
                                        <span>Phnom Penh HQ â€¢ Full-time Placement</span>
                                    </div>
                                </div>
                                <!-- Department Credit Approval Badge (Pastel green/mint) -->
                                <div class="inline-flex items-center gap-space-xs px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]/60 font-label-md text-label-md self-start font-medium">
                                    <span class="material-symbols-outlined text-[16px]" style="font-variation-settings: 'FILL' 1;">check_circle</span>
                                    <span>Approved</span>
                                </div>
                            </div>
                            <!-- Update Hiring Status Segment -->
                            <div class="bg-[#FAF8F5] border border-border-soft/70 p-space-md rounded-xl flex flex-col gap-space-sm">
                                <label class="font-label-md text-label-md text-[#2D3748] font-medium" for="hiring-status-select">Update Hiring Status</label>
                                <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-space-sm">
                                    <div class="relative flex-1">
                                        <select v-model="hiringStatus" class="w-full h-10 px-space-md pr-space-xl bg-white text-[#2D3748] font-body-md text-body-md rounded-xl border border-border-soft/80 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 appearance-none cursor-pointer" id="hiring-status-select">
                                            <option value="Applied">Applied</option>
                                            <option value="Interviewing">Interviewing</option>
                                            <option value="Offer Extended">Offer Extended</option>
                                            <option value="Offer Accepted">Offer Accepted</option>
                                            <option value="Withdrawn">Withdrawn</option>
                                        </select>
                                        <span class="material-symbols-outlined absolute right-space-sm top-1/2 -translate-y-1/2 pointer-events-none text-[#64748B] text-[20px]">expand_more</span>
                                    </div>
                                    <button class="h-10 px-space-lg bg-[#BAE6FD] hover:bg-[#A5DBF8] text-[#2D3748] font-label-md text-label-md rounded-xl shadow-sm transition-all duration-200 flex items-center justify-center gap-space-xs font-medium active:scale-95" type="button" @click="saveStatus">
                                        <span class="material-symbols-outlined text-[18px]">done</span>
                                        <span>Save Status</span>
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
                                <div class="flex flex-col gap-space-sm" id="stages-container">
                                    <div v-for="(stage, index) in stages" :key="stage.id" class="flex items-center justify-between p-space-md bg-[#FAF8F5]/60 border border-border-soft/60 rounded-xl shadow-sm hover:bg-[#FAF8F5] transition-colors">
                                        <div class="flex items-center gap-space-md min-w-0">
                                            <div class="w-8 h-8 rounded-full bg-[#BAE6FD]/60 flex items-center justify-center shrink-0 text-[#2D3748] font-label-md text-label-md font-semibold">
                                                {{ index + 1 }}
                                            </div>
                                            <div class="flex flex-col min-w-0">
                                                <span class="font-headline-md text-headline-md text-[#2D3748] truncate">{{ stage.name }}</span>
                                                <span class="font-body-sm text-body-sm text-[#64748B] flex items-center gap-space-xs mt-0.5">
                                                    <span class="material-symbols-outlined text-[15px]">calendar_today</span>
                                                    {{ formatDate(stage.date) }}
                                                </span>
                                            </div>
                                        </div>
                                        <button class="shrink-0 h-9 px-space-md rounded-xl text-rose-500 hover:bg-rose-50 hover:text-rose-600 font-label-md text-label-md transition-colors flex items-center gap-space-xs" type="button" @click="deleteStage(stage.id)">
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
                            <form class="flex flex-col gap-space-lg" id="add-stage-form" @submit.prevent="addStage">
                                <!-- Input 1: Stage Name -->
                                <div class="flex flex-col gap-space-xs">
                                    <label class="font-label-md text-label-md text-[#2D3748] font-medium" for="stage-name-input">Stage Name</label>
                                    <input v-model="newStageName" class="h-10 px-space-md bg-white text-[#2D3748] font-body-md text-body-md rounded-xl border border-border-soft/80 shadow-sm placeholder:text-[#94A3B8] focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 transition-all" id="stage-name-input" placeholder="e.g., Final Partner Interview" type="text"/>
                                </div>
                                <!-- Input 2: Scheduled Date (with deliberate past-date error text) -->
                                <div class="flex flex-col gap-space-xs">
                                    <label class="font-label-md text-label-md text-[#2D3748] font-medium" for="stage-date-input">Scheduled Date</label>
                                    <div class="relative">
                                        <input v-model="newStageDate" class="w-full h-10 px-space-md bg-white text-[#2D3748] font-body-md text-body-md rounded-xl border shadow-sm focus:outline-none focus:ring-2 transition-all" :class="isPastDate ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-border-soft/80 focus:border-sky-300 focus:ring-sky-100'" id="stage-date-input" type="date"/>
                                    </div>
                                    <!-- Red error helper text as requested -->
                                    <div v-if="isPastDate" class="flex items-center gap-space-xs text-rose-600 font-body-sm text-body-sm mt-0.5">
                                        <span class="material-symbols-outlined text-[16px]">error</span>
                                        <span>Date cannot be in the past</span>
                                    </div>
                                </div>
                                <!-- Action Button -->
                                <div class="pt-space-xs">
                                    <button class="w-full h-10 bg-[#BAE6FD] hover:bg-[#A5DBF8] active:bg-[#93C5FD] text-[#2D3748] font-label-md text-label-md rounded-xl shadow-[0_2px_10px_rgba(186,230,253,0.45)] transition-all flex items-center justify-center gap-space-xs font-medium active:scale-95" type="submit">
                                        <span class="material-symbols-outlined text-[18px]">add</span>
                                        <span>Add Stage</span>
                                    </button>
                                </div>
                            </form>
                            <!-- Department Policy Reminder Notice -->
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
                <div class="font-label-sm text-label-sm text-[#64748B] uppercase tracking-wider">Â© Department of Academic Affairs â€¢ Internship Administration</div>
                <div class="flex items-center gap-space-lg font-body-sm text-body-sm text-[#64748B]">
                    <RouterLink class="hover:text-[#2D3748] transition-colors" to="/application">Student Portal</RouterLink>
                    <RouterLink class="hover:text-[#2D3748] transition-colors" to="/admin/application">Coordinator Portal</RouterLink>
                    <RouterLink class="hover:text-[#2D3748] transition-colors" to="/">Sign Out</RouterLink>
                </div>
            </div>
        </footer>
    </div>
</template>
