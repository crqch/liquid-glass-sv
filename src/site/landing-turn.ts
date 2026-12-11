import type { SweepFrom } from '../lib/index'

/**
 * The landing page's turn: what its slide ends in. It is the kit's `sweepPage`, with what this
 * page brings of its own: a ring that opens from where the slide ended, in the kit's own palette
 * (`colors: null`), a colour left on the edges of the screen that goes sooner, and the slide
 * itself going in with the page once it has ended (`sink`): its track, its label and its thumb.
 * Everything not written here is the kit's own (`SWEEP`).
 */
export const LANDING_TURN = {
  from: 'center' as SweepFrom,
  colors: null as readonly string[] | null,
  // A quicker turn than the kit's own (SWEEP.gather 1500, snap 700, run 1700): the slide has
  // already leaned the page in, so the rest of the way and the ripple need not take as long.
  tune: {
    edge: 30,
    tones: 0.15,
    linger: 0.3,
    sink: 1,
    gather: 1000,
    beat: 220,
    snap: 500,
    run: 1400,
    release: 1000,
    rippleRun: 750,
  },
}
