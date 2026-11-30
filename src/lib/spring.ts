// Spring physics for motion that a finger can start, catch and throw (decision 052).
// Springs use Apple's two parameters: the damping ratio (1 = no overshoot, below 1 = bounce) and the
// response, roughly the seconds it takes to reach the target. A spring has no fixed duration.

export type Spring = { dampingRatio: number; response: number };

// Critically damped: the default for anything the user moves, settles without overshoot.
export const SETTLE: Spring = { dampingRatio: 1, response: 0.35 };

// Where a spring is `t` seconds after it starts `from` the target (a distance, such as -120 px)
// with `velocity` (units per second). Returns the distance from the target and the velocity then.
export function springAt(from: number, velocity: number, t: number, { dampingRatio, response }: Spring): { x: number; v: number } {
  const omega = (2 * Math.PI) / response;
  if (dampingRatio >= 1) {
    // x(t) = (x0 + (v0 + ω·x0)·t)·e^(−ωt)
    const decay = Math.exp(-omega * t);
    const b = velocity + omega * from;
    const x = (from + b * t) * decay;
    const v = (b - omega * (from + b * t)) * decay;
    return { x, v };
  }
  const zeta = dampingRatio;
  const omegaD = omega * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * omega * t);
  const b = (velocity + zeta * omega * from) / omegaD;
  const cos = Math.cos(omegaD * t);
  const sin = Math.sin(omegaD * t);
  const x = decay * (from * cos + b * sin);
  const v = decay * ((b * omegaD - zeta * omega * from) * cos - (from * omegaD + zeta * omega * b) * sin);
  return { x, v };
}

// A spring has settled when it is within half a pixel of the target and nearly still.
export function isSettled({ x, v }: { x: number; v: number }): boolean {
  return Math.abs(x) < 0.5 && Math.abs(v) < 20;
}

// Where a throw at `velocity` (px per second) comes to rest, like scrolling slowing down
// (Apple's projection; 0.998 is the normal scroll deceleration).
export function project(velocity: number, decelerationRate = 0.998): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

// How far an element follows a finger that drags `overshoot` px past an edge: less and less the further it goes,
// so the edge feels soft instead of a wall. `dimension` is the size of the element along the drag.
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  if (dimension <= 0) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}
