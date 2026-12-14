export interface Stall {
  id: string;
  slug: string;
  name: string;
  pin_code: string;
}

export interface Participant {
  id: string;
  name: string;
  phone_last4: string;
  qr_code: string;
  total_score: number;
  created_at: string;
}

export interface ScoreLog {
  id: string;
  participant_id: string;
  stall_id: string;
  points: number;
  created_at: string;
  participants?: Pick<Participant, 'name' | 'phone_last4'>;
  stalls?: Pick<Stall, 'name'>;
}