// ===== ATITHI DATA CONTRACTS & UTILITIES =====
// In Stage 3B, all business records and authentication state have been
// migrated to the authenticated Express + Mongoose REST API (see src/api/*).
// LocalStorage mock state and BroadcastChannel data stores are deprecated.

export interface Flat {
  id: string;
  block: string;
  number: string;
  created_at?: string;
}

export interface Account {
  id: string;
  role: 'admin' | 'resident' | 'guard';
  username: string;
  name: string;
  phone: string;
  flat_id: string | null;
  active: boolean;
  created_at?: string;
}

export interface Pass {
  id: string;
  flat_id: string;
  pin?: string;
  visitor_name: string;
  category: string;
  status: 'active' | 'used' | 'expired' | 'revoked';
  created_at: string;
  expires_at: string;
}

export interface EntryLog {
  id: string;
  flat_id?: string;
  visitor_name: string;
  category: string;
  entered_at: string;
}

export interface SosAlert {
  id: string;
  flat_id: string;
  message: string;
  status: 'active' | 'acknowledged';
  created_at: string;
}

export interface RecurringPass {
  id: string;
  flat_id: string;
  visitor_name: string;
  category: string;
  active: boolean;
  created_at: string;
}

// Allowed visitor purpose categories
export const CATEGORIES = [
  'Food Delivery',
  'Courier',
  'Guest',
  'Plumber/Maintenance',
  'Other',
] as const;

// Daily recurring staff categories
export const RECURRING_CATEGORIES = [
  'Maid',
  'Milkman',
  'Driver',
  'Cook',
  'Newspaper',
  'Other',
] as const;

export function formatFlat(flat: { block: string; number: string }): string {
  return `Flat ${flat.number}, Block ${flat.block}`;
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
