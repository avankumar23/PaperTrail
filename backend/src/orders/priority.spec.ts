import { Order, Service, Stage } from '@prisma/client';
import { buildPriorityQueue } from './priority';

const date = (value: string) =>
  new Date(`${value}T00:00:00.000Z`);

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 1,
    reference: 'PT-TEST-1',
    customerName: 'Test Customer',
    email: 'test@example.com',
    service: Service.POLICE_CERT,
    receivedOn: date('2027-01-08'),
    stage: Stage.RECEIVED,
    stageSince: date('2027-01-08'),
    neededBy: null,
    heldFrom: null,
    holdReason: null,
    createdAt: date('2027-01-08'),
    updatedAt: date('2027-01-08'),
    ...overrides,
  };
}

describe('Priority queue', () => {
  const today = date('2027-01-11');

  it('excludes delivered orders', () => {
    const result = buildPriorityQueue(
      [
        makeOrder({ stage: Stage.DELIVERED }),
        makeOrder({
          id: 2,
          reference: 'PT-TEST-2',
        }),
      ],
      today,
    );

    expect(result.priorities).toHaveLength(1);
    expect(result.priorities[0].id).toBe(2);
  });

  it('separates blocked orders', () => {
    const result = buildPriorityQueue(
      [
        makeOrder({
          stage: Stage.ON_HOLD,
          heldFrom: Stage.RECEIVED,
        }),
      ],
      today,
    );

    expect(result.priorities).toHaveLength(0);
    expect(result.blocked).toHaveLength(1);
  });

  it('prioritizes earlier customer deadlines', () => {
    const result = buildPriorityQueue(
      [
        makeOrder(),
        makeOrder({
          id: 2,
          reference: 'PT-TEST-2',
          neededBy: date('2027-01-12'),
        }),
      ],
      today,
    );

    expect(result.priorities[0].id).toBe(2);
    expect(result.priorities[0].effectiveDeadline)
      .toBe('2027-01-12');
  });

  it('prioritizes overdue orders', () => {
    const result = buildPriorityQueue(
      [
        makeOrder(),
        makeOrder({
          id: 2,
          reference: 'PT-TEST-2',
          receivedOn: date('2026-12-23'),
        }),
      ],
      today,
    );

    expect(result.priorities[0].id).toBe(2);
    expect(result.priorities[0].risk).toBe('LATE');
  });

  it('returns at most ten actionable orders', () => {
    const orders = Array.from(
      { length: 15 },
      (_, index) =>
        makeOrder({
          id: index + 1,
          reference: `PT-TEST-${index + 1}`,
        }),
    );

    const result = buildPriorityQueue(orders, today);

    expect(result.actionableCount).toBe(15);
    expect(result.priorities).toHaveLength(10);
  });

  it('uses deterministic reference tie breaking', () => {
    const result = buildPriorityQueue(
      [
        makeOrder({ reference: 'PT-B' }),
        makeOrder({ id: 2, reference: 'PT-A' }),
      ],
      today,
    );

    expect(result.priorities[0].reference).toBe('PT-A');
  });

  it('flags imported orders with missing hold reasons', () => {
    const result = buildPriorityQueue(
      [
        makeOrder({
          stage: Stage.ON_HOLD,
          holdReason: null,
        }),
      ],
      today,
    );

    expect(result.blocked[0].reason)
      .toContain('Missing hold reason');
  });
});