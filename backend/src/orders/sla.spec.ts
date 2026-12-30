import { Service, Stage } from '@prisma/client';
import {
  addWorkingDays,
  calculateDueDate,
  getRiskStatus,
  formatDate,
} from './sla';

const date = (value: string) =>
  new Date(`${value}T00:00:00.000Z`);

describe('SLA calculations', () => {
  const today = date('2027-01-11');

  it('starts counting from the next working day', () => {
    expect(
      formatDate(addWorkingDays(date('2027-01-11'), 1)),
    ).toBe('2027-01-12');
  });

  it('skips weekends', () => {
    expect(
      formatDate(addWorkingDays(date('2027-01-08'), 1)),
    ).toBe('2027-01-11');
  });

  it('handles orders received on Saturday', () => {
    expect(
      formatDate(
        calculateDueDate(
          date('2027-01-02'),
          Service.POLICE_CERT,
        ),
      ),
    ).toBe('2027-01-15');
  });

  it('calculates police certificate deadline', () => {
    expect(
      formatDate(
        calculateDueDate(
          date('2026-12-24'),
          Service.POLICE_CERT,
        ),
      ),
    ).toBe('2027-01-07');
  });

  it('calculates apostille deadline', () => {
    expect(
      formatDate(
        calculateDueDate(
          date('2026-12-31'),
          Service.APOSTILLE,
        ),
      ),
    ).toBe('2027-01-11');
  });

  it('calculates fingerprint deadline', () => {
    expect(
      formatDate(
        calculateDueDate(
          date('2027-01-08'),
          Service.FINGERPRINT,
        ),
      ),
    ).toBe('2027-01-13');
  });

  it('marks overdue open orders as late', () => {
    expect(
      getRiskStatus(
        date('2027-01-08'),
        Stage.SUBMITTED,
        today,
      ),
    ).toBe('LATE');
  });

  it('marks orders due today as at risk', () => {
    expect(
      getRiskStatus(today, Stage.RECEIVED, today),
    ).toBe('AT_RISK');
  });

  it('marks orders due within two working days as at risk', () => {
    expect(
      getRiskStatus(
        date('2027-01-13'),
        Stage.RECEIVED,
        today,
      ),
    ).toBe('AT_RISK');
  });

  it('marks later deadlines as on track', () => {
    expect(
      getRiskStatus(
        date('2027-01-14'),
        Stage.RECEIVED,
        today,
      ),
    ).toBe('ON_TRACK');
  });

  it('never marks delivered orders as late', () => {
    expect(
      getRiskStatus(
        date('2027-01-01'),
        Stage.DELIVERED,
        today,
      ),
    ).toBe('DELIVERED');
  });

  it('continues SLA counting while on hold', () => {
    expect(
      getRiskStatus(
        date('2027-01-06'),
        Stage.ON_HOLD,
        today,
      ),
    ).toBe('LATE');
  });

  it('calculates risk across a weekend', () => {
    expect(
      getRiskStatus(
        date('2027-01-12'),
        Stage.RECEIVED,
        date('2027-01-08'),
      ),
    ).toBe('AT_RISK');
  });
});