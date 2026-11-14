<script setup lang="ts">
import NavBar from '../components/NavBar.vue';
import { ref, reactive, computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const isAdmin = computed<boolean>(()=> // True on /admin/companies, false on /companies
  route.path.startsWith('/admin')
)
// ---------- Types ----------
interface Company {
  id: number;
  name: string;
  industry: string;
  website: string;
  avatarClass: string; // Tailwind classes for the colored letter badge
}

interface CompanyForm {
  name: string;
  industry: string;
  website: string;
}

// ---------- State ----------
// Replaces the hard-coded <tr> rows: the table is rendered from this list
const companies = ref<Company[]>([
  { id: 1, name: 'ABA Bank', industry: 'Banking & Financial Technology', website: 'https://www.ababank.com', avatarClass: 'bg-[#EDE9FE] border-[#DDD6FE]/60 text-[#7C67E8]' },
  { id: 2, name: 'Smart Axiata', industry: 'Telecommunications & Digital Services', website: 'https://www.smart.com.kh', avatarClass: 'bg-[#E0F2FE] border-[#BAE6FD]/60 text-[#0284C7]' },
  { id: 3, name: 'Wing Bank', industry: 'Digital Banking & Payments', website: 'https://www.wingmoney.com', avatarClass: 'bg-[#F3E8FF] border-[#E9D5FF]/60 text-[#9333EA]' },
  { id: 4, name: 'Chip Mong Group', industry: 'Conglomerate & Retail Tech', website: 'https://www.chipmong.com', avatarClass: 'bg-[#FEE2E2] border-[#FECACA]/60 text-[#DC2626]' },
]);

// Values of the "Add New Company" form (bound with v-model)
const form = reactive<CompanyForm>({ name: '', industry: '', website: '' });

// IDs of rows currently fading out before they are really removed
const removingIds = ref<number[]>([]);

// ---------- Derived data ----------
// Number shown in "Total Active Partners" and the table header
const partnerCount = computed<number>(() => companies.value.length);

// ---------- Helpers ----------
// First letter of the company name, shown in the badge
function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}

// ---------- Actions ----------
// Add a new company to the top of the list, then clear the form
function addCompany(): void {
  const name = form.name.trim();
  const industry = form.industry.trim();
  const website = form.website.trim();
  if (!name || !industry || !website) return;

  companies.value.unshift({
    id: Date.now(),
    name,
    industry,
    website,
    avatarClass: 'bg-primary/40 border-transparent text-charcoal',
  });

  form.name = '';
  form.industry = '';
  form.website = '';
}

// Fade the row out (200ms), then remove it from the list
function deleteCompany(id: number): void {
  removingIds.value.push(id);
  setTimeout(() => {
    companies.value = companies.value.filter((c) => c.id !== id);
    removingIds.value = removingIds.value.filter((rid) => rid !== id);
  }, 200);
}

