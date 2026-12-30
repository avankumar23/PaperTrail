import { Order, Stage } from '@prisma/client';
import {
  calculateDueDate,
  formatDate,
  getRiskStatus,
  getToday,
} from './sla';

export function buildPriorityQueue(
  orders: Order[],
  today: Date = getToday(),
) {
  const ranked = orders
    .filter(
      (order) =>
        order.stage !== Stage.DELIVERED &&
        order.stage !== Stage.ON_HOLD,
    )
    .map((order) => {
      const dueDate = calculateDueDate(
        order.receivedOn,
        order.service,
      );

      const customerUrgent =
        order.neededBy !== null &&
        order.neededBy.getTime() < dueDate.getTime();

      const effectiveDeadline =
        customerUrgent && order.neededBy
          ? order.neededBy
          : dueDate;

      const deadline = formatDate(effectiveDeadline);

      let reason: string;

      if (customerUrgent) {
        reason = `Customer needs document by ${deadline}`;
      } else if (
        effectiveDeadline.getTime() < today.getTime()
      ) {
        reason = `SLA overdue since ${deadline}`;
      } else if (
        effectiveDeadline.getTime() === today.getTime()
      ) {
        reason = 'SLA due today';
      } else {
        reason = `SLA due on ${deadline}`;
      }

      return {
        ...order,
        dueDate: formatDate(dueDate),
        effectiveDeadline: deadline,
        risk: getRiskStatus(
          dueDate,
          order.stage,
          today,
        ),
        reason,
      };
    })
    .sort(
      (a, b) =>
        a.effectiveDeadline.localeCompare(
          b.effectiveDeadline,
        ) ||
        a.dueDate.localeCompare(b.dueDate) ||
        a.receivedOn.getTime() -
          b.receivedOn.getTime() ||
        a.reference.localeCompare(b.reference),
    );

  const blocked = orders
    .filter((order) => order.stage === Stage.ON_HOLD)
    .map((order) => {
      const dueDate = calculateDueDate(
        order.receivedOn,
        order.service,
      );

      return {
        ...order,
        dueDate: formatDate(dueDate),
        risk: getRiskStatus(
          dueDate,
          order.stage,
          today,
        ),
        reason:
          order.holdReason ||
          'Missing hold reason — review required',
      };
    })
    .sort(
      (a, b) =>
        a.dueDate.localeCompare(b.dueDate) ||
        a.reference.localeCompare(b.reference),
    );

  return {
    today: formatDate(today),
    actionableCount: ranked.length,
    priorities: ranked
      .slice(0, 10)
      .map((order, index) => ({
        ...order,
        rank: index + 1,
      })),
    blocked,
  };
}