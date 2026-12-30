export type Stage =
  | 'RECEIVED'
  | 'DOCS_CHECKED'
  | 'SUBMITTED'
  | 'ISSUED'
  | 'DELIVERED'
  | 'ON_HOLD'

export type Risk =
  | 'LATE'
  | 'AT_RISK'
  | 'ON_TRACK'
  | 'DELIVERED'

export interface Order {
  id: number
  reference: string
  customerName: string
  email: string
  service: string
  receivedOn: string
  stage: Stage
  stageSince: string
  neededBy: string | null
  heldFrom: Stage | null
  holdReason: string | null
  dueDate: string
  risk: Risk
  stageLabel: string
  nextStage: Stage | null
  dataWarning: string | null
}

export interface Summary {
  today: string
  total: number
  open: number
  late: number
  atRisk: number
  onHold: number
  delivered: number
}

export interface History {
  id: number
  action: string
  fromStage: Stage
  toStage: Stage
  reason: string | null
  changedBy: string
  changedAt: string
}

export interface Priority extends Order {
  rank: number
  effectiveDeadline: string
  reason: string
}

export interface BlockedOrder extends Order {
  reason: string
}

export interface PriorityResult {
  today: string
  actionableCount: number
  priorities: Priority[]
  blocked: BlockedOrder[]
}

export interface TrackingResult {
  reference: string
  service: string
  stage: Stage
  status: string
  message: string
  dueDate: string
  stageSince: string
  lastUpdated: string
}

export const STAGES: Record<Stage, string> = {
  RECEIVED: 'Received',
  DOCS_CHECKED: 'Documents checked',
  SUBMITTED: 'Submitted',
  ISSUED: 'Issued',
  DELIVERED: 'Delivered',
  ON_HOLD: 'On hold',
}

export const SERVICES: Record<string, string> = {
  POLICE_CERT: 'Police certificate',
  APOSTILLE: 'Apostille',
  FINGERPRINT: 'Fingerprinting',
}

export const RISKS: Record<Risk, string> = {
  LATE: 'Late',
  AT_RISK: 'At risk',
  ON_TRACK: 'On track',
  DELIVERED: 'Delivered',
}