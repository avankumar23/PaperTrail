import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
} from '@nestjs/common';

import { OrdersService } from './orders.service';

import {
  ActorDto,
  HoldDto,
  TrackDto,
  OrderFilterDto,
} from './orders.dto';

@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
  ) {}

  @Get()
  findAll(@Query() filters: OrderFilterDto) {
    return this.ordersService.findAll(filters);
  }

  @Get('summary')
  summary() {
    return this.ordersService.summary();
  }

  @Get('priorities')
  priorities() {
    return this.ordersService.priorities();
  }

  @Get(':reference/history')
  history(
    @Param('reference') reference: string,
  ) {
    return this.ordersService.history(reference);
  }

  @Get(':reference')
  findOne(
    @Param('reference') reference: string,
  ) {
    return this.ordersService.findOne(reference);
  }

  @Post(':reference/advance')
  @HttpCode(200)
  advance(
    @Param('reference') reference: string,
    @Body() dto: ActorDto,
  ) {
    return this.ordersService.advance(
      reference,
      dto,
    );
  }

  @Post(':reference/hold')
  @HttpCode(200)
  hold(
    @Param('reference') reference: string,
    @Body() dto: HoldDto,
  ) {
    return this.ordersService.hold(
      reference,
      dto,
    );
  }

  @Post(':reference/resume')
  @HttpCode(200)
  resume(
    @Param('reference') reference: string,
    @Body() dto: ActorDto,
  ) {
    return this.ordersService.resume(
      reference,
      dto,
    );
  }
}

@Controller('track')
export class TrackingController {
  constructor(
    private readonly ordersService: OrdersService,
  ) {}

  @Post()
  @HttpCode(200)
  track(@Body() dto: TrackDto) {
    return this.ordersService.track(dto);
  }
}
