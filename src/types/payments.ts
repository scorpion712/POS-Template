export interface BusinessPaymentRecord {
  id: string;
  amount: string;
  currency: string;
  plan_name: string | null;
  period_end: string | null;
  method: string | null;
  reference: string | null;
  paid_at: string;
  recorded_by_id: string | null;
  notes: string | null;
}

export interface RegisterPaymentInput {
  amount: string;
  plan_name: string;
  end_date: string;
}
