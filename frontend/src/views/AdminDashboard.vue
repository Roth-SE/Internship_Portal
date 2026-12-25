<script setup lang="ts">
import NavBar from '../components/NavBar.vue';
import { ref, computed, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useApplicationStore } from '../store/applicationStore';
import { useAuthStore } from '../store/authStore';
import { createUser, fetchUsers, resetUserPassword } from '../service/userService';
import {
  HIRING_STATUS_LABELS,
  type Application,
  type CreateUserDto,
  type CreditStatus,
  type HiringStatus,
  type User,
} from '../types';

const router = useRouter();
const authStore = useAuthStore();
const appStore = useApplicationStore();

function handleLogout(): void {
  authStore.logout();
  appStore.reset();
  router.push('/login');
}

// Tabs
const activeTab = ref<'applications' | 'users'>('applications');

// Users state
const users = ref<User[]>([]);
const isLoadingUsers = ref<boolean>(false);
const usersError = ref<string | null>(null);

async function loadUsers(): Promise<void> {
  isLoadingUsers.value = true;
  usersError.value = null;
  try {
    users.value = await fetchUsers();
  } catch (err) {
    usersError.value = err instanceof Error ? err.message : 'Failed to load users.';
  } finally {
    isLoadingUsers.value = false;
  }
}

// Load applications and users on mount
onMounted(() => {
  appStore.fetchApplications();
  loadUsers();
});

// Search box state
const searchTerm = ref<string>('');

// IDs of rows currently fading out before deletion
const removingIds = ref<number[]>([]);

// Feedback banner
const bannerSuccess = ref<string>('');
let successTimer: ReturnType<typeof setTimeout> | undefined;

function showSuccess(message: string): void {
  bannerSuccess.value = message;
  if (successTimer) clearTimeout(successTimer);
  successTimer = setTimeout(() => {
    bannerSuccess.value = '';
  }, 6000);
}

// Admin-only student registration modal state (Story 11)
const isRegisterModalOpen = ref<boolean>(false);
const isRegistering = ref<boolean>(false);
const registerError = ref<string>('');
const showRegisterPassword = ref<boolean>(false);

const studentForm = reactive<CreateUserDto>({
  name: '',
  email: '',
  password: '',
});

function openRegisterModal(): void {
  registerError.value = '';
  showRegisterPassword.value = false;
  isRegisterModalOpen.value = true;
}

function resetStudentForm(): void {
  studentForm.name = '';
  studentForm.email = '';
  studentForm.password = '';
  registerError.value = '';
  showRegisterPassword.value = false;
}

function closeRegisterModal(): void {
  isRegisterModalOpen.value = false;
  resetStudentForm();
}

async function handleRegisterStudent(): Promise<void> {
  registerError.value = '';
  const name = studentForm.name.trim();
  const email = studentForm.email.trim();
  const password = studentForm.password;

  if (!name || !email || password.length < 6) {
    registerError.value = 'Please enter a full name, valid email, and password (at least 6 characters).';
    return;
  }

  isRegistering.value = true;
  try {
    const created = await createUser({ name, email, password });
    closeRegisterModal();
    await loadUsers();
    showSuccess(`Student account created for ${created.name} (${created.email}). They can sign in immediately.`);
  } catch (err) {
    registerError.value = err instanceof Error ? err.message : 'Failed to create student account.';
  } finally {
    isRegistering.value = false;
  }
}

// Admin Reset Student Password modal (Story 13)
const resetTarget = ref<User | null>(null);
const resetPasswordValue = ref<string>('');
const isResettingPassword = ref<boolean>(false);
const resetPasswordError = ref<string>('');
const showResetPassword = ref<boolean>(false);

function openResetPasswordModal(user: User): void {
  resetTarget.value = user;
  resetPasswordValue.value = '';
  resetPasswordError.value = '';
  showResetPassword.value = false;
}

function closeResetPasswordModal(): void {
  resetTarget.value = null;
  resetPasswordValue.value = '';
  resetPasswordError.value = '';
  showResetPassword.value = false;
}

