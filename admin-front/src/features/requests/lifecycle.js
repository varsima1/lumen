/** The usual course of a request. States outside of it end the request early. */
export const INQUIRY_COURSE = ['new', 'pending', 'contacted', 'confirmed', 'completed'];
export const BOOKING_COURSE = ['pending', 'confirmed', 'completed'];

export const nextStatus = (course, status) => {
  const index = course.indexOf(status);
  return index < 0 ? null : (course[index + 1] ?? null);
};
/** Every other state a person may still choose. */
export const otherStatuses = (all, course, status) =>
  all.filter((value) => value !== status && value !== nextStatus(course, status));

export const INQUIRY_VIEWS = {
  open: ['new', 'pending', 'contacted', 'confirmed'],
  new: ['new'],
  closed: ['completed', 'cancelled'],
};
