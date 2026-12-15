<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../store/authStore';

const router = useRouter();
const authStore = useAuthStore();

// Mode toggle: sign in or register a new student account
const isRegisterMode = ref<boolean>(false);

// Form inputs
const name = ref<string>('');
const email = ref<string>('');
const password = ref<string>('');

// Visual state feedback
const isLoading = ref<boolean>(false);
const errorMessage = ref<string>('');

function toggleMode(): void {
  isRegisterMode.value = !isRegisterMode.value;
  errorMessage.value = '';
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';

  const trimmedEmail = email.value.trim();
  const trimmedName = name.value.trim();

  if (!trimmedEmail || !password.value.trim()) {
    errorMessage.value = 'Please provide both your university email and password.';
    return;
  }

  if (isRegisterMode.value && !trimmedName) {
    errorMessage.value = 'Please enter your full name.';
    return;
  }

  isLoading.value = true;
  try {
    const user = isRegisterMode.value
      ? await authStore.register(trimmedName, trimmedEmail, password.value)
      : await authStore.login(trimmedEmail, password.value);

    await router.push(user.role === 'ADMIN' ? '/admin/application' : '/application');
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  } finally {
    isLoading.value = false;
  }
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
        Academic Term 2026–2027
      </div>
    </header>

    <!-- Centered Login Card Container -->
    <main class="w-full flex-1 flex items-center justify-center px-4 py-8">
      <div class="w-full max-w-[440px] bg-white rounded-3xl p-8 sm:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-stone-100 transition-all">
        <!-- Academic Icon & Portal Title Header -->
        <div class="text-center mb-8">
          <div class="mx-auto w-14 h-14 rounded-2xl bg-sky-50 border border-sky-100/80 flex items-center justify-center text-sky-600 mb-4 shadow-sm">
            <svg class="w-7 h-7 text-sky-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-[#1E293B]">
            Department Internship Portal
          </h1>
          <p class="text-sm text-slate-500 mt-1.5 font-normal">
            {{ isRegisterMode ? 'Create a new student account' : 'Sign in to your academic account' }}
          </p>
        </div>

        <!-- Backend Error Banner -->
        <div v-if="errorMessage" class="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {{ errorMessage }}
        </div>

        <!-- Login / Register Form -->
        <form class="space-y-5" @submit.prevent="handleSubmit">
          <!-- Full Name (Register Mode Only) -->
          <div v-if="isRegisterMode">
            <label for="name" class="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
              Full Name
            </label>
            <input
              id="name"
              v-model="name"
              type="text"
              placeholder="e.g. Sokha Chan"
              class="w-full px-4 py-3.5 rounded-xl bg-stone-50/60 border border-slate-200 text-sm text-[#2D3748] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#BAE6FD] focus:border-sky-300 transition"
              required
            />
          </div>

          <!-- University Email Field -->
          <div>
            <label for="email" class="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
              University Email
            </label>
            <input
              id="email"
              v-model="email"
              type="email"
              placeholder="student.name@institution.edu"
              class="w-full px-4 py-3.5 rounded-xl bg-stone-50/60 border border-slate-200 text-sm text-[#2D3748] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#BAE6FD] focus:border-sky-300 transition"
              required
            />
          </div>

          <!-- Password Field -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label for="password" class="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Password
              </label>
            </div>
            <input
              id="password"
              v-model="password"
              type="password"
              placeholder="••••••••••••"
              minlength="6"
              class="w-full px-4 py-3.5 rounded-xl bg-stone-50/60 border border-slate-200 text-sm text-[#2D3748] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#BAE6FD] focus:border-sky-300 transition"
              required
            />
          </div>

          <!-- Primary CTA -->
          <button
            type="submit"
            :disabled="isLoading"
            class="w-full mt-2 bg-[#BAE6FD] hover:bg-[#A5D8F3] active:bg-[#92cdf0] text-[#2D3748] font-bold text-sm py-3.5 px-6 rounded-xl shadow-sm transition duration-150 ease-in-out flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <span>
              {{
                isLoading
                  ? isRegisterMode
                    ? 'Creating Account...'
                    : 'Signing In...'
                  : isRegisterMode
                    ? 'Create Account'
                    : 'Sign In'
              }}
            </span>
            <svg class="w-4 h-4 text-[#2D3748]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </button>
        </form>

        <!-- Toggle Sign In / Register -->
        <div class="mt-6 text-center text-xs text-slate-500">
          <span>{{ isRegisterMode ? 'Already have an account?' : 'New student?' }}</span>
          <button
            type="button"
            class="ml-1 text-sky-600 hover:text-sky-700 font-semibold cursor-pointer"
            @click="toggleMode"
          >
            {{ isRegisterMode ? 'Sign In' : 'Create Student Account' }}
          </button>
        </div>

        <!-- Security / Academic footnote inside card -->
        <p class="text-center text-[11px] text-slate-400 mt-6 leading-relaxed">
          Protected by JWT Authentication &amp; Academic Affairs Role-Based Access Control.
        </p>
      </div>
    </main>

    <!-- Clean Footer -->
    <footer class="w-full py-6 px-8 text-center text-xs text-slate-400">
      <p>© Department of Academic Affairs • Internship Administration</p>
    </footer>
  </div>
</template>
