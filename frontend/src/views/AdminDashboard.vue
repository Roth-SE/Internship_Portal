<script setup lang="ts">
import NavBar from '../components/NavBar.vue';
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useApplicationStore } from '../store/applicationStore';
import { useAuthStore } from '../store/authStore';
import { HIRING_STATUS_LABELS, type Application, type CreditStatus, type HiringStatus } from '../types';

const router = useRouter();
const authStore = useAuthStore();
const appStore = useApplicationStore();

function handleLogout(): void {
  authStore.logout();
  appStore.reset();
  router.push('/login');
}

// Load all applications from NestJS API on mount
onMounted(() => {
  appStore.fetchApplications();
});

// Search box state
const searchTerm = ref<string>('');

// IDs of rows currently fading out before deletion
const removingIds = ref<number[]>([]);

// Rows whose company name contains the search text (case-insensitive)
const filteredApplications = computed<Application[]>(() => {
  const term = searchTerm.value.toLowerCase().trim();
  if (!term) return appStore.applications;
  return appStore.applications.filter((app) =>
    (app.company?.companyName ?? '').toLowerCase().includes(term)
  );
});

// Message shown when the table has no rows to display
const emptyMessage = computed<string>(() =>
  appStore.applications.length === 0
    ? 'No student applications found.'
    : 'No matching records found for the searched company.'
);

// Persist creditStatus changes via PATCH /applications/:id
async function handleCreditChange(id: number, event: Event): Promise<void> {
  const value = (event.target as HTMLSelectElement).value as CreditStatus;
  try {
    await appStore.updateApplication(id, { creditStatus: value });
  } catch (err) {
    console.error('Failed to update credit status:', err);
  }
}

// Fade the row out (200ms), then delete via DELETE /applications/:id
function deleteApplication(id: number): void {
  removingIds.value.push(id);
  setTimeout(async () => {
    try {
      await appStore.deleteApplication(id);
    } catch (err) {
      console.error('Failed to delete application:', err);
    } finally {
      removingIds.value = removingIds.value.filter((rid) => rid !== id);
    }
  }, 200);
}

// Badge styling helpers
function hiringBadgeClass(status: HiringStatus): string {
  switch (status) {
    case 'INTERVIEWING':
      return 'bg-violet-50 text-violet-700 border-violet-100';
    case 'OFFER_EXTENDED':
    case 'OFFER_ACCEPTED':
      return 'bg-indigo-50 text-indigo-700 border-indigo-100';
    case 'REJECTED':
    case 'WITHDRAWN':
      return 'bg-rose-50 text-rose-700 border-rose-100';
    default:
      return 'bg-sky-50 text-sky-700 border-sky-100';
  }
}

function creditSelectClass(status: CreditStatus): string {
  return status === 'APPROVED'
    ? 'text-emerald-700 bg-emerald-50/70 border-emerald-200'
    : 'text-amber-700 bg-amber-50/70 border-amber-200';
}
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <NavBar portal="coordinator" active="All Student Applications" />

    <main class="w-full pt-16 bg-canvas flex-1">
      <div class="w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin py-space-xl">
        <div class="flex flex-col w-full">
          <!-- Search box (filters the table by company name) -->
          <div class="w-full bg-white rounded-2xl shadow-soft border border-border-soft/60 p-4 mb-space-lg">
            <div class="relative w-full">
              <span class="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-muted-slate/60 text-[20px] pointer-events-none">search</span>
              <input
                v-model="searchTerm"
                class="w-full h-11 pl-11 pr-4 bg-canvas/40 hover:bg-canvas/70 focus:bg-white text-charcoal placeholder:text-muted-slate/70 text-body-md font-body-md rounded-xl border border-transparent focus:border-sky-300 focus:outline-none focus:ring-3 focus:ring-sky-100 transition-all"
                placeholder="Search by Company Name..."
                type="text"
              />
            </div>
          </div>

          <!-- Applications table -->
          <div class="w-full bg-white rounded-2xl shadow-soft border border-border-soft/60 overflow-hidden">
            <div v-if="appStore.isLoading" class="py-space-2xl text-center text-muted-slate">
              Loading student applications...
            </div>
            <div v-else-if="appStore.error" class="py-space-2xl text-center text-rose-600">
              {{ appStore.error }}
            </div>
            <div v-else class="overflow-x-auto w-full">
              <table v-if="filteredApplications.length > 0" class="w-full text-left">
                <thead class="bg-canvas/60 text-muted-slate border-b border-border-soft/80">
                  <tr>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase text-muted-slate font-semibold">Student Name</th>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase text-muted-slate font-semibold">Company Name</th>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase text-muted-slate font-semibold">Position</th>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase text-muted-slate font-semibold">Hiring Status</th>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase text-muted-slate font-semibold">Credit Status</th>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase text-muted-slate font-semibold text-center w-24">Delete</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border-soft/60">
                  <tr
                    v-for="app in filteredApplications"
                    :key="app.id"
                    class="transition-all duration-200 hover:bg-canvas/40"
                    :class="{ 'opacity-0': removingIds.includes(app.id) }"
                  >
                    <td class="py-space-lg px-space-lg font-headline-md text-headline-md text-charcoal font-semibold">
                      {{ app.user?.name ?? `User #${app.userId}` }}
                    </td>
                    <td class="py-space-lg px-space-lg font-body-md text-body-md text-muted-slate">
                      {{ app.company?.companyName ?? `Company #${app.companyId}` }}
                    </td>
                    <td class="py-space-lg px-space-lg font-body-md text-body-md text-muted-slate">{{ app.position }}</td>
                    <td class="py-space-lg px-space-lg">
                      <span
                        class="inline-flex items-center px-3 py-1 rounded-full text-label-sm font-label-sm border whitespace-nowrap"
                        :class="hiringBadgeClass(app.status)"
                      >
                        {{ HIRING_STATUS_LABELS[app.status] }}
                      </span>
                    </td>
                    <td class="py-space-lg px-space-lg">
                      <div class="relative inline-block">
                        <select
                          :value="app.creditStatus"
                          class="appearance-none font-label-md text-label-md py-1.5 pl-3 pr-8 rounded-lg border hover:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 cursor-pointer transition-all"
                          :class="creditSelectClass(app.creditStatus)"
                          @change="handleCreditChange(app.id, $event)"
                        >
                          <option value="APPROVED">Approved</option>
                          <option value="PENDING">Pending</option>
                        </select>
                        <span class="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-muted-slate text-[16px] pointer-events-none">arrow_drop_down</span>
                      </div>
                    </td>
                    <td class="py-space-lg px-space-lg text-center">
                      <button
                        aria-label="Delete Application"
                        class="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors inline-flex items-center justify-center"
                        type="button"
                        @click="deleteApplication(app.id)"
                      >
                        <span class="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>

              <!-- Empty state: no search results or no applications -->
              <div v-else class="py-space-2xl text-center">
                <p class="font-body-md text-body-md text-muted-slate">{{ emptyMessage }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <footer class="w-full bg-canvas py-space-lg mt-space-2xl border-t border-border-soft/60">
      <div class="w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin flex flex-col md:flex-row items-center justify-between gap-space-sm">
        <div class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">© Department of Academic Affairs • Internship Administration</div>
        <div class="flex items-center gap-space-lg font-body-sm text-body-sm text-muted-slate">
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/application">Student Portal</RouterLink>
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/admin/application">Coordinator Portal</RouterLink>
          <button type="button" class="hover:text-[#2D3748] transition-colors cursor-pointer" @click="handleLogout">Sign Out</button>
        </div>
      </div>
    </footer>
  </div>
</template>
