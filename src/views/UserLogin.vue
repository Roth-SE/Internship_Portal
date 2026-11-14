<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
// ---------- Emits ----------
// Emits event upon successful login to allow parent or router to transition views
const emit = defineEmits<{
  (e: 'login-success', payload: { role: 'student' | 'coordinator'; email: string }): void;
}>();

// ---------- State ----------
// Form inputs bound with v-model
const email = ref<string>('');
const password = ref<string>('');

// Visual state feedback
const isLoading = ref<boolean>(false);
const errorMessage = ref<string>('');

// ---------- Actions ----------
// Handles form submission
function handleLogin(roleOverride?: 'student' | 'coordinator'): void {
  errorMessage.value = '';

  if (!email.value.trim() || !password.value.trim()) {
    errorMessage.value = 'Please provide both your university email and password.';
    return;
  }

  isLoading.value = true;

  // Determine role based on parameter or email domain/pattern
  const role: 'student' | 'coordinator' =
    roleOverride || (email.value.toLowerCase().includes('coordinator') ? 'coordinator' : 'student');

  setTimeout(() => {
    isLoading.value = false;
    emit('login-success', { role, email: email.value.trim() });
    router.push(role === 'coordinator' ? '/admin/application' : '/application');
  }, 400);
}

// Quick demo login pre-fills credentials and signs in directly as student
function loginAsStudent(): void {
  email.value = 'sokha.chan@institution.edu';
  password.value = 'studentPassword123';
  handleLogin('student');
}

// Quick demo login pre-fills credentials and signs in directly as coordinator
function loginAsCoordinator(): void {
  email.value = 'coordinator@institution.edu';
  password.value = 'coordinatorPassword123';
  handleLogin('coordinator');
}
</script>

<template>
  <div class="min-h-screen bg-[#FBF9F6] text-[#2D3748] font-sans antialiased flex flex-col justify-between selection:bg-[#BAE6FD] selection:text-[#2D3748]">
    <!-- Top spacer / subtle branding indicator -->
    <header class="w-full py-6 px-8 flex justify-between items-center opacity-70">
      <div class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <span class="w-2 h-2 rounded-full bg-[#BAE6FD] inline-block"></span>
        Academic Placement System
      </div>
      <div class="text-xs text-slate-400 font-medium">
        Academic Term 2024–2025
      </div>
    </header>

    <!-- Centered Login Card Container -->
    <main class="w-full flex-1 flex items-center justify-center px-4 py-8">
      <div class="w-full max-w-[440px] bg-white rounded-3xl p-8 sm:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-stone-100 transition-all">
        <!-- Academic Icon & Portal Title Header -->
        <div class="text-center mb-8">
          <div class="mx-auto w-14 h-14 rounded-2xl bg-sky-50 border border-sky-100/80 flex items-center justify-center text-sky-600 mb-4 shadow-sm">
            <!-- Academic / Graduation cap icon -->
            <svg class="w-7 h-7 text-sky-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-[#1E293B]">
            Department Internship Portal
          </h1>
          <p class="text-sm text-slate-500 mt-1.5 font-normal">
            Sign in to your academic account
          </p>
        </div>

        <!-- Optional Error Banner -->
        <div v-if="errorMessage" class="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {{ errorMessage }}
        </div>

        <!-- Login Form -->
        <form class="space-y-5" @submit.prevent="handleLogin()">
          <!-- University Email Field -->
          <div>
            <label for="email" class="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
              University Email
            </label>
            <div class="relative">
              <input
                id="email"
                v-model="email"
                type="email"
                placeholder="student.name@institution.edu"
                class="w-full px-4 py-3.5 rounded-xl bg-stone-50/60 border border-slate-200 text-sm text-[#2D3748] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#BAE6FD] focus:border-sky-300 transition"
                required
              />
            </div>
          </div>

          <!-- Password Field -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label for="password" class="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Password
              </label>
              <a href="#" class="text-xs text-sky-600 hover:text-sky-700 font-medium">Forgot?</a>
            </div>
            <div class="relative">
              <input
                id="password"
                v-model="password"
                type="password"
                placeholder="••••••••••••"
                class="w-full px-4 py-3.5 rounded-xl bg-stone-50/60 border border-slate-200 text-sm text-[#2D3748] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#BAE6FD] focus:border-sky-300 transition"
                required
              />
            </div>
          </div>

          <!-- Primary Sign In CTA -->
          <button
            type="submit"
            :disabled="isLoading"
            class="w-full mt-2 bg-[#BAE6FD] hover:bg-[#A5D8F3] active:bg-[#92cdf0] text-[#2D3748] font-bold text-sm py-3.5 px-6 rounded-xl shadow-sm transition duration-150 ease-in-out flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <span>{{ isLoading ? 'Signing In...' : 'Sign In' }}</span>
            <svg class="w-4 h-4 text-[#2D3748]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </button>
        </form>

        <!-- Divider -->
        <div class="relative my-7">
          <div class="absolute inset-0 flex items-center">
            <div class="w-full border-t border-slate-100"></div>
          </div>
          <div class="relative flex justify-center text-xs">
            <span class="bg-white px-3 text-slate-400 uppercase tracking-wider font-semibold">Fast Demo Access</span>
          </div>
        </div>

        <!-- Demo Quick Access Links for Lecturer Testing -->
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            class="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-sky-900 border border-slate-100 hover:border-sky-200 text-xs font-semibold transition cursor-pointer"
            title="Log in directly as Student"
            @click="loginAsStudent"
          >
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            Demo: Student
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-sky-900 border border-slate-100 hover:border-sky-200 text-xs font-semibold transition cursor-pointer"
            title="Log in directly as Coordinator"
            @click="loginAsCoordinator"
          >
            <span class="w-2 h-2 rounded-full bg-sky-400"></span>
            Demo: Coordinator
          </button>
        </div>

        <!-- Security / Academic footnote inside card -->
        <p class="text-center text-[11px] text-slate-400 mt-6 leading-relaxed">
          Protected by Institutional Single Sign-On (SSO) &amp; Academic Affairs Authentication.
        </p>
      </div>
    </main>

    <!-- Clean Footer -->
    <footer class="w-full py-6 px-8 text-center text-xs text-slate-400">
      <p>© Department of Academic Affairs • Internship Administration</p>
    </footer>
  </div>
</template>