async function handleResetPassword(): Promise<void> {
  if (!resetTarget.value) return;
  resetPasswordError.value = '';
  if (resetPasswordValue.value.length < 6) {
    resetPasswordError.value = 'New temporary password must be at least 6 characters.';
    return;
  }

  isResettingPassword.value = true;
  try {
    const targetName = resetTarget.value.name;
    const targetEmail = resetTarget.value.email;
    await resetUserPassword(resetTarget.value.id, resetPasswordValue.value);
    closeResetPasswordModal();
    showSuccess(`Password reset successfully for ${targetName} (${targetEmail}).`);
  } catch (err) {
    resetPasswordError.value =
      err instanceof Error ? err.message : 'Failed to reset student password.';
  } finally {
    isResettingPassword.value = false;
  }
}

// Rows whose company name contains the search text (case-insensitive)
const filteredApplications = computed<Application[]>(() => {
  const term = searchTerm.value.toLowerCase().trim();
  if (!term) return appStore.applications;
  return appStore.applications.filter((app) =>
    (app.company?.companyName ?? '').toLowerCase().includes(term)
  );
});

const emptyMessage = computed<string>(() =>
  appStore.applications.length === 0
    ? 'No student applications found.'
    : 'No matching records found for the searched company.'
);

async function handleCreditChange(id: number, event: Event): Promise<void> {
  const value = (event.target as HTMLSelectElement).value as CreditStatus;
  try {
    await appStore.updateApplication(id, { creditStatus: value });
  } catch (err) {
    console.error('Failed to update credit status:', err);
  }
}

// Delete confirmation modal state (PENDING applications only)
const deleteTarget = ref<Application | null>(null);
const isDeletingApplication = ref<boolean>(false);
const deleteError = ref<string>('');

function openDeleteModal(app: Application): void {
  if (app.creditStatus === 'APPROVED') return;
  deleteTarget.value = app;
  deleteError.value = '';
}

function closeDeleteModal(): void {
  deleteTarget.value = null;
  deleteError.value = '';
}

