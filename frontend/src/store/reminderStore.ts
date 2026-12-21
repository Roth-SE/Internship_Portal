import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { InterviewStage } from '../types';
import { fetchInterviewStages } from '../service/interviewStageService';

const DISMISSED_KEY = 'internship_portal_dismissed_reminders';

export type ReminderUrgency = 'urgent' | 'soon' | 'later';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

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

export function getReminderUrgency(iso: string): ReminderUrgency {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs < DAY_MS) return 'urgent'; // overdue or < 24 hours
  if (diffMs < 3 * DAY_MS) return 'soon'; // < 3 days
  return 'later';
}

export function formatReminderRelativeTime(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs < 0) {
    const overdueDays = Math.floor(Math.abs(diffMs) / DAY_MS);
    if (overdueDays >= 1) return `${overdueDays}d overdue`;
    return 'overdue';
  }
  if (diffMs < HOUR_MS) return 'in less than 1 hour';
  if (diffMs < DAY_MS) {
    const hours = Math.round(diffMs / HOUR_MS);
    return `in ${hours} hour${hours === 1 ? '' : 's'}`;
  }
  const days = Math.round(diffMs / DAY_MS);
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

export function formatReminderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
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

  const sortedReminders = computed<InterviewStage[]>(() =>
    [...stages.value].sort(
      (a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime(),
    ),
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
