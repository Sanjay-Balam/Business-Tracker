/** "  Biscoff   CHEESECAKE " and "biscoff cheesecake" get the same key, so they count as the same name. */
export const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