async function confirmDeleteApplication(): Promise<void> {
  if (!deleteTarget.value) return;
  const target = deleteTarget.value;
  isDeletingApplication.value = true;
  deleteError.value = '';
  try {
    removingIds.value.push(target.id);
    await appStore.deleteApplication(target.id);
    closeDeleteModal();
    showSuccess(
      `Deleted pending application for ${target.user?.name ?? `User #${target.userId}`} at ${target.company?.companyName ?? `Company #${target.companyId}`}.`,
    );
  } catch (err) {
    deleteError.value =
      err instanceof Error ? err.message : 'Failed to delete application.';
  } finally {
    removingIds.value = removingIds.value.filter((rid) => rid !== target.id);
    isDeletingApplication.value = false;
  }
}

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
      <div class="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-space-xl">
        <div class="flex flex-col w-full">
          <!-- Page header & Register Student action -->
          <div class="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-space-md mb-space-lg">
            <div>
              <div class="font-label-sm text-label-sm uppercase tracking-wider text-muted-slate mb-1">
                Coordinator Portal
              </div>
              <h1 class="font-headline-xl text-headline-xl text-charcoal tracking-tight">
                {{ activeTab === 'applications' ? 'All Student Applications' : 'Students & Users' }}
              </h1>
            </div>
            <button
              class="bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] font-label-md text-label-md px-5 py-2.5 rounded-xl shadow-[0_4px_14px_rgba(186,230,253,0.45)] transition-all duration-200 flex items-center gap-space-xs active:scale-95 font-medium cursor-pointer"
              type="button"
              @click="openRegisterModal"
            >
              <span class="material-symbols-outlined text-[19px]">person_add</span>
              <span>Register Student</span>
            </button>
          </div>

          <!-- Success banner -->
          <div
            v-if="bannerSuccess"
            class="w-full mb-space-lg px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-body-sm font-medium flex items-center justify-between gap-space-sm"
          >
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-emerald-600">check_circle</span>
              <span>{{ bannerSuccess }}</span>
            </div>
            <button
              type="button"
              class="text-emerald-600 hover:text-emerald-800 cursor-pointer flex items-center"
              aria-label="Dismiss message"
              @click="bannerSuccess = ''"
            >
              <span class="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          <!-- Tabs -->
          <div class="flex items-center gap-2 mb-space-md">
            <button
              type="button"
              class="px-4 py-2 rounded-xl font-label-md text-label-md transition-colors cursor-pointer"
              :class="activeTab === 'applications' ? 'bg-white text-charcoal shadow-soft border border-border-soft/80 font-semibold' : 'text-muted-slate hover:text-charcoal'"
              @click="activeTab = 'applications'"
            >
              All Student Applications ({{ appStore.applications.length }})
            </button>
            <button
              type="button"
              class="px-4 py-2 rounded-xl font-label-md text-label-md transition-colors cursor-pointer"
              :class="activeTab === 'users' ? 'bg-white text-charcoal shadow-soft border border-border-soft/80 font-semibold' : 'text-muted-slate hover:text-charcoal'"
              @click="activeTab = 'users'"
            >
              Students / Users ({{ users.length }})
            </button>
          </div>

          <!-- Applications Tab -->
          <template v-if="activeTab === 'applications'">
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
                      <td class="py-space-lg px-space-lg font-body-md text-body-md text-muted-slate">
                        <div>{{ app.position }}</div>
                        <div v-if="app.duration" class="text-body-sm text-muted-slate/80">{{ app.duration }}</div>
                      </td>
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
                          v-if="app.creditStatus === 'APPROVED'"
                          aria-label="Approved applications cannot be deleted"
                          class="p-2 text-slate-300 rounded-xl inline-flex items-center justify-center cursor-not-allowed"
                          disabled
                          title="Approved applications cannot be deleted"
                          type="button"
                        >
                          <span class="material-symbols-outlined text-[20px]">lock</span>
                        </button>
                        <button
                          v-else
                          aria-label="Delete Application"
                          class="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors inline-flex items-center justify-center cursor-pointer"
                          title="Delete pending application"
                          type="button"
                          @click="openDeleteModal(app)"
                        >
                          <span class="material-symbols-outlined text-[20px]">delete</span>
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div v-else class="py-space-2xl text-center">
                  <p class="font-body-md text-body-md text-muted-slate">{{ emptyMessage }}</p>
                </div>
              </div>
            </div>
          </template>

          <!-- Students / Users Tab -->
          <div
            v-else
            class="w-full bg-white rounded-2xl shadow-soft border border-border-soft/60 overflow-hidden"
          >
            <div v-if="isLoadingUsers" class="py-space-2xl text-center text-muted-slate">
              Loading users...
            </div>
            <div v-else-if="usersError" class="py-space-2xl text-center text-rose-600">
              {{ usersError }}
            </div>
            <div v-else class="overflow-x-auto w-full">
              <table v-if="users.length > 0" class="w-full text-left">
                <thead class="bg-canvas/60 text-muted-slate border-b border-border-soft/80">
                  <tr>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase font-semibold">Name</th>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase font-semibold">Email</th>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase font-semibold">Role</th>
                    <th class="py-3.5 px-space-lg font-label-sm text-label-sm tracking-wider uppercase font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border-soft/60">
                  <tr v-for="user in users" :key="user.id" class="hover:bg-canvas/40 transition-colors">
                    <td class="py-space-lg px-space-lg font-semibold text-charcoal">{{ user.name }}</td>
                    <td class="py-space-lg px-space-lg text-muted-slate">{{ user.email }}</td>
                    <td class="py-space-lg px-space-lg">
                      <span
                        class="inline-flex items-center px-3 py-1 rounded-full text-label-sm font-label-sm border"
                        :class="
                          user.role === 'ADMIN'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        "
                      >
                        {{ user.role }}
                      </span>
                    </td>
                    <td class="py-space-lg px-space-lg text-right">
                      <button
                        v-if="user.role === 'STUDENT'"
                        type="button"
                        class="h-8 px-3 bg-canvas/70 hover:bg-primary/40 text-charcoal rounded-lg border border-border-soft/80 font-label-sm text-label-sm transition-colors inline-flex items-center gap-1 cursor-pointer"
                        @click="openResetPasswordModal(user)"
                      >
                        <span class="material-symbols-outlined text-[16px]">lock_reset</span>
                        Reset Password
                      </button>
                      <span v-else class="font-body-sm text-muted-slate">—</span>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="py-space-2xl text-center text-muted-slate">
                No users found.
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Register New Student Modal (Admin-only via POST /users) -->
    <Transition name="modal-fade">
      <div
        v-if="isRegisterModalOpen"
        class="fixed inset-0 bg-[#2D3748]/30 backdrop-blur-sm z-50 flex items-center justify-center p-space-md"
        @click.self="closeRegisterModal"
      >
        <div class="modal-card bg-white rounded-2xl max-w-lg w-full p-space-xl shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] border border-border-soft/60 flex flex-col gap-space-lg">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-headline-md text-headline-md text-charcoal font-semibold">Register New Student</h3>
              <p class="font-body-sm text-body-sm text-muted-slate mt-0.5">
                Create a verified student account so they can sign in to the portal.
              </p>
            </div>
            <button
              class="text-muted-slate hover:text-charcoal transition-colors flex items-center justify-center cursor-pointer"
              type="button"
              aria-label="Close modal"
              @click="closeRegisterModal"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <p
            v-if="registerError"
            class="text-body-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
          >
            {{ registerError }}
          </p>

          <form class="flex flex-col gap-space-md font-body-md text-body-md text-charcoal" @submit.prevent="handleRegisterStudent">
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="student-name">
                Full Name
              </label>
              <input
                id="student-name"
                v-model="studentForm.name"
                class="w-full h-10 px-3 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 transition-colors"
                placeholder="e.g. Sokha Chan"
                required
                type="text"
              />
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="student-email">
                University Email
              </label>
              <input
                id="student-email"
                v-model="studentForm.email"
                class="w-full h-10 px-3 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 transition-colors"
                placeholder="student.name@itc.edu.kh"
                required
                type="email"
              />
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="student-password">
                Initial Password
              </label>
              <div class="relative">
                <input
                  id="student-password"
                  v-model="studentForm.password"
                  class="w-full h-10 px-3 pr-10 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100 transition-colors"
                  placeholder="At least 6 characters"
                  minlength="6"
                  required
                  :type="showRegisterPassword ? 'text' : 'password'"
                />
                <button
                  type="button"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-slate hover:text-charcoal flex items-center justify-center cursor-pointer"
                  :aria-label="showRegisterPassword ? 'Hide password' : 'Show password'"
                  @click="showRegisterPassword = !showRegisterPassword"
                >
                  <span class="material-symbols-outlined text-[18px]">
                    {{ showRegisterPassword ? 'visibility_off' : 'visibility' }}
                  </span>
                </button>
              </div>
            </div>

            <div class="flex items-center justify-end gap-space-sm pt-space-sm">
              <button
                class="px-space-md py-space-xs font-label-md text-label-md text-muted-slate hover:text-charcoal rounded-lg transition-colors cursor-pointer"
                type="button"
                @click="closeRegisterModal"
              >
                Cancel
              </button>
              <button
                :disabled="isRegistering"
                class="px-space-lg py-space-xs font-label-md text-label-md bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] rounded-xl shadow-sm transition-colors font-medium disabled:opacity-60 cursor-pointer"
                type="submit"
              >
                {{ isRegistering ? 'Creating...' : 'Create Student Account' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>

    <!-- Admin Reset Student Password Modal -->
    <Transition name="modal-fade">
      <div
        v-if="resetTarget"
        class="fixed inset-0 bg-[#2D3748]/30 backdrop-blur-sm z-50 flex items-center justify-center p-space-md"
        @click.self="closeResetPasswordModal"
      >
        <div class="modal-card bg-white rounded-2xl max-w-md w-full p-space-xl shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] border border-border-soft/60 flex flex-col gap-space-lg">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-headline-md text-headline-md text-charcoal font-semibold">Reset Student Password</h3>
              <p class="font-body-sm text-body-sm text-muted-slate mt-0.5">
                Set a new temporary password for <strong>{{ resetTarget.name }}</strong> ({{ resetTarget.email }}).
              </p>
            </div>
            <button
              class="text-muted-slate hover:text-charcoal cursor-pointer flex items-center justify-center"
              type="button"
              aria-label="Close modal"
              @click="closeResetPasswordModal"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <p
            v-if="resetPasswordError"
            class="text-body-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
          >
            {{ resetPasswordError }}
          </p>

          <form class="flex flex-col gap-space-md font-body-md text-body-md text-charcoal" @submit.prevent="handleResetPassword">
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="reset-temp-password">
                New Temporary Password
              </label>
              <div class="relative">
                <input
                  id="reset-temp-password"
                  v-model="resetPasswordValue"
                  class="w-full h-10 px-3 pr-10 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  minlength="6"
                  placeholder="At least 6 characters"
                  required
                  :type="showResetPassword ? 'text' : 'password'"
                />
                <button
                  type="button"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-slate hover:text-charcoal flex items-center justify-center cursor-pointer"
                  :aria-label="showResetPassword ? 'Hide password' : 'Show password'"
                  @click="showResetPassword = !showResetPassword"
                >
                  <span class="material-symbols-outlined text-[18px]">
                    {{ showResetPassword ? 'visibility_off' : 'visibility' }}
                  </span>
                </button>
              </div>
            </div>

            <div class="flex items-center justify-end gap-space-sm pt-space-xs">
              <button
                type="button"
                class="px-space-md py-space-xs font-label-md text-label-md text-muted-slate hover:text-charcoal rounded-lg cursor-pointer"
                @click="closeResetPasswordModal"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="isResettingPassword"
                class="px-space-lg py-space-xs font-label-md text-label-md bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] rounded-xl shadow-sm font-medium disabled:opacity-60 cursor-pointer"
              >
                {{ isResettingPassword ? 'Resetting...' : 'Reset Password' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>

    <!-- Confirm Delete Pending Application Modal -->
    <Transition name="modal-fade">
      <div
        v-if="deleteTarget"
        class="fixed inset-0 bg-[#2D3748]/30 backdrop-blur-sm z-50 flex items-center justify-center p-space-md"
        @click.self="closeDeleteModal"
      >
        <div class="modal-card bg-white rounded-2xl max-w-md w-full p-space-xl shadow-[0_20px_40px_-15px_rgba(0,0,0,0.12)] border border-border-soft/60 flex flex-col gap-space-lg">
          <div class="flex items-start justify-between gap-space-sm">
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[22px]">warning</span>
              </div>
              <div>
                <h3 class="font-headline-md text-headline-md text-charcoal font-semibold">Delete Pending Application?</h3>
                <p class="font-body-sm text-body-sm text-muted-slate mt-0.5">
                  This action cannot be undone.
                </p>
              </div>
            </div>
            <button
              class="text-muted-slate hover:text-charcoal cursor-pointer flex items-center justify-center"
              type="button"
              aria-label="Close modal"
              @click="closeDeleteModal"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <div class="rounded-xl bg-canvas/70 border border-border-soft/80 p-space-md flex flex-col gap-1 font-body-sm text-body-sm text-charcoal">
            <div><span class="text-muted-slate">Student:</span> <strong>{{ deleteTarget.user?.name ?? `User #${deleteTarget.userId}` }}</strong></div>
            <div><span class="text-muted-slate">Company:</span> <strong>{{ deleteTarget.company?.companyName ?? `Company #${deleteTarget.companyId}` }}</strong></div>
            <div><span class="text-muted-slate">Position:</span> <strong>{{ deleteTarget.position }}</strong></div>
          </div>

          <p
            v-if="deleteError"
            class="text-body-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
          >
            {{ deleteError }}
          </p>

          <div class="flex items-center justify-end gap-space-sm pt-space-xs">
            <button
              type="button"
              :disabled="isDeletingApplication"
              class="px-space-md py-space-xs font-label-md text-label-md text-muted-slate hover:text-charcoal rounded-lg cursor-pointer disabled:opacity-60"
              @click="closeDeleteModal"
            >
              Cancel
            </button>
            <button
              type="button"
              :disabled="isDeletingApplication"
              class="px-space-lg py-space-xs font-label-md text-label-md bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm font-medium cursor-pointer disabled:opacity-60"
              @click="confirmDeleteApplication"
            >
              {{ isDeletingApplication ? 'Deleting...' : 'Delete Application' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <footer class="w-full bg-canvas py-space-lg mt-space-2xl border-t border-border-soft/60">
      <div class="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 flex flex-col md:flex-row items-center justify-between gap-space-sm">
        <div class="font-label-sm text-label-sm text-muted-slate uppercase tracking-wider">© Department of Academic Affairs • Internship Administration</div>
        <div class="flex items-center gap-space-lg font-body-sm text-body-sm text-muted-slate">
          <RouterLink v-if="!authStore.isAdmin" class="hover:text-[#2D3748] transition-colors" to="/application">Student Portal</RouterLink>
          <RouterLink class="hover:text-[#2D3748] transition-colors" to="/admin/application">Coordinator Portal</RouterLink>
          <button type="button" class="hover:text-[#2D3748] transition-colors cursor-pointer" @click="handleLogout">Sign Out</button>
        </div>
      </div>
    </footer>
  </div>
</template>
