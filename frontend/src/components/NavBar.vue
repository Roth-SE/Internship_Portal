<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../store/authStore';
import { useApplicationStore } from '../store/applicationStore';
import {
  useReminderStore,
  formatReminderDate,
  formatReminderRelativeTime,
  getReminderUrgency,
  type ReminderUrgency,
} from '../store/reminderStore';
import { changePassword } from '../service/authService';

// Which portal the bar is shown in: decides the links and the visual style
type Portal = 'student' | 'coordinator';

const props = defineProps<{
  portal: Portal;
  active: string; // label of the current page, e.g. "My Applications"
}>();

const router = useRouter();
const authStore = useAuthStore();
const applicationStore = useApplicationStore();
const reminderStore = useReminderStore();

interface NavItem {
  label: string;
  path: string;
}

const linksByPortal: Record<Portal, NavItem[]> = {
  student: [
    { label: 'My Applications', path: '/application' },
    { label: 'Company Directory', path: '/companies' },
  ],
  coordinator: [
    { label: 'All Student Applications', path: '/admin/application' },
    { label: 'Manage Companies', path: '/admin/companies' },
  ],
};

const links = computed<NavItem[]>(() => linksByPortal[props.portal]);
const isStudent = computed<boolean>(() => props.portal === 'student');
const showStudentReminders = computed<boolean>(() => isStudent.value && !authStore.isAdmin);

const activeClass = computed<string>(() =>
  isStudent.value
    ? 'bg-primary hover:bg-[#A5D8F3] text-charcoal px-4 py-1.5 rounded-full shadow-[0_2px_8px_rgba(186,230,253,0.4)] font-medium'
    : 'bg-primary text-charcoal shadow-sm px-4 py-2 rounded-xl font-medium'
);

const inactiveClass = computed<string>(() =>
  isStudent.value
    ? 'text-muted-slate hover:text-charcoal px-space-md py-space-xs rounded-full'
    : 'text-muted-slate hover:text-charcoal px-space-md py-space-xs rounded-xl'
);

onMounted(() => {
  if (showStudentReminders.value && authStore.isAuthenticated) {
    reminderStore.fetchReminders();
  }
});

const isMobileMenuOpen = ref<boolean>(false);
const isBrandAnimating = ref<boolean>(false);
let brandAnimTimer: ReturnType<typeof setTimeout> | undefined;

function handleBrandClick(): void {
  isMobileMenuOpen.value = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (brandAnimTimer) clearTimeout(brandAnimTimer);
  isBrandAnimating.value = false;
  requestAnimationFrame(() => {
    isBrandAnimating.value = true;
    brandAnimTimer = setTimeout(() => {
      isBrandAnimating.value = false;
    }, 400);
  });
}

function handleLogout(): void {
  isMobileMenuOpen.value = false;
  authStore.logout();
  applicationStore.reset();
  router.push('/login');
}

// ---------- Student Reminder Drawer helpers ----------
function urgencyBadgeClass(urgency: ReminderUrgency): string {
  switch (urgency) {
    case 'urgent':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'soon':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
}

function urgencyCardClass(urgency: ReminderUrgency): string {
  switch (urgency) {
    case 'urgent':
      return 'border-rose-200 bg-rose-50/40 hover:bg-rose-50/80';
    case 'soon':
      return 'border-amber-200 bg-amber-50/40 hover:bg-amber-50/80';
    default:
      return 'border-border-soft/80 bg-canvas/40 hover:bg-canvas/80';
  }
}

function goToReminderApplication(applicationId: number): void {
  reminderStore.closeDrawer();
  router.push(`/application/${applicationId}`);
}

// ---------- Change Password modal (all authenticated users) ----------
const isPasswordModalOpen = ref<boolean>(false);
const isChangingPassword = ref<boolean>(false);
const passwordError = ref<string>('');
const passwordSuccess = ref<string>('');

const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
});

const showPasswords = reactive({
  current: false,
  next: false,
  confirm: false,
});

