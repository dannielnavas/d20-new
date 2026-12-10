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

  it('starts with only the local participant and all PCs available', () => {
    expect(store.participants().length).toBe(1);
    expect(store.pcTokens().every((t) => t.availability === 'available')).toBe(true);
  });

  it('updates local participant with player name and chosen character', () => {
    store.setUserRole('player');
    store.setPlayerName('Valeria');
    store.claimCharacter('tok-lyra', 'Valeria');
    store.confirmCharacterSelection();

    const local = store.participants().find((p) => p.id === 'local-user');
    expect(local?.playerName).toBe('Valeria');
    expect(local?.characterName).toBe('Lyra');
    expect(local?.role).toBe('player');
  });

  it('rolls initiative automatically and sorts combatOrder descending when starting combat', () => {
    store.startCombatWithInitiative();
    const order = store.combatTurnTokens();
    expect(order.length).toBeGreaterThan(0);
    for (let i = 1; i < order.length; i++) {
      expect((order[i - 1].initiativeRoll ?? 0) >= (order[i].initiativeRoll ?? 0)).toBe(true);
    }
  });

  it('inserts a late-joining character into the sorted initiative order', () => {
    store.startCombatWithInitiative();
    store.setTokenInCombat('tok-lyra', false);
    expect(store.combatOrder()).not.toContain('tok-lyra');

    store.setTokenInCombat('tok-lyra', true);
    expect(store.combatOrder()).toContain('tok-lyra');
    const order = store.combatTurnTokens();
    for (let i = 1; i < order.length; i++) {
      expect((order[i - 1].initiativeRoll ?? 0) >= (order[i].initiativeRoll ?? 0)).toBe(true);
    }
  });

  it('toggles fog of war cells and clears fog', () => {
    store.setFogCell(2, 3, true);
    expect(store.foggedCells().has('2,3')).toBe(true);

    store.clearAllFog();
    expect(store.foggedCells().size).toBe(0);
  });

  it('toggles conditions on a token and exports/imports campaign JSON', () => {
    store.toggleTokenCondition('tok-brynn', 'Haste');
    expect(store.tokens().find((t) => t.id === 'tok-brynn')?.conditions).toContain('Haste');

    const json = store.exportCampaignJson();
    store.toggleTokenCondition('tok-brynn', 'Haste');
    expect(store.tokens().find((t) => t.id === 'tok-brynn')?.conditions).not.toContain('Haste');

    expect(store.importCampaignJson(json)).toBe(true);
    expect(store.tokens().find((t) => t.id === 'tok-brynn')?.conditions).toContain('Haste');
  });
});
