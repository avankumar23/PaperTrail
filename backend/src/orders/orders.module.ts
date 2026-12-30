import { Module } from '@nestjs/common';

import { OrdersService } from './orders.service';

import {
  OrdersController,
  TrackingController,
} from './orders.controller';

@Module({
  controllers: [
    OrdersController,
    TrackingController,
  ],
  providers: [OrdersService],
})
export class OrdersModule {}