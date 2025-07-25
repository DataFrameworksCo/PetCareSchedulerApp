import { format } from "date-fns";

/**
 * Creates a Date object from a date string without timezone offset issues
 * This prevents the common issue where "2025-01-25" becomes "2025-01-24" due to UTC conversion
 */
export function parseLocalDate(dateString: string): Date {
  if (!dateString) return new Date();
  
  // If it's already a proper date string with time, use it as-is
  if (dateString.includes('T') || dateString.includes(' ')) {
    return new Date(dateString);
  }
  
  // For date-only strings (yyyy-MM-dd), create a local date to avoid timezone issues
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day); // month is 0-indexed
}

/**
 * Formats a date to yyyy-MM-dd string without timezone issues
 */
export function formatLocalDate(date: Date | string): string {
  if (!date) return "";
  
  if (typeof date === 'string') {
    date = parseLocalDate(date);
  }
  
  // Use local date components to avoid timezone shifts
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
}

/**
 * Gets the difference in days between two dates without timezone issues
 */
export function getLocalDateDifference(startDate: string | Date, endDate: string | Date): number {
  const start = typeof startDate === 'string' ? parseLocalDate(startDate) : startDate;
  const end = typeof endDate === 'string' ? parseLocalDate(endDate) : endDate;
  
  const timeDiff = end.getTime() - start.getTime();
  return Math.ceil(timeDiff / (1000 * 3600 * 24));
}

/**
 * Adds days to a date without timezone issues
 */
export function addLocalDays(date: string | Date, days: number): Date {
  const baseDate = typeof date === 'string' ? parseLocalDate(date) : new Date(date);
  const result = new Date(baseDate);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Generates an array of dates between start and end dates
 */
export function getDateRange(startDate: string | Date, endDate: string | Date): Date[] {
  const start = typeof startDate === 'string' ? parseLocalDate(startDate) : startDate;
  const end = typeof endDate === 'string' ? parseLocalDate(endDate) : endDate;
  
  const dates: Date[] = [];
  const current = new Date(start);
  
  while (current <= end) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  
  return dates;
}