export type TimeSlot = {
  startsAt: Date;
  endsAt: Date;
};

export type SchedulingRequest = {
  requestedDate: string;
  durationMinutes: number;
  existing: TimeSlot[];
  openingHour: number;
  closingHour: number;
};

export function findAvailableSlots(input: SchedulingRequest) {
  const dayStart = new Date(`${input.requestedDate}T00:00:00`);
  const slots: TimeSlot[] = [];

  for (let hour = input.openingHour; hour < input.closingHour; hour += 1) {
    const startsAt = new Date(dayStart);
    startsAt.setHours(hour, 0, 0, 0);
    const endsAt = new Date(startsAt.getTime() + input.durationMinutes * 60_000);

    const hasConflict = input.existing.some(
      (appointment) => startsAt < appointment.endsAt && endsAt > appointment.startsAt
    );

    if (!hasConflict && endsAt.getHours() <= input.closingHour) {
      slots.push({ startsAt, endsAt });
    }
  }

  return slots;
}
