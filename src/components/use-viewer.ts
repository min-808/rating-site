'use client';

import { useEffect, useState } from 'react';
import { fetchMe } from './me';
import { AUTH_EVENT } from './AccountButton';

/**
 * Who's looking at a profile, worked out in the browser: is it the profile's owner, and who
 * are they signed in as. The profile page itself is the same saved copy for everyone (so it
 * isn't rebuilt on every visit), and the owner's edit buttons switch on here once this knows.
 *
 * Every component on the page asks at the same moment, and fetchMe shares one request between
 * them and the header's account button. Until it answers, `ready` is false and nobody is the
 * owner, so an edit button can appear a moment after the page does, never the other way round.
 * Signing in or out on the page (a finished claim, the account menu) fires AUTH_EVENT, and it
 * asks again.
 */
export type Viewer = { ready: boolean; isOwner: boolean; signedInAs: string | null };

const UNKNOWN: Viewer = { ready: false, isOwner: false, signedInAs: null };

export function useViewer(profileWebId: number | null | undefined, enabled = true): Viewer {
  const [viewer, setViewer] = useState<Viewer>(UNKNOWN);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const check = () => fetchMe()
      .then((me) => {
        if (!live) return;
        setViewer(me.signedIn
          ? { ready: true, isOwner: profileWebId != null && me.webId === profileWebId, signedInAs: me.username }
          : { ready: true, isOwner: false, signedInAs: null });
      })
      // can't tell: treat them as signed out, the way the page looked before it knew
      .catch(() => { if (live) setViewer({ ready: true, isOwner: false, signedInAs: null }); });
    check();
    window.addEventListener(AUTH_EVENT, check);
    return () => { live = false; window.removeEventListener(AUTH_EVENT, check); };
  }, [profileWebId, enabled]);

  return viewer;
}
