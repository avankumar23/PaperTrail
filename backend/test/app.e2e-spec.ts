import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { Service, Stage } from '@prisma/client';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('PaperTrail API', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let testDir: string;

  const previousUrl = process.env.DATABASE_URL;
  const previousToday = process.env.APP_TODAY;

  beforeAll(async () => {
    testDir = mkdtempSync(
      join(tmpdir(), 'papertrail-test-'),
    );

    const databasePath = join(
      testDir,
      'test.db',
    ).replace(/\\/g, '/');

    process.env.DATABASE_URL = `file:${databasePath}`;
    process.env.APP_TODAY = '2027-01-11';

    execFileSync(
      process.execPath,
      [
        require.resolve('prisma/build/index.js'),
        'migrate',
        'deploy',
      ],
      {
        env: process.env,
        stdio: 'pipe',
      },
    );

    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();

    app.setGlobalPrefix('api');

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get(PrismaService);
  }, 30000);

  beforeEach(async () => {
    await prisma.orderHistory.deleteMany();
    await prisma.order.deleteMany();

    const receivedOn = new Date(
      '2027-01-07T00:00:00.000Z',
    );

    await prisma.order.createMany({
      data: [
        {
          reference: 'PT-TEST-1',
          customerName: 'Test Customer',
          email: 'test@example.com',
          service: Service.FINGERPRINT,
          stage: Stage.RECEIVED,
          receivedOn,
          stageSince: receivedOn,
        },
        {
          reference: 'PT-TEST-2',
          customerName: 'Delivered Customer',
          email: 'delivered@example.com',
          service: Service.APOSTILLE,
          stage: Stage.DELIVERED,
          receivedOn,
          stageSince: receivedOn,
        },
      ],
    });
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }

    if (previousUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = previousUrl;
    }

    if (previousToday === undefined) {
      delete process.env.APP_TODAY;
    } else {
      process.env.APP_TODAY = previousToday;
    }

    if (testDir) {
      rmSync(testDir, {
        recursive: true,
        force: true,
      });
    }
  });

  it('lists orders and filters by risk', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/orders?risk=AT_RISK')
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].reference).toBe('PT-TEST-1');
  });

  it('advances exactly one stage and records history', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/advance')
      .send({ changedBy: 'Test Operator' })
      .expect(200);

    expect(response.body.stage).toBe('DOCS_CHECKED');

    const history = await prisma.orderHistory.findMany();

    expect(history).toHaveLength(1);
    expect(history[0].fromStage).toBe('RECEIVED');
    expect(history[0].toStage).toBe('DOCS_CHECKED');
    expect(history[0].changedBy).toBe('Test Operator');
  });

  it('rejects an attempt to supply a skipped stage', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/advance')
      .send({
        changedBy: 'Test Operator',
        stage: 'DELIVERED',
      })
      .expect(400);
  });

  it('rejects advancing delivered orders', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-2/advance')
      .send({ changedBy: 'Test Operator' })
      .expect(400);

    expect(
      await prisma.orderHistory.count(),
    ).toBe(0);
  });

  it('rejects putting delivered orders on hold', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-2/hold')
      .send({
        changedBy: 'Test Operator',
        reason: 'Test reason',
      })
      .expect(400);
  });

  it('rejects a blank hold reason', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/hold')
      .send({
        changedBy: 'Test Operator',
        reason: '   ',
      })
      .expect(400);
  });

  it('rejects a blank operator name', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/advance')
      .send({ changedBy: '   ' })
      .expect(400);
  });

  it('holds and resumes to the original stage', async () => {
    const hold = await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/hold')
      .send({
        changedBy: 'Test Operator',
        reason: 'Missing document',
      })
      .expect(200);

    expect(hold.body.stage).toBe('ON_HOLD');
    expect(hold.body.heldFrom).toBe('RECEIVED');

    await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/advance')
      .send({ changedBy: 'Test Operator' })
      .expect(400);

    const resume = await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/resume')
      .send({ changedBy: 'Test Operator' })
      .expect(200);

    expect(resume.body.stage).toBe('RECEIVED');
    expect(resume.body.heldFrom).toBeNull();
    expect(resume.body.holdReason).toBeNull();

    expect(
      await prisma.orderHistory.count(),
    ).toBe(2);
  });

  it('rejects resuming an order that is not on hold', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/resume')
      .send({ changedBy: 'Test Operator' })
      .expect(400);
  });

  it('normalizes customer email and hides internal data', async () => {
    await request(app.getHttpServer())
      .post('/api/orders/PT-TEST-1/hold')
      .send({
        changedBy: 'Test Operator',
        reason: 'Internal reason',
      })
      .expect(200);

    const response = await request(app.getHttpServer())
      .post('/api/track')
      .send({
        reference: 'pt-test-1',
        email: 'TEST@Example.com ',
      })
      .expect(200);

    expect(response.body.stage).toBe('ON_HOLD');
    expect(response.body).not.toHaveProperty('holdReason');
    expect(response.body).not.toHaveProperty('history');
    expect(response.body).not.toHaveProperty('heldFrom');
    expect(response.body).not.toHaveProperty('email');
    expect(JSON.stringify(response.body))
      .not.toContain('Internal reason');
    expect(JSON.stringify(response.body))
      .not.toContain('Test Operator');
  });

  it('rejects incorrect customer credentials', async () => {
    await request(app.getHttpServer())
      .post('/api/track')
      .send({
        reference: 'PT-TEST-1',
        email: 'wrong@example.com',
      })
      .expect(404);
  });
});