import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { InterviewStage } from '../types';
import { fetchInterviewStages } from '../service/interviewStageService';

const DISMISSED_KEY = 'internship_portal_dismissed_reminders';

export type ReminderUrgency = 'urgent' | 'soon' | 'later';

const DAY_MS = 24 * 60 * 60 * 1000;

function loadDismissedIds(): number[] {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === 'number' && Number.isFinite(id));
  } catch {
    return [];
  }
}

function saveDismissedIds(ids: number[]): void {
  try {
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

// Parse YYYY-MM-DD in local time so UTC+7 dates match ApplicationDetail.vue
function parseLocalDateMs(iso: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (match) {
    const [, year, month, day] = match;
    return new Date(Number(year), Number(month) - 1, Number(day)).getTime();
  }
  return new Date(iso).getTime();
}

function startOfTodayMs(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

function dayDiffFromToday(iso: string): number {
  return Math.round((parseLocalDateMs(iso) - startOfTodayMs()) / DAY_MS);
}

export function getReminderUrgency(iso: string): ReminderUrgency {
  const days = dayDiffFromToday(iso);
  if (days <= 1) return 'urgent'; // today or tomorrow
  if (days <= 3) return 'soon'; // in 2–3 days
  return 'later';
}

export function formatReminderRelativeTime(iso: string): string {
  const days = dayDiffFromToday(iso);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

export function formatReminderDate(iso: string): string {
  const ms = parseLocalDateMs(iso);
  if (Number.isNaN(ms)) return iso;
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const useReminderStore = defineStore('reminders', () => {
  const stages = ref<InterviewStage[]>([]);
  const isLoading = ref<boolean>(false);
  const error = ref<string | null>(null);
  const dismissedIds = ref<number[]>(loadDismissedIds());
  const isDrawerOpen = ref<boolean>(false);

  // Only keep upcoming events (today or later), sorted soonest first
  const sortedReminders = computed<InterviewStage[]>(() =>
    stages.value
      .filter((s) => dayDiffFromToday(s.scheduledDate) >= 0)
      .sort((a, b) => parseLocalDateMs(a.scheduledDate) - parseLocalDateMs(b.scheduledDate)),
  );

  const bannerReminder = computed<InterviewStage | null>(
    () => sortedReminders.value.find((s) => !dismissedIds.value.includes(s.id)) ?? null,
  );

  const upcomingCount = computed<number>(() => sortedReminders.value.length);

  const fetchReminders = async (): Promise<void> => {
    isLoading.value = true;
    error.value = null;
    try {
      stages.value = await fetchInterviewStages();
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load reminders';
    } finally {
      isLoading.value = false;
    }
  };

  const dismiss = (id: number): void => {
    if (!dismissedIds.value.includes(id)) {
      dismissedIds.value = [...dismissedIds.value, id];
      saveDismissedIds(dismissedIds.value);
    }
  };

  const openDrawer = (): void => {
    isDrawerOpen.value = true;
  };

  const closeDrawer = (): void => {
    isDrawerOpen.value = false;
  };

  const toggleDrawer = (): void => {
    isDrawerOpen.value = !isDrawerOpen.value;
  };

  const reset = (): void => {
    stages.value = [];
    isLoading.value = false;
    error.value = null;
    isDrawerOpen.value = false;
  };

  return {
    stages,
    isLoading,
    error,
    dismissedIds,
    isDrawerOpen,
    sortedReminders,
    bannerReminder,
    upcomingCount,
    fetchReminders,
    dismiss,
    openDrawer,
    closeDrawer,
    toggleDrawer,
    reset,
  };
});
