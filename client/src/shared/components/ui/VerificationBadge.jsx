import { DemoBadge } from './DemoBadge';
import { Badge } from './Badge';

import { ShieldCheck, ShieldQuestion } from 'lucide-react';

export function VerificationBadge({ status, date }) {
  if (status === 'verified') return <Badge tone="success" title={date ? `Verified ${date}` : 'Verified'}><ShieldCheck className="h-3 w-3" aria-hidden /> Verified</Badge>;
  if (status === 'demo') return <DemoBadge />;
  return <Badge tone="neutral"><ShieldQuestion className="h-3 w-3" aria-hidden /> Unverified</Badge>;
}
