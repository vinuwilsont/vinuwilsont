export interface DailyEntry {
  dayNumber: number;
  targetDoseMg: number;
  doseTakenMg: number;
  pills25mgUsed: number;
  pills5mgUsed: number;
  pills25mgRemaining: number;
  pills5mgRemaining: number;
  note: string | null;
}

export interface ScheduleParams {
  startingDoseMg: number;
  reductionMg: number;
  reductionIntervalDays: number;
  pills25mgInitial: number;
  pills5mgInitial: number;
}

/**
 * Calculates the full weaning schedule until pills run out or dose reaches 0.
 * For each dose, maximize use of 25mg pills first, then fill remainder with 5mg pills.
 */
export function calculateSchedule(params: ScheduleParams): DailyEntry[] {
  const {
    startingDoseMg,
    reductionMg,
    reductionIntervalDays,
    pills25mgInitial,
    pills5mgInitial,
  } = params;

  const schedule: DailyEntry[] = [];
  let remaining25 = pills25mgInitial;
  let remaining5 = pills5mgInitial;
  let currentDose = startingDoseMg;
  let day = 1;

  while (currentDose > 0) {
    // Calculate how many of each pill to use for this dose
    const max25 = Math.min(Math.floor(currentDose / 25), remaining25);
    const leftoverAfter25 = currentDose - max25 * 25;
    const needed5 = Math.ceil(leftoverAfter25 / 5);
    const actual5 = Math.min(needed5, remaining5);
    const actualDose = max25 * 25 + actual5 * 5;

    let note: string | null = null;
    if (actualDose < currentDose) {
      note = `Insufficient pills! Target was ${currentDose}mg but only ${actualDose}mg available.`;
    }

    // If we can't take any dose at all, stop
    if (actualDose === 0) {
      break;
    }

    remaining25 -= max25;
    remaining5 -= actual5;

    schedule.push({
      dayNumber: day,
      targetDoseMg: currentDose,
      doseTakenMg: actualDose,
      pills25mgUsed: max25,
      pills5mgUsed: actual5,
      pills25mgRemaining: remaining25,
      pills5mgRemaining: remaining5,
      note,
    });

    // Reduce dose every `reductionIntervalDays` days
    if (day % reductionIntervalDays === 0) {
      currentDose = Math.max(0, currentDose - reductionMg);
    }

    day++;

    // Safety: stop if both pill bottles are empty
    if (remaining25 === 0 && remaining5 === 0) {
      break;
    }
  }

  return schedule;
}
