import { describe, expect, it } from 'vitest';
import {
  POINTS_PER_WHACK,
  ROUND_SECONDS,
  createState,
  moleCenter,
  popInterval,
  step,
  upTime,
  whack,
} from './game';

describe('whack-a-mole', () => {
  it('starts a full round with every mole down and no score', () => {
    const state = createState();
    expect(state.holes).toHaveLength(9);
    expect(state.holes.every((h) => h.upFor === 0)).toBe(true);
    expect(state.timeLeft).toBe(ROUND_SECONDS);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
  });

  it('pops a mole up from a hole that is down', () => {
    const state = createState();
    step(state, state.untilNextMole, () => 0);
    expect(state.holes[0].upFor).toBeGreaterThan(0);
    expect(state.holes.filter((h) => h.upFor > 0)).toHaveLength(1);
  });

  it('drops a mole back down once its time is up', () => {
    const state = createState();
    state.holes[4].upFor = 0.5;
    state.untilNextMole = 10;
    step(state, 0.6);
    expect(state.holes[4].upFor).toBe(0);
  });

  it('scores a whack on a mole that is up and sends it down', () => {
    const state = createState();
    state.holes[2].upFor = 1;
    const { x, y } = moleCenter(state.holes[2]);
    expect(whack(state, x + 10, y - 10)).toBe(true);
    expect(state.score).toBe(POINTS_PER_WHACK);
    expect(state.holes[2].upFor).toBe(0);
  });

  it('scores nothing for a mole that is down, or a whack that misses', () => {
    const state = createState();
    const { x, y } = moleCenter(state.holes[2]);
    expect(whack(state, x, y)).toBe(false);
    state.holes[2].upFor = 1;
    expect(whack(state, x + 100, y)).toBe(false);
    expect(state.score).toBe(0);
  });

  it('cannot whack the same mole twice', () => {
    const state = createState();
    state.holes[0].upFor = 1;
    const { x, y } = moleCenter(state.holes[0]);
    whack(state, x, y);
    expect(whack(state, x, y)).toBe(false);
    expect(state.score).toBe(POINTS_PER_WHACK);
  });

  it('pops moles up faster, for less time, as the round goes on', () => {
    const early = createState();
    const late = createState();
    late.timeLeft = 2;
    expect(popInterval(late)).toBeLessThan(popInterval(early));
    expect(upTime(late)).toBeLessThan(upTime(early));
  });

  it('ends the round when the time runs out, with every mole down', () => {
    const state = createState();
    state.holes[1].upFor = 5;
    step(state, ROUND_SECONDS + 1);
    expect(state.phase).toBe('over');
    expect(state.timeLeft).toBe(0);
    expect(state.holes.every((h) => h.upFor === 0)).toBe(true);
  });

  it('ignores whacks once the round is over', () => {
    const state = createState();
    state.phase = 'over';
    state.holes[0].upFor = 1;
    const { x, y } = moleCenter(state.holes[0]);
    expect(whack(state, x, y)).toBe(false);
    expect(state.score).toBe(0);
  });
});
