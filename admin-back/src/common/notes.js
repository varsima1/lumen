/** Turns the write-only `note` field into an appended internal note. */
export function appendNote({ note, notes: _ignored, ...data }, doc, user) {
  const text = String(note ?? '')
    .trim()
    .slice(0, 2000);
  return text ? { ...data, notes: [...doc.notes, { text, author: user?.name }] } : data;
}
