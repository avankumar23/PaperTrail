import { Service, Stage } from '@prisma/client';

export const SERVICE_TARGETS: Record<Service, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

export type RiskStatus =
  | 'LATE'
  | 'AT_RISK'
  | 'ON_TRACK'
  | 'DELIVERED';

export function dateOnly(date: Date): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
    ),
  );
}

export function getToday(): Date {
  const value = process.env.APP_TODAY || '2027-01-11';

  return dateOnly(
    new Date(`${value}T00:00:00.000Z`),
  );
}

export function isWorkingDay(date: Date): boolean {
  const day = date.getUTCDay();

  return day !== 0 && day !== 6;
}

export function addWorkingDays(
  start: Date,
  days: number,
): Date {
  const result = dateOnly(start);
  let counted = 0;

  while (counted < days) {
    result.setUTCDate(result.getUTCDate() + 1);

    if (isWorkingDay(result)) {
      counted++;
    }
  }

  return result;
}

export function calculateDueDate(
  receivedOn: Date,
  service: Service,
): Date {
  return addWorkingDays(
    receivedOn,
    SERVICE_TARGETS[service],
  );
}

export function getRiskStatus(
  dueDate: Date,
  stage: Stage,
  today: Date = getToday(),
): RiskStatus {
  if (stage === Stage.DELIVERED) {
    return 'DELIVERED';
  }

  const due = dateOnly(dueDate).getTime();
  const current = dateOnly(today).getTime();

  if (due < current) {
    return 'LATE';
  }

  const riskLimit = addWorkingDays(
    today,
    2,
  ).getTime();

  if (due <= riskLimit) {
    return 'AT_RISK';
  }

  return 'ON_TRACK';
}

export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
export function getAppTimestamp(): Date {
  const today = getToday();
  const now = new Date();

  today.setUTCHours(
    now.getUTCHours(),
    now.getUTCMinutes(),
    now.getUTCSeconds(),
    now.getUTCMilliseconds(),
  );

  return today;
}