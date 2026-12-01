export type DealStage = string;

export interface Deal {
  _id: string;
  title: string;
  customerId: string;
  customerName?: string;
  ownerId?: string;
  ownerName?: string;
  stage: DealStage;
  value?: number;
  probability?: number;
  description?: string;
  lostReason?: string;
  sourceLeadId?: string;
  currency?: string;
  expectedCloseDate?: string;
  createdAt: string;
  updatedAt: string;
  customFields?: Record<string, unknown>;
}

export interface CreateDealData {
  title: string;
  customerId: string;
  ownerId?: string;
  stage?: DealStage;
  value?: number;
  probability?: number;
  description?: string;
  currency?: string;
  expectedCloseDate?: string;
  customFields?: Record<string, unknown>;
}

export type UpdateDealData = Partial<CreateDealData>;
