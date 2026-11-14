<script setup lang="ts">
import NavBar from '../components/NavBar.vue';
import { ref, computed } from 'vue';

// ---------- Types ----------
type HiringStatus = 'Applied' | 'Interviewing' | 'Offer Received';
type CreditStatus = 'Approved' | 'Pending';

interface StudentApplication {
  id: number;
  studentName: string;
  companyName: string;
  position: string;
  hiringStatus: HiringStatus;
  creditStatus: CreditStatus;
}

// ---------- State ----------
// Replaces the hard-coded <tr> rows: the table is now rendered from this list
const applications = ref<StudentApplication[]>([
  { id: 1, studentName: 'Sokha Chan', companyName: 'ABA Bank', position: 'Software Engineer Intern', hiringStatus: 'Interviewing', creditStatus: 'Approved' },
  { id: 2, studentName: 'Vicheka Rath', companyName: 'Smart Axiata', position: 'Cybersecurity Analyst Intern', hiringStatus: 'Applied', creditStatus: 'Pending' },
  { id: 3, studentName: 'Bopha Keo', companyName: 'Wing Bank', position: 'Frontend Developer Intern', hiringStatus: 'Offer Received', creditStatus: 'Approved' },
  { id: 4, studentName: 'Dara Meng', companyName: 'Chip Mong Group', position: 'IT Support Intern', hiringStatus: 'Applied', creditStatus: 'Pending' },
  { id: 5, studentName: 'Serey Roth', companyName: 'Canadia Bank', position: 'QA Testing Intern', hiringStatus: 'Interviewing', creditStatus: 'Approved' },
]);

// Text typed in the "Search by Company Name..." input (v-model)
const searchTerm = ref<string>('');

// IDs of rows currently fading out before they are really removed
const removingIds = ref<number[]>([]);

// Tracks whether the user deleted everything (changes the empty-state message)
const clearedAll = ref<boolean>(false);

// ---------- Derived data ----------
// Rows whose company name contains the search text (case-insensitive)
const filteredApplications = computed<StudentApplication[]>(() => {
  const term = searchTerm.value.toLowerCase().trim();
  return applications.value.filter((app) => app.companyName.toLowerCase().includes(term));
});

// Message shown when the table has no rows to display
const emptyMessage = computed<string>(() =>
  applications.value.length === 0
    ? 'All applications have been cleared.'
    : 'No matching records found for the searched company.'
);

// ---------- Actions ----------
// Fade the row out (200ms), then remove it from the list
function deleteApplication(id: number): void {
  removingIds.value.push(id);
  setTimeout(() => {
    applications.value = applications.value.filter((app) => app.id !== id);
    removingIds.value = removingIds.value.filter((rid) => rid !== id);
    clearedAll.value = applications.value.length === 0;
  }, 200);
}

// ---------- Style helpers ----------
// Colors the Hiring Status badge depending on the status
function hiringBadgeClass(status: HiringStatus): string {
  switch (status) {
    case 'Interviewing':
      return 'bg-violet-50 text-violet-700 border-violet-100';
    case 'Offer Received':
      return 'bg-indigo-50 text-indigo-700 border-indigo-100';
    default:
      return 'bg-sky-50 text-sky-700 border-sky-100';
  }
}

// Green for Approved, amber for Pending (replaces the old updateStyle() DOM code)
function creditSelectClass(status: CreditStatus): string {
  return status === 'Approved'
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
            <div class="overflow-x-auto w-full">
              <table class="w-full text-left">
                <!-- Header is hidden when there are no rows to show -->
                <thead v-if="filteredApplications.length > 0" class="bg-canvas/60 text-muted-slate border-b border-border-soft/80">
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
                    <td class="py-space-lg px-space-lg font-headline-md text-headline-md text-charcoal font-semibold">{{ app.studentName }}</td>
                    <td class="py-space-lg px-space-lg font-body-md text-body-md text-muted-slate">{{ app.companyName }}</td>
                    <td class="py-space-lg px-space-lg font-body-md text-body-md text-muted-slate">{{ app.position }}</td>
                    <td class="py-space-lg px-space-lg">
                      <span
                        class="inline-flex items-center px-3 py-1 rounded-full text-label-sm font-label-sm border"
                        :class="hiringBadgeClass(app.hiringStatus)"
                      >
                        {{ app.hiringStatus }}
                      </span>
                    </td>
                    <td class="py-space-lg px-space-lg">
                      <div class="relative inline-block">
                        <!-- v-model keeps the selected credit status in the data -->
                        <select
                          v-model="app.creditStatus"
                          class="appearance-none font-label-md text-label-md py-1.5 pl-3 pr-8 rounded-lg border hover:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 cursor-pointer transition-all"
                          :class="creditSelectClass(app.creditStatus)"
                        >
                          <option value="Approved">Approved</option>
                          <option value="Pending">Pending</option>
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
            </div>

            <!-- Empty state: no search results or everything deleted -->
            <div v-if="filteredApplications.length === 0" class="py-space-2xl text-center">
              <p class="font-body-md text-body-md text-muted-slate">{{ emptyMessage }}</p>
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
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/">Sign Out</RouterLink>
        </div>
      </div>
    </footer>
  </div>
</template>
