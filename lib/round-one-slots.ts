export const ROUND_ONE_DATE = '4 January 2027';
const formatHour = (hour: number) => `${hour % 12 || 12}:00 ${hour < 12 ? 'AM' : 'PM'}`;
export const ROUND_ONE_SLOTS = Array.from({ length: 12 }, (_, index) => {
    const hour = 9 + index;
    return { id: `${String(hour).padStart(2, '0')}00`, label: `${formatHour(hour)} – ${formatHour(hour + 1)} IST` };
});
export const SLOT_CAPACITY = 5000;
export function roundOneSlot(id?: string) { return ROUND_ONE_SLOTS.find(slot => slot.id === id); }
