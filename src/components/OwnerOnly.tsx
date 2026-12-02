'use client';

import type { ReactNode } from 'react';
import { useViewer } from './use-viewer';

/**
 * Shows its children only to the profile's owner, worked out in the browser (use-viewer.ts),
 * since the profile page is the same saved copy for everyone. The children are built on the
 * server like the rest of the page, so only put things here that come from the profile's
 * public data (the comfort level comes from their rating and best 50): it's tidiness, not a secret.
 */
export default function OwnerOnly({ ownerWebId, children }: { ownerWebId: number; children: ReactNode }) {
  return useViewer(ownerWebId).isOwner ? <>{children}</> : null;
}