function openPasswordModal(): void {
  isMobileMenuOpen.value = false;
  passwordError.value = '';
  passwordSuccess.value = '';
  passwordForm.currentPassword = '';
  passwordForm.newPassword = '';
  passwordForm.confirmPassword = '';
  showPasswords.current = false;
  showPasswords.next = false;
  showPasswords.confirm = false;
  isPasswordModalOpen.value = true;
}

function closePasswordModal(): void {
  isPasswordModalOpen.value = false;
  passwordError.value = '';
  passwordSuccess.value = '';
  showPasswords.current = false;
  showPasswords.next = false;
  showPasswords.confirm = false;
}

async function handleChangePassword(): Promise<void> {
  passwordError.value = '';
  passwordSuccess.value = '';

  if (!passwordForm.currentPassword) {
    passwordError.value = 'Please enter your current password.';
    return;
  }
  if (passwordForm.newPassword.length < 6) {
    passwordError.value = 'New password must be at least 6 characters long.';
    return;
  }
  const hasLetterAndNumber =  /^(?=.*[A-Za-z])(?=.*\d).+$/;
  if(passwordForm.newPassword.length < 6 || !hasLetterAndNumber.test(passwordForm.newPassword)){
    passwordError.value = 'New password must be at least 6 characters and contain both a letter and a number.';
    return;
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    passwordError.value = 'New passwords do not match.';
    return;
  }

  isChangingPassword.value = true;
  try {
    const res = await changePassword(
      passwordForm.currentPassword,
      passwordForm.newPassword,
    );
    passwordSuccess.value = res.message || 'Password updated successfully.';
    passwordForm.currentPassword = '';
    passwordForm.newPassword = '';
    passwordForm.confirmPassword = '';
  } catch (err) {
    passwordError.value =
      err instanceof Error ? err.message : 'Failed to update password.';
  } finally {
    isChangingPassword.value = false;
  }
}
</script>

<template>
  <header
    class="fixed top-0 left-0 right-0 w-full z-40 backdrop-blur-md border-b"
    :class="
      isStudent
        ? 'bg-canvas/90 border-[#F0ECE6] shadow-[0_2px_12px_rgba(0,0,0,0.02)]'
        : 'bg-white/95 border-border-soft/60 shadow-soft'
    "
  >
    <div class="h-16 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between gap-4 lg:gap-8">
      <!-- Portal title -->
      <RouterLink
        class="flex items-center gap-2.5 text-charcoal min-w-0 shrink-0 group active:scale-95 transition-transform"
        :class="{ 'animate-brand-pop': isBrandAnimating }"
        :to="isStudent ? '/application' : '/admin/application'"
        @click="handleBrandClick"
      >
        <span
          class="w-9 h-9 rounded-xl bg-primary/50 group-hover:bg-primary flex items-center justify-center text-sky-700 shadow-sm shrink-0 transition-colors"
          :class="{ 'animate-brand-icon-bounce': isBrandAnimating }"
        >
          <span class="material-symbols-outlined text-[20px]">school</span>
        </span>
        <span class="font-headline-md text-base sm:text-headline-md tracking-tight text-charcoal truncate group-hover:text-sky-700 transition-colors">
          Department Internship Portal
        </span>
      </RouterLink>

      <!-- Navigation links -->
      <nav class="hidden md:flex items-center gap-2 lg:gap-4">
        <RouterLink
          v-for="link in links"
          :key="link.label"
          :to="link.path"
          class="font-label-md text-label-md transition-colors whitespace-nowrap"
          :class="link.label === active ? activeClass : inactiveClass"
          :aria-current="link.label === active ? 'page' : undefined"
        >
          {{ link.label }}
        </RouterLink>
        <button
          type="button"
          class="font-label-md text-label-md transition-colors cursor-pointer whitespace-nowrap"
          :class="inactiveClass"
          @click="handleLogout"
        >
          Logout
        </button>
      </nav>

      <!-- Right controls: Student bell + Change Password + User avatar + Mobile menu -->
      <div class="flex items-center gap-2 sm:gap-3 shrink-0">
        <!-- Student Reminder Bell Icon -->
        <button
          v-if="showStudentReminders"
          type="button"
          class="relative w-9 h-9 rounded-full flex items-center justify-center text-charcoal hover:bg-primary/40 transition-colors cursor-pointer"
          title="Upcoming interview & deadline reminders"
          aria-label="Open reminders"
          @click="reminderStore.toggleDrawer()"
        >
          <span class="material-symbols-outlined text-[20px]">notifications</span>
          <span
            v-if="reminderStore.upcomingCount > 0"
            class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-sm"
          >
            {{ reminderStore.upcomingCount > 9 ? '9+' : reminderStore.upcomingCount }}
          </span>
        </button>

        <!-- Change Password Button (All Logged-In Users, desktop) -->
        <button
          type="button"
          class="hidden md:flex h-9 px-2.5 rounded-full items-center gap-1 text-muted-slate hover:text-charcoal hover:bg-primary/30 transition-colors cursor-pointer font-label-sm text-label-sm"
          title="Change Password"
          aria-label="Change Password"
          @click="openPasswordModal"
        >
          <span class="material-symbols-outlined text-[18px]">lock_reset</span>
          <span class="hidden lg:inline">Password</span>
        </button>

        <span v-if="authStore.user" class="hidden sm:inline font-body-sm text-body-sm text-muted-slate">
          {{ authStore.user.name }}
        </span>
        <div
          class="w-9 h-9 rounded-full flex items-center justify-center text-charcoal"
          :class="isStudent ? 'bg-primary border border-[#93C5FD]/40 shadow-sm' : 'bg-primary/40'"
          :title="authStore.user?.email"
        >
          <span class="material-symbols-outlined text-[20px]">person</span>
        </div>

        <!-- Mobile hamburger toggle -->
        <button
          type="button"
          class="md:hidden w-9 h-9 rounded-xl flex items-center justify-center text-charcoal hover:bg-primary/30 transition-colors cursor-pointer"
          :aria-label="isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'"
          @click="isMobileMenuOpen = !isMobileMenuOpen"
        >
          <span class="material-symbols-outlined text-[22px]">
            {{ isMobileMenuOpen ? 'close' : 'menu' }}
          </span>
        </button>
      </div>
    </div>

    <!-- Mobile navigation dropdown -->
    <Transition name="menu-drop">
      <div
        v-if="isMobileMenuOpen"
        class="md:hidden border-t border-border-soft/70 bg-white/95 backdrop-blur-md px-4 sm:px-6 py-4 flex flex-col gap-2 shadow-soft"
      >
        <div v-if="authStore.user" class="px-3 pb-2 mb-1 border-b border-border-soft/60">
          <p class="font-label-md text-label-md text-charcoal font-semibold">{{ authStore.user.name }}</p>
          <p class="font-body-sm text-body-sm text-muted-slate truncate">{{ authStore.user.email }}</p>
        </div>
        <RouterLink
          v-for="link in links"
          :key="link.label"
          :to="link.path"
          class="font-label-md text-label-md px-3 py-2.5 rounded-xl transition-colors"
          :class="link.label === active ? 'bg-primary text-charcoal font-medium' : 'text-muted-slate hover:bg-canvas hover:text-charcoal'"
          @click="isMobileMenuOpen = false"
        >
          {{ link.label }}
        </RouterLink>
        <button
          type="button"
          class="w-full text-left font-label-md text-label-md px-3 py-2.5 rounded-xl text-muted-slate hover:bg-canvas hover:text-charcoal transition-colors flex items-center gap-2 cursor-pointer"
          @click="openPasswordModal"
        >
          <span class="material-symbols-outlined text-[18px]">lock_reset</span>
          <span>Change Password</span>
        </button>
        <button
          type="button"
          class="w-full text-left font-label-md text-label-md px-3 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          @click="handleLogout"
        >
          Logout
        </button>
      </div>
    </Transition>
  </header>

  <!-- Student Reminders Slide-Over Drawer -->
  <Teleport to="body">
    <Transition name="drawer-slide">
      <div
        v-if="showStudentReminders && reminderStore.isDrawerOpen"
        class="fixed inset-0 z-50 flex justify-end bg-[#2D3748]/25 backdrop-blur-[2px]"
        @click.self="reminderStore.closeDrawer()"
      >
        <aside class="drawer-panel w-full max-w-md bg-white h-full shadow-2xl border-l border-border-soft flex flex-col">
          <div class="px-space-lg py-space-md border-b border-border-soft flex items-center justify-between bg-canvas/50">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-sky-600 text-[22px]">notifications_active</span>
              <div>
                <h2 class="font-headline-md text-headline-md text-charcoal font-semibold leading-tight">
                  Upcoming Reminders
                </h2>
                <p class="font-body-sm text-body-sm text-muted-slate">
                  Sorted by soonest deadline first
                </p>
              </div>
            </div>
            <button
              type="button"
              class="w-8 h-8 rounded-lg text-muted-slate hover:text-charcoal hover:bg-canvas flex items-center justify-center cursor-pointer"
              aria-label="Close reminders drawer"
              @click="reminderStore.closeDrawer()"
            >
              <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-space-lg flex flex-col gap-space-sm">
            <div v-if="reminderStore.isLoading" class="py-space-xl text-center text-muted-slate font-body-sm">
              Loading reminders...
            </div>
            <div v-else-if="reminderStore.error" class="py-space-xl text-center text-rose-600 font-body-sm">
              {{ reminderStore.error }}
            </div>
            <div v-else-if="reminderStore.sortedReminders.length === 0" class="py-space-xl text-center">
              <span class="material-symbols-outlined text-[36px] text-muted-slate/50 mb-2">event_available</span>
              <p class="font-body-md text-muted-slate">No upcoming interviews or deadlines.</p>
            </div>
            <button
              v-for="stage in reminderStore.sortedReminders"
              :key="stage.id"
              type="button"
              class="w-full text-left p-space-md rounded-xl border transition-colors cursor-pointer flex flex-col gap-1.5"
              :class="urgencyCardClass(getReminderUrgency(stage.scheduledDate))"
              @click="goToReminderApplication(stage.applicationId)"
            >
              <div class="flex items-start justify-between gap-2">
                <span class="font-label-md text-label-md text-charcoal font-semibold">
                  {{ stage.stageName }}
                </span>
                <span
                  class="shrink-0 inline-flex items-center px-2 py-0.5 rounded-full border font-label-sm text-[11px] font-medium whitespace-nowrap"
                  :class="urgencyBadgeClass(getReminderUrgency(stage.scheduledDate))"
                >
                  {{ formatReminderRelativeTime(stage.scheduledDate) }}
                </span>
              </div>
              <div class="font-body-sm text-body-sm text-muted-slate flex items-center gap-1">
                <span class="material-symbols-outlined text-[15px]">business</span>
                <span>{{ stage.application?.company?.companyName ?? `Application #${stage.applicationId}` }}</span>
              </div>
              <div class="font-body-sm text-body-sm text-muted-slate flex items-center justify-between pt-0.5">
                <span class="flex items-center gap-1">
                  <span class="material-symbols-outlined text-[15px]">calendar_today</span>
                  <span>{{ formatReminderDate(stage.scheduledDate) }}</span>
                </span>
                <span class="text-sky-600 font-label-sm text-label-sm">Open →</span>
              </div>
            </button>
          </div>
        </aside>
      </div>
    </Transition>

    <!-- Change Password Modal -->
    <Transition name="modal-fade">
      <div
        v-if="isPasswordModalOpen"
        class="fixed inset-0 bg-[#2D3748]/30 backdrop-blur-sm z-50 flex items-center justify-center p-space-md"
        @click.self="closePasswordModal"
      >
        <div class="modal-card bg-white rounded-2xl max-w-md w-full p-space-xl shadow-[0_20px_40px_-15px_rgba(0,0,0,0.12)] border border-border-soft/60 flex flex-col gap-space-lg">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-headline-md text-headline-md text-charcoal font-semibold">Change Password</h3>
              <p class="font-body-sm text-body-sm text-muted-slate mt-0.5">
                Update your account password securely.
              </p>
            </div>
            <button
              type="button"
              class="text-muted-slate hover:text-charcoal cursor-pointer flex items-center justify-center"
              aria-label="Close modal"
              @click="closePasswordModal"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <p
            v-if="passwordError"
            class="text-body-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
          >
            {{ passwordError }}
          </p>
          <p
            v-if="passwordSuccess"
            class="text-body-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center gap-1.5"
          >
            <span class="material-symbols-outlined text-[18px]">check_circle</span>
            <span>{{ passwordSuccess }}</span>
          </p>

          <form
            novalidate 
            class="flex flex-col gap-space-md font-body-md text-body-md text-charcoal" 
            @input="passwordSuccess= ''"
            @submit.prevent="handleChangePassword"
          >
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="cp-current">
                Current Password
              </label>
              <div class="relative">
                <input
                  id="cp-current"
                  v-model="passwordForm.currentPassword"
                  class="w-full h-10 px-3 pr-10 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  required
                  :type="showPasswords.current ? 'text' : 'password'"
                />
                <button
                  type="button"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-slate hover:text-charcoal flex items-center justify-center cursor-pointer"
                  :aria-label="showPasswords.current ? 'Hide password' : 'Show password'"
                  @click="showPasswords.current = !showPasswords.current"
                >
                  <span class="material-symbols-outlined text-[18px]">
                    {{ showPasswords.current ? 'visibility_off' : 'visibility' }}
                  </span>
                </button>
              </div>
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="cp-new">
                New Password
              </label>
              <div class="relative">
                <input
                  id="cp-new"
                  v-model="passwordForm.newPassword"
                  class="w-full h-10 px-3 pr-10 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  minlength="6"
                  placeholder="At least 6 characters"
                  required
                  :type="showPasswords.next ? 'text' : 'password'"
                />
                <button
                  type="button"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-slate hover:text-charcoal flex items-center justify-center cursor-pointer"
                  :aria-label="showPasswords.next ? 'Hide password' : 'Show password'"
                  @click="showPasswords.next = !showPasswords.next"
                >
                  <span class="material-symbols-outlined text-[18px]">
                    {{ showPasswords.next ? 'visibility_off' : 'visibility' }}
                  </span>
                </button>
              </div>
            </div>
            <div>
              <label class="block font-label-sm text-label-sm text-muted-slate uppercase tracking-wider mb-1" for="cp-confirm">
                Confirm New Password
              </label>
              <div class="relative">
                <input
                  id="cp-confirm"
                  v-model="passwordForm.confirmPassword"
                  class="w-full h-10 px-3 pr-10 rounded-xl border border-border-soft bg-canvas/60 focus:bg-white focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  minlength="6"
                  placeholder="Re-enter new password"
                  required
                  :type="showPasswords.confirm ? 'text' : 'password'"
                />
                <button
                  type="button"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-slate hover:text-charcoal flex items-center justify-center cursor-pointer"
                  :aria-label="showPasswords.confirm ? 'Hide password' : 'Show password'"
                  @click="showPasswords.confirm = !showPasswords.confirm"
                >
                  <span class="material-symbols-outlined text-[18px]">
                    {{ showPasswords.confirm ? 'visibility_off' : 'visibility' }}
                  </span>
                </button>
              </div>
            </div>

            <div class="flex items-center justify-end gap-space-sm pt-space-xs">
              <button
                type="button"
                class="px-space-md py-space-xs font-label-md text-label-md text-muted-slate hover:text-charcoal rounded-lg cursor-pointer"
                @click="closePasswordModal"
              >
                Close
              </button>
              <button
                type="submit"
                :disabled="isChangingPassword"
                class="px-space-lg py-space-xs font-label-md text-label-md bg-[#BAE6FD] hover:bg-[#A5D8F3] text-[#2D3748] rounded-xl shadow-sm font-medium disabled:opacity-60 cursor-pointer"
              >
                {{ isChangingPassword ? 'Updating...' : 'Update Password' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
