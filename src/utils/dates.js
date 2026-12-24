// Calendar day in Tashkent as YYYY-MM-DD
export const dayOf = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(date);
export const daysAgo = (n) => dayOf(new Date(Date.now() - n * 86400000));
export const monthStart = () => `${dayOf().slice(0, 7)}-01`;
