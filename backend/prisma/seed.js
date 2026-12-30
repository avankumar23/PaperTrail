const { PrismaClient } = require('@prisma/client');
const orders = require('./orders.json');

const prisma = new PrismaClient();

function parseDate(value) {
  return value
    ? new Date(`${value}T00:00:00.000Z`)
    : null;
}

async function main() {
  for (const order of orders) {
    const data = {
      reference: order.reference,
      customerName: order.customerName,
      email: order.email.trim().toLowerCase(),
      service: order.service,
      receivedOn: parseDate(order.receivedOn),
      stage: order.stage,
      stageSince: parseDate(order.stageSince),
      neededBy: parseDate(order.neededBy),
      heldFrom: order.heldFrom,
      holdReason: order.holdReason,
    };

    await prisma.order.upsert({
      where: {
        reference: order.reference,
      },
      update: {},
      create: data,
    });

    if (
      order.stage === 'ON_HOLD' &&
      !order.holdReason
    ) {
      console.warn(
        `Data warning: ${order.reference} has no hold reason`
      );
    }
  }

  const count = await prisma.order.count();

  console.log(`Database contains ${count} orders`);
  console.log('Seeding completed successfully');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });