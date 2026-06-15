// src/utils/dateUtils.ts

/**
 * Checks in a timezone-safe manner if a transaction date is in the future.
 * It resets hours, minutes, seconds, and milliseconds to zero for both the transaction date
 * and today's date in local time, comparing purely calendar dates.
 * 
 * @param dateString The ISO string or Date representation.
 * @returns boolean True if the transaction is planned for a future calendar day.
 */
export const isFutureTransaction = (dateString: string): boolean => {
  const tDate = new Date(dateString);
  if (isNaN(tDate.getTime())) return false;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const tDateStart = new Date(tDate);
  tDateStart.setHours(0, 0, 0, 0);

  return tDateStart.getTime() > todayStart.getTime();
};

/**
 * Checks in a timezone-safe manner if a transaction date is exactly today.
 * 
 * @param dateString The ISO string or Date representation.
 * @returns boolean True if the transaction is for today's calendar day.
 */
export const isTodayTransaction = (dateString: string): boolean => {
  const tDate = new Date(dateString);
  if (isNaN(tDate.getTime())) return false;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const tDateStart = new Date(tDate);
  tDateStart.setHours(0, 0, 0, 0);

  return tDateStart.getTime() === todayStart.getTime();
};