// Ask for new values with prompt(); cancelling any prompt aborts the edit
function editCompany(company: Company): void {
  const newName = prompt('Update Company Name:', company.name);
  if (newName === null) return;

  const newIndustry = prompt('Update Industry:', company.industry);
  if (newIndustry === null) return;

  const newWebsite = prompt('Update Website URL:', company.website);
  if (newWebsite === null) return;

  // Empty answers keep the previous value
  if (newName.trim()) company.name = newName.trim();
  if (newIndustry.trim()) company.industry = newIndustry.trim();
  if (newWebsite.trim()) company.website = newWebsite.trim();
}
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <NavBar
      :portal="isAdmin ? 'coordinator' : 'student'"
      :active="isAdmin ? 'Manage Companies' : 'Company Directory'"
    />

    <main class="w-full pt-16 bg-canvas flex-1">
      <div class="w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin py-space-xl">
        <div class="flex flex-col w-full">
          <!-- Page introduction & partner count -->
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
                Register accredited institutional partner organizations and maintain active employer records for student placements.
              </p>
            </div>
            <div class="flex items-center gap-space-md bg-white border border-border-soft/60 shadow-soft px-space-md py-space-xs rounded-xl">
              <span class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">Total Active Partners</span>
              <span class="font-headline-md text-headline-md text-charcoal font-bold">{{ partnerCount }}</span>
            </div>
          </div>

          <!-- 1. Add New Company card (only visible to Admin) -->
          <div v-if="isAdmin" class="w-full bg-white p-space-lg rounded-2xl shadow-soft border border-border-soft/60 mb-space-xl">
            <div class="flex items-center justify-between mb-space-md">
              <div>
                <h2 class="font-headline-md text-headline-md text-charcoal">Add New Company</h2>
                <p class="font-body-sm text-body-sm text-muted-slate">Provide standard organization parameters to grant eligibility for student applications.</p>
              </div>
              <div class="w-9 h-9 rounded-xl bg-primary/40 flex items-center justify-center text-charcoal">
                <span class="material-symbols-outlined text-[20px]">domain_add</span>
              </div>
            </div>
            <form class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-space-md items-end" @submit.prevent="addCompany">
              <div class="flex flex-col gap-space-xs">
                <label class="font-label-md text-label-md text-charcoal font-medium" for="company-name">Company Name</label>
                <input
                  id="company-name"
                  v-model="form.name"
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
                <label class="font-label-md text-label-md text-charcoal font-medium" for="website-url">Website URL</label>
                <input
                  id="website-url"
                  v-model="form.website"
                  class="h-11 px-3 bg-canvas/40 hover:bg-canvas/70 focus:bg-white text-charcoal placeholder:text-muted-slate/70 font-body-md text-body-md rounded-xl border border-transparent focus:border-sky-300 focus:outline-none focus:ring-3 focus:ring-sky-100 transition-all"
                  placeholder="https://..."
                  required
                  type="url"
                />
              </div>
              <div>
                <button
                  class="w-full h-11 bg-primary hover:bg-primary-hover text-charcoal font-label-md text-label-md rounded-xl flex items-center justify-center gap-space-xs transition-all shadow-sm active:scale-[0.98] cursor-pointer font-medium"
                  type="submit"
                >
                  <span class="material-symbols-outlined text-[19px]">add_circle</span>
                  Save Company
                </button>
              </div>
            </form>
          </div>

          <!-- 2. Company Directory table -->
          <div class="w-full bg-white rounded-2xl shadow-soft border border-border-soft/60 overflow-hidden flex flex-col">
            <div class="p-space-lg bg-canvas/40 border-b border-border-soft/60 flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
              <div class="flex items-center gap-space-sm">
                <span class="material-symbols-outlined text-sky-600 text-[22px]">corporate_fare</span>
                <h2 class="font-headline-md text-headline-md text-charcoal">Company Directory</h2>
              </div>
              <span class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">
                Showing {{ partnerCount }} Registered Employers
              </span>
            </div>

            <div class="w-full overflow-x-auto">
              <table class="w-full text-left border-collapse">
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
                    v-for="company in companies"
                    :key="company.id"
                    class="hover:bg-canvas/40 transition-all duration-200"
                    :class="{ 'opacity-0': removingIds.includes(company.id) }"
                  >
                    <td class="py-space-lg px-space-lg">
                      <div class="flex items-center gap-space-sm">
                        <div
                          class="w-10 h-10 rounded-xl border flex items-center justify-center font-bold font-headline-md text-headline-md"
                          :class="company.avatarClass"
                        >
                          {{ initialOf(company.name) }}
                        </div>
                        <div class="flex flex-col">
                          <span class="font-semibold text-charcoal">{{ company.name }}</span>
                          <span class="font-body-sm text-body-sm text-muted-slate">Accredited Partner</span>
                        </div>
                      </div>
                    </td>
                    <td class="py-space-lg px-space-lg text-muted-slate font-body-md text-body-md">
                      {{ company.industry }}
                    </td>
                    <td class="py-space-lg px-space-lg">
                      <a
                        :href="company.website"
                        class="text-sky-600 hover:text-sky-700 font-label-md text-label-md inline-flex items-center gap-space-xs hover:underline"
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {{ company.website }}
                        <span class="material-symbols-outlined text-[14px]">open_in_new</span>
                      </a>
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

              <!-- Empty state when every company has been deleted -->
              <div v-if="companies.length === 0" class="py-space-2xl text-center">
                <p class="font-body-md text-body-md text-muted-slate">No companies registered yet.</p>
              </div>
            </div>

            <!-- Directory footer info -->
            <div class="p-space-md bg-canvas/40 border-t border-border-soft/60 flex flex-col sm:flex-row items-center justify-between text-muted-slate font-body-sm text-body-sm gap-space-xs">
              <div class="flex items-center gap-space-xs">
                <span class="material-symbols-outlined text-[16px] text-muted-slate">verified_user</span>
                <span>All listed entries are automatically accessible by registered students during application cycles.</span>
              </div>
              <div class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">
                Academic Directory v2.4
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <footer class="w-full bg-canvas border-t border-border-soft/60 py-space-lg mt-space-2xl">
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

