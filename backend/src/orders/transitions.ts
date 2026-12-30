import { Stage } from '@prisma/client';

export const NEXT_STAGE: Partial<
  Record<Stage, Stage>
> = {
  RECEIVED: Stage.DOCS_CHECKED,
  DOCS_CHECKED: Stage.SUBMITTED,
  SUBMITTED: Stage.ISSUED,
  ISSUED: Stage.DELIVERED,
};

export const STAGE_LABELS: Record<Stage, string> = {
  RECEIVED: 'Received',
  DOCS_CHECKED: 'Documents checked',
  SUBMITTED: 'Submitted',
  ISSUED: 'Issued',
  DELIVERED: 'Delivered',
  ON_HOLD: 'On hold',
};

export const CUSTOMER_MESSAGES: Record<
  Stage,
  string
> = {
  RECEIVED:
    'We have received your order and will review your documents.',
  DOCS_CHECKED:
    'Your documents have been reviewed and are ready for submission.',
  SUBMITTED:
    'Your application has been submitted and is being processed.',
  ISSUED:
    'Your document has been issued and is being prepared for delivery.',
  DELIVERED:
    'Your document has been delivered.',
  ON_HOLD:
    'Your order is temporarily paused. Please contact our support team for assistance.',
};