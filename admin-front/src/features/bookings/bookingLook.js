/** Confirmed work is solid, requests are outlined, finished and cancelled ones step back. */
const LOOK = {
  confirmed: 'border-l-4 border-foreground bg-secondary text-foreground',
  pending: 'border border-l-4 border-dashed border-warning bg-background text-foreground',
  completed: 'border-l-4 border-success bg-muted text-muted-foreground',
};
const OVER = 'border-l-4 border-border bg-muted text-muted-foreground line-through';

export const bookingLook = (status) => LOOK[status] ?? OVER;
