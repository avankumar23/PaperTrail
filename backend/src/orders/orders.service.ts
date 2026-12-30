import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import {
  Order,
  Stage,
  Action,
  Prisma,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

import {
  calculateDueDate,
  formatDate,
  getRiskStatus,
  getToday,
  getAppTimestamp,
} from './sla';

import {
  NEXT_STAGE,
  STAGE_LABELS,
  CUSTOMER_MESSAGES,
} from './transitions';

import {
  ActorDto,
  HoldDto,
  TrackDto,
  OrderFilterDto,
} from './orders.dto';

import { buildPriorityQueue } from './priority';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  private enrich(order: Order) {
    const dueDate = calculateDueDate(
      order.receivedOn,
      order.service,
    );

    return {
      ...order,
      dueDate: formatDate(dueDate),
      risk: getRiskStatus(dueDate, order.stage),
      stageLabel: STAGE_LABELS[order.stage],
      nextStage: NEXT_STAGE[order.stage] || null,
      dataWarning:
        order.stage === Stage.ON_HOLD &&
        !order.holdReason
          ? 'Missing hold reason in imported data'
          : null,
    };
  }

  async findAll(filters: OrderFilterDto) {
    const orders = await this.prisma.order.findMany({
      where: filters.stage
        ? { stage: filters.stage }
        : {},
      orderBy: {
        reference: 'asc',
      },
    });

    const enriched = orders.map((order) =>
      this.enrich(order),
    );

    return enriched.filter(
      (order) =>
        !filters.risk ||
        order.risk === filters.risk,
    );
  }

  async findOne(reference: string) {
    const order = await this.prisma.order.findUnique({
      where: {
        reference: reference.trim().toUpperCase(),
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.enrich(order);
  }

  async history(reference: string) {
    const order = await this.findOne(reference);

    return this.prisma.orderHistory.findMany({
      where: {
        orderId: order.id,
      },
      orderBy: [
        { changedAt: 'desc' },
        { id: 'desc' },
      ],
    });
  }

  async priorities() {
    const orders =
      await this.prisma.order.findMany();

    return buildPriorityQueue(orders);
  }

  async summary() {
    const orders =
      await this.prisma.order.findMany();

    const enriched = orders.map((order) =>
      this.enrich(order),
    );

    return {
      today: formatDate(getToday()),
      total: orders.length,
      open: orders.filter(
        (o) => o.stage !== Stage.DELIVERED,
      ).length,
      late: enriched.filter(
        (o) => o.risk === 'LATE',
      ).length,
      atRisk: enriched.filter(
        (o) => o.risk === 'AT_RISK',
      ).length,
      onHold: orders.filter(
        (o) => o.stage === Stage.ON_HOLD,
      ).length,
      delivered: orders.filter(
        (o) => o.stage === Stage.DELIVERED,
      ).length,
    };
  }

  async advance(
    reference: string,
    dto: ActorDto,
  ) {
    return this.change(
      reference,
      Action.ADVANCE,
      dto.changedBy,
    );
  }

  async hold(
    reference: string,
    dto: HoldDto,
  ) {
    return this.change(
      reference,
      Action.HOLD,
      dto.changedBy,
      dto.reason,
    );
  }

  async resume(
    reference: string,
    dto: ActorDto,
  ) {
    return this.change(
      reference,
      Action.RESUME,
      dto.changedBy,
    );
  }

  private async change(
    reference: string,
    action: Action,
    changedBy: string,
    reason?: string,
  ) {
    if (!changedBy?.trim()) {
      throw new BadRequestException(
        'Actor name is required',
      );
    }

    try {
      const updated =
        await this.prisma.$transaction(
          async (tx) => {
            const order =
              await tx.order.findUnique({
                where: {
                  reference: reference
                    .trim()
                    .toUpperCase(),
                },
              });

            if (!order) {
              throw new NotFoundException(
                'Order not found',
              );
            }

            let nextStage: Stage;
            let heldFrom: Stage | null = null;
            let holdReason: string | null = null;

            switch (action) {
              case Action.ADVANCE: {
                const next =
                  NEXT_STAGE[order.stage];

                if (!next) {
                  throw new BadRequestException(
                    'Cannot advance an on-hold or delivered order',
                  );
                }

                nextStage = next;
                break;
              }

              case Action.HOLD: {
                if (
                  order.stage === Stage.DELIVERED ||
                  order.stage === Stage.ON_HOLD
                ) {
                  throw new BadRequestException(
                    'This order cannot be put on hold',
                  );
                }

                if (!reason?.trim()) {
                  throw new BadRequestException(
                    'Hold reason is required',
                  );
                }

                nextStage = Stage.ON_HOLD;
                heldFrom = order.stage;
                holdReason = reason.trim();
                break;
              }

              case Action.RESUME: {
                if (
                  order.stage !== Stage.ON_HOLD ||
                  !order.heldFrom ||
                  order.heldFrom === Stage.DELIVERED ||
                  order.heldFrom === Stage.ON_HOLD
                ) {
                  throw new BadRequestException(
                    'This order cannot be resumed',
                  );
                }

                nextStage = order.heldFrom;
                break;
              }

              default:
                throw new BadRequestException(
                  'Invalid action',
                );
            }

            const result =
              await tx.order.updateMany({
                where: {
                  id: order.id,
                  stage: order.stage,
                  updatedAt: order.updatedAt,
                },
                data: {
                  stage: nextStage,
                  stageSince: getToday(),
                  heldFrom,
                  holdReason,
                },
              });

            if (result.count !== 1) {
              throw new ConflictException(
                'Order changed. Refresh and try again.',
              );
            }

            await tx.orderHistory.create({
              data: {
                orderId: order.id,
                action,
                fromStage: order.stage,
                toStage: nextStage,
                changedAt: getAppTimestamp(),
                changedBy: changedBy.trim(),
                reason:
                  action === Action.HOLD
                    ? holdReason
                    : action === Action.RESUME
                      ? order.holdReason
                      : null,
              },
            });

            return tx.order.findUniqueOrThrow({
              where: {
                id: order.id,
              },
            });
          },
        );

      return this.enrich(updated);
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        ['P2034', 'P1008'].includes(error.code)
      ) {
        throw new ConflictException(
          'Concurrent update. Please try again.',
        );
      }

      throw error;
    }
  }

  async track(dto: TrackDto) {
    const order = await this.prisma.order.findFirst({
      where: {
        reference: dto.reference
          .trim()
          .toUpperCase(),
        email: dto.email.trim().toLowerCase(),
      },
    });

    if (!order) {
      throw new NotFoundException(
        'No order found with these details',
      );
    }

    const dueDate = calculateDueDate(
      order.receivedOn,
      order.service,
    );

    return {
      reference: order.reference,
      service: order.service,
      stage: order.stage,
      status: STAGE_LABELS[order.stage],
      message: CUSTOMER_MESSAGES[order.stage],
      dueDate: formatDate(dueDate),
      stageSince: formatDate(order.stageSince),
      lastUpdated: order.updatedAt,
    };
  }
}
