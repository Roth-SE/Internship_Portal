import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { User } from '../types';
import { clearStoredToken, getStoredToken, setStoredToken } from '../service/api';
import {
  login as loginRequest,
  register as registerRequest,
  me as meRequest,
} from '../service/authService';
import { useApplicationStore } from './applicationStore';
import { useCompanyStore } from './companyStore';

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(getStoredToken());
  const user = ref<User | null>(null);
  let hydratePromise: Promise<void> | null = null;

  const isAuthenticated = computed<boolean>(() => Boolean(token.value && user.value));
  const isAdmin = computed<boolean>(() => user.value?.role === 'ADMIN');

  const login = async (email: string, password: string): Promise<User> => {
    const res = await loginRequest(email, password);
    setStoredToken(res.accessToken);
    token.value = res.accessToken;
    user.value = res.user;
    return res.user;
  };

  const register = async (name: string, email: string, password: string): Promise<User> => {
    const res = await registerRequest(name, email, password);
    setStoredToken(res.accessToken);
    token.value = res.accessToken;
    user.value = res.user;
    return res.user;
  };

  const logout = (): void => {
    clearStoredToken();
    token.value = null;
    user.value = null;
    hydratePromise = null;
    useApplicationStore().reset();
    useCompanyStore().reset();
  };

  const hydrate = async (): Promise<void> => {
    if (!token.value || user.value) {
      return;
    }
    if (hydratePromise) {
      return hydratePromise;
    }

    hydratePromise = (async () => {
      try {
        user.value = await meRequest();
      } catch {
        // Token is expired, invalid (401), or user no longer exists
        logout();
      } finally {
        hydratePromise = null;
      }
    })();

    return hydratePromise;
  };

  return {
    token,
    user,
    isAuthenticated,
    isAdmin,
    login,
    register,
    hydrate,
    logout,
  };
});
