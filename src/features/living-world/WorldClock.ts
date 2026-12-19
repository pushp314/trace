import type { WorldClockState } from '@/features/living-world/types';

export const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const MAX_OFFLINE_CATCHUP_GAME_MINUTES = 720; // Cap catch-up cleanly at 12 in-game hours

export function createInitialWorldClock(nowIso = '2032-09-12T08:30:00.000Z'): WorldClockState {
    return {
        day: 1,
        minuteOfDay: 8 * 60 + 30, // 08:30 AM Day 1
        weekdayIndex: 0, // Monday
        paused: false,
        secondsPerGameMinute: 2,
        isHoliday: false,
        lastSimulatedAtIso: nowIso,
    };
}

export function getTotalWorldMinutes(clock: WorldClockState): number {
    return (clock.day - 1) * 1440 + clock.minuteOfDay;
}

export function getClockHour(clock: WorldClockState): number {
    return Math.floor(clock.minuteOfDay / 60);
}

export function isWeekend(clock: WorldClockState): boolean {
    return clock.weekdayIndex >= 5;
}

export function isWorkingHours(clock: WorldClockState): boolean {
    if (clock.isHoliday || isWeekend(clock)) return false;
    const h = getClockHour(clock);
    return h >= 9 && h < 17;
}

export function isShopOpenHours(clock: WorldClockState): boolean {
    if (clock.isHoliday) return false;
    const h = getClockHour(clock);
    return h >= 9 && h < 20;
}

export function isSleepingHours(clock: WorldClockState): boolean {
    const h = getClockHour(clock);
    return h >= 23 || h < 6;
}

export function getWeekdayName(clock: WorldClockState): string {
    return WEEKDAY_NAMES[clock.weekdayIndex % 7] ?? 'Mon';
}

export function formatWorldClock(clock: WorldClockState): string {
    const hour24 = Math.floor(clock.minuteOfDay / 60);
    const minute = clock.minuteOfDay % 60;
    const period = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    const mm = String(minute).padStart(2, '0');
    const hh = String(hour12).padStart(2, '0');
    return `Day ${clock.day} • ${getWeekdayName(clock)} ${hh}:${mm} ${period}`;
}

export function advanceWorldClock(
    clock: WorldClockState,
    deltaMinutes: number,
    nowIso = new Date().toISOString(),
): { nextClock: WorldClockState; daysCrossed: number } {
    const clampedMinutes = Math.max(0, Math.floor(deltaMinutes));
    if (clampedMinutes === 0) {
        return {
            nextClock: { ...clock, lastSimulatedAtIso: nowIso },
            daysCrossed: 0,
        };
    }

    const total = clock.minuteOfDay + clampedMinutes;
    const daysCrossed = Math.floor(total / 1440);
    const nextMinuteOfDay = total % 1440;
    const nextDay = clock.day + daysCrossed;
    const nextWeekdayIndex = (clock.weekdayIndex + daysCrossed) % 7;

    return {
        daysCrossed,
        nextClock: {
            ...clock,
            day: nextDay,
            minuteOfDay: nextMinuteOfDay,
            weekdayIndex: nextWeekdayIndex,
            lastSimulatedAtIso: nowIso,
        },
    };
}

export function computeMinutesUntilMorning(clock: WorldClockState, targetHour = 7): number {
    const targetMinute = targetHour * 60 + 30; // Default 07:30 AM wake-up
    if (clock.minuteOfDay < targetMinute) {
        return Math.max(30, targetMinute - clock.minuteOfDay);
    }
    return 1440 - clock.minuteOfDay + targetMinute;
}

export function computeBoundedOfflineCatchup(
    clock: WorldClockState,
    currentRealMs: number,
): number {
    if (clock.paused) return 0;
    const lastMs = Date.parse(clock.lastSimulatedAtIso);
    if (!Number.isFinite(lastMs) || currentRealMs <= lastMs) return 0;

    const elapsedRealSeconds = Math.floor((currentRealMs - lastMs) / 1000);
    const rate = Math.max(0.5, clock.secondsPerGameMinute || 2);
    const rawGameMinutes = Math.floor(elapsedRealSeconds / rate);
    return Math.min(MAX_OFFLINE_CATCHUP_GAME_MINUTES, Math.max(0, rawGameMinutes));
}
