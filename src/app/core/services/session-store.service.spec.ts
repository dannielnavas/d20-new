import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { SessionStoreService } from './session-store.service';

describe('SessionStoreService', () => {
  let store: SessionStoreService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(SessionStoreService);
  });

  it('preloads realistic mock tokens including Aelar, Brynn, Lyra, Kaelen and Trasgos', () => {
    const names = store.tokens().map((t) => t.name);
    expect(names).toContain('Aelar');
    expect(names).toContain('Brynn');
    expect(names).toContain('Lyra');
    expect(names).toContain('Kaelen');
    expect(names).toContain('Trasgo 1');
    expect(names).toContain('Trasgo 2');
  });

  it('rolls dice and prepends result to diceHistory', () => {
    const initialCount = store.diceHistory().length;
    const record = store.rollDice({
      dieType: 'd20',
      quantity: 1,
      modifier: 5,
      mode: 'normal',
      secretDmOnly: false,
    });

    expect(store.diceHistory().length).toBe(initialCount + 1);
    expect(record.total).toBe(record.keptRoll + 5);
    expect(record.rolls.length).toBe(1);
  });

  it('advances combat turn and increments round when wrapping', () => {
    const totalTurns = store.combatTurnTokens().length;
    const startRound = store.combatRound();
    for (let i = 0; i < totalTurns; i++) {
      store.nextTurn();
    }
    expect(store.combatRound()).toBe(startRound + 1);
  });

  it('extracts YouTube videoId when updating mapConfig', () => {
    store.updateMapConfig({
      sourceType: 'youtube',
      youtubeUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    });
    expect(store.mapConfig().youtubeVideoId).toBe('jfKfPfyJRdk');
  });
});
