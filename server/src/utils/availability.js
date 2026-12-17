import { getTodayLocal, maxDateStr } from './dates.js';

export function deriveAvailability(resource, blockingRequests = [], today = getTodayLocal()) {
  if (resource.state === 'PAUSED') {
    return { status: 'PAUSED', label: 'Paused', until: null, from: null, isOverdue: false };
  }
  if (resource.state === 'DELETED') {
    return { status: 'DELETED', label: 'Deleted', until: null, from: null, isOverdue: false };
  }

  const activeNow = blockingRequests.find((req) => {
    const effectiveEnd = maxDateStr(req.dueDate, today);
    return req.startDate <= today && today <= effectiveEnd;
  });

  if (activeNow) {
    return {
      status: 'ON_LOAN',
      label: `On loan until ${activeNow.dueDate}`,
      until: activeNow.dueDate,
      from: activeNow.startDate,
      isOverdue: activeNow.dueDate < today,
    };
  }

  const upcoming = blockingRequests
    .filter((req) => req.startDate > today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  if (upcoming.length > 0) {
    return {
      status: 'BOOKED',
      label: `Booked from ${upcoming[0].startDate}`,
      from: upcoming[0].startDate,
      until: upcoming[0].dueDate,
      isOverdue: false,
    };
  }

  return { status: 'AVAILABLE', label: 'Available', until: null, from: null, isOverdue: false };
}
