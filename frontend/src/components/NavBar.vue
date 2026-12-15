<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../store/authStore';
import { useApplicationStore } from '../store/applicationStore';

// Which portal the bar is shown in: decides the links and the visual style
type Portal = 'student' | 'coordinator';

const props = defineProps<{
  portal: Portal;
  active: string; // label of the current page, e.g. "My Applications"
}>();

const router = useRouter();
const authStore = useAuthStore();
const applicationStore = useApplicationStore();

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

function handleLogout(): void {
  authStore.logout();
  applicationStore.reset();
  router.push('/login');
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
    <div class="h-16 w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin flex items-center justify-between">
      <!-- Portal title -->
      <RouterLink
        class="flex items-center gap-space-xs text-charcoal"
        :to="isStudent ? '/application' : '/admin/application'"
      >
        <span class="font-headline-md text-headline-md tracking-tight text-charcoal">Department Internship Portal</span>
      </RouterLink>

      <!-- Navigation links -->
      <nav class="hidden md:flex items-center gap-space-md">
        <RouterLink
          v-for="link in links"
          :key="link.label"
          :to="link.path"
          class="font-label-md text-label-md transition-colors"
          :class="link.label === active ? activeClass : inactiveClass"
          :aria-current="link.label === active ? 'page' : undefined"
        >
          {{ link.label }}
        </RouterLink>
        <button
          type="button"
          class="font-label-md text-label-md transition-colors cursor-pointer"
          :class="inactiveClass"
          @click="handleLogout"
        >
          Logout
        </button>
      </nav>

      <!-- User avatar -->
      <div class="flex items-center gap-space-sm">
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
      </div>
    </div>
  </header>
</template>
