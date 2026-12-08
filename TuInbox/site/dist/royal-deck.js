// Interactive 3D Royal Deck ("The Royal Deck — 6 Realistic Tabletop Games"), 3D Destiny Dice & Monte Carlo Blackjack 21.
// Pure GPU-composited 3D CSS + SVG + Procedural Foley Audio, zero network requests on load, zero extra canvas elements.
import {
  openRoyalGameModal,
  closeRoyalArcade,
  updateModalHtml,
  renderArcadeTabs,
  renderCardMini,
  renderSpeakerSvg,
  renderTrophyIconSvg,
  renderRealPlayingCard,
  playArcadeTone,
  isArcadeMuted,
  toggleArcadeMute,
  recordRoyalSeal,
  getRoyalSealsSummary,
  triggerVictoryBurst
} from './royal-games.js?v=3d66';
import { renderStageBanner } from './royal-game-art.js?v=3d66';
import { copyChallengeLink } from './royal-mind-games.js?v=3d66';

const CROUPIER_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#14532d"/><path d="M6 48c0-10 8-14 18-14s18 4 18 14z" fill="#111827"/><path d="M19 35l5 8 5-8z" fill="#f8fafc"/><path d="M20 38l4 3 4-3-4-2z" fill="#dc2626"/><rect x="20" y="29" width="8" height="7" rx="2" fill="#f3c9a0"/><ellipse cx="24" cy="23" rx="10" ry="11.5" fill="#f3c9a0"/><path d="M13 20c0-8 5-12 11-12s11 4 11 12c-3-3-7-4-11-4s-8 1-11 4z" fill="#1f2937"/><rect x="14" y="8" width="20" height="5" rx="2" fill="#dc2626"/><circle cx="20" cy="24" r="1.4" fill="#1c1306"/><circle cx="28" cy="24" r="1.4" fill="#1c1306"/><path d="M17 29c2 3 5 4 7 4s5-1 7-4c-3 1-5 1-7 1s-4 0-7-1z" fill="#1f2937"/></svg>';

function potChips(v) {
  const tier = v >= 100 ? 'gold' : v >= 50 ? 'red' : v >= 25 ? 'green' : 'blue';
  const n = Math.max(2, Math.min(7, Math.ceil(v / 15)));
  return `<span class="chip-pot" title="Phỉnh đang cược"><span class="pot-stack">${Array.from({ length: n }, (_, i) => `<i class="pot-chip ${tier}" style="--pi:${i}"></i>`).join('')}</span><b>${v}</b></span>`;
}

const DESTINY_GAMES = ['king', 'ace', 'mind', 'detective', 'riddle', 'legend'];

// Isometric 3D showcase angles [degX, degY] that present each rolled face (1..6) 93% front-and-center while keeping 3D cube bevels visible
const CUBE_FACE_ANGLES = {
  1: [-15, 16],
  2: [-15, -74],
  3: [-105, 15],
  4: [75, 15],
  5: [-15, 106],
  6: [-15, 196]
};

export function initRoyalDeck() {
  if (typeof document === 'undefined') return;
  const stage = document.querySelector('#royal-deck-stage');
  if (!stage || stage.dataset.bound === '1') return;
  stage.dataset.bound = '1';

  const finePointer = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;
  const lowMotion = () => document.body.classList.contains('motion-low') || document.body.classList.contains('motion-paused');

  // 1) Interactive 3D Pointer Tilt + Specular Glint on Royal Cards
  const cards = [...stage.querySelectorAll('.rdeck-card')];
  const resetCardTilt = c => {
    c.style.setProperty('--crx', '0deg');
    c.style.setProperty('--cry', '0deg');
  };
  if (finePointer) {
    cards.forEach(card => {
      let rect = null;
      card.addEventListener('pointerenter', () => {
        if (!lowMotion() && !card.classList.contains('is-flipped')) rect = card.getBoundingClientRect();
      }, { passive: true });
      card.addEventListener('pointermove', e => {
        if (lowMotion() || !rect || card.classList.contains('is-flipped')) return;
        const px = (e.clientX - rect.left) / Math.max(1, rect.width);
        const py = (e.clientY - rect.top) / Math.max(1, rect.height);
        const rx = ((0.5 - py) * 18).toFixed(2);
        const ry = ((px - 0.5) * 22).toFixed(2);
        card.style.setProperty('--crx', rx + 'deg');
        card.style.setProperty('--cry', ry + 'deg');
        card.style.setProperty('--gx', Math.round(px * 100) + '%');
        card.style.setProperty('--gy', Math.round(py * 100) + '%');
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        rect = null;
        resetCardTilt(card);
      }, { passive: true });
    });
  }

  let rollCount = 0;
  let rollTimer = 0;
  let scanTimer = 0;
  const clearDestinyHighlights = () => {
    cards.forEach(c => c.classList.remove('is-destiny-scan', 'is-destiny-target'));
  };
  const cancelPendingRoll = () => {
    if (rollTimer) { clearTimeout(rollTimer); rollTimer = 0; }
    if (scanTimer) { clearInterval(scanTimer); scanTimer = 0; }
    clearDestinyHighlights();
  };

  // Silently sync conquered gold seal glow on cards without mounting any Ấn Chương pill on the homepage stage
  const syncDeckSeals = () => {
    const sum = getRoyalSealsSummary();
    const unlockedSet = new Set(sum.items.filter(i => i.unlocked).map(i => i.id));
    cards.forEach((c, idx) => {
      const gid = DESTINY_GAMES[idx];
      c.classList.toggle('is-conquered', unlockedSet.has(gid));
    });
  };
  syncDeckSeals();
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('tuspace:seals-updated', syncDeckSeals);
  }

  // 2) Card Flip & Game Launchers
  stage.addEventListener('click', e => {
    const deckGameBtn = e.target.closest('[data-open-deck-game]');
    if (deckGameBtn) {
      e.preventDefault();
      e.stopPropagation();
      cancelPendingRoll();
      playArcadeTone('card');
      openRoyalGameModal(deckGameBtn.dataset.openDeckGame, openJokerDuelModal);
      return;
    }

    const gameBtn = e.target.closest('[data-open-joker-game]');
    if (gameBtn) {
      e.preventDefault();
      e.stopPropagation();
      cancelPendingRoll();
      playArcadeTone('card');
      closeRoyalArcade();
      openJokerDuelModal();
      return;
    }

    const ctaLink = e.target.closest('.rdeck-cta');
    if (ctaLink) {
      e.stopPropagation();
      return;
    }

    const rollBtn = e.target.closest('[data-roll-destiny]');
    if (rollBtn) {
      rollDestinyDie();
      return;
    }

    const flipAllBtn = e.target.closest('[data-flip-all-cards]');
    if (flipAllBtn) {
      const anyUnflipped = cards.some(c => !c.classList.contains('is-flipped'));
      cards.forEach((c, idx) => {
        setTimeout(() => {
          playArcadeTone('card');
          resetCardTilt(c);
          c.classList.toggle('is-flipped', anyUnflipped);
        }, idx * 55);
      });
      return;
    }

    const card = e.target.closest('.rdeck-card');
    if (card) {
      playArcadeTone('card');
      if (card.classList.contains('is-flipped') && !e.target.closest('[data-flip-back-only]')) {
        const gameTarget = card.querySelector('[data-open-deck-game]')?.dataset.openDeckGame;
        if (gameTarget) {
          cancelPendingRoll();
          openRoyalGameModal(gameTarget, openJokerDuelModal);
          return;
        }
      }
      resetCardTilt(card);
      card.classList.toggle('is-flipped');
    }
  });

  cards.forEach(card => {
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('a,button')) return;
        e.preventDefault();
        playArcadeTone('card');
        resetCardTilt(card);
        card.classList.toggle('is-flipped');
      }
    });
  });

  // 3) Pure 3D Parabolic Toss + Multi-Axis Tumble Destiny Dice with Synchronized Bounce Audio
  function rollDestinyDie() {
    const cube = document.querySelector('#destiny-cube');
    const rig = document.querySelector('#destiny-toss-rig');
    const shadow = document.querySelector('#destiny-shadow');
    const wave = document.querySelector('#destiny-shockwave');
    if (!cube) return;

    playArcadeTone('dice');
    const face = Math.floor(Math.random() * 6) + 1;
    rollCount++;
    const [baseX, baseY] = CUBE_FACE_ANGLES[face];
    const spinX = baseX + rollCount * 1080;
    const spinY = baseY + rollCount * 1440;
    const spinZ = rollCount * 360;

    if (!cube.classList.contains('has-rolled')) {
      cube.style.transform = 'rotateX(-24deg) rotateY(32deg) rotateZ(0deg)';
      cube.classList.add('has-rolled');
      void cube.offsetWidth;
    }

    if (rig) {
      rig.classList.remove('is-tossing');
      shadow?.classList.remove('is-tossing');
      wave?.classList.remove('is-tossing');
      rig.style.setProperty('--toss-x', ((Math.random() - 0.5) * 34).toFixed(1) + 'px');
      void rig.offsetWidth;
      rig.classList.add('is-tossing');
      shadow?.classList.add('is-tossing');
      wave?.classList.add('is-tossing');
    }

    cube.style.transform = `rotateX(${spinX}deg) rotateY(${spinY}deg) rotateZ(${spinZ}deg)`;

    const pickIdx = Math.max(0, Math.min(DESTINY_GAMES.length - 1, face - 1));
    const chosenGame = DESTINY_GAMES[pickIdx];
    cancelPendingRoll();
    if (cards.length) {
      let step = 0;
      const totalSteps = 6 + pickIdx;
      scanTimer = setInterval(() => {
        const cur = step % cards.length;
        cards.forEach((c, idx) => c.classList.toggle('is-destiny-scan', idx === cur));
        step++;
        if (step > totalSteps) {
          clearInterval(scanTimer);
          scanTimer = 0;
          cards.forEach((c, idx) => {
            c.classList.remove('is-destiny-scan');
            c.classList.toggle('is-destiny-target', idx === pickIdx);
          });
        }
      }, 95);
    }
    rollTimer = setTimeout(() => {
      if (scanTimer) { clearInterval(scanTimer); scanTimer = 0; }
      if (cards[pickIdx]) {
        cards.forEach((c, idx) => {
          resetCardTilt(c);
          c.classList.remove('is-destiny-scan');
          c.classList.toggle('is-destiny-target', idx === pickIdx);
          c.classList.toggle('is-flipped', idx === pickIdx);
        });
      }
      if (chosenGame === 'ace') {
        closeRoyalArcade();
        openJokerDuelModal();
      } else {
        openRoyalGameModal(chosenGame, openJokerDuelModal);
      }
    }, 1480);
  }

  // 4) Auto-open Challenge Duel Link (?duel=mind-120, etc.) when shared via Zalo / Messenger
  try {
    const duelParam = new URLSearchParams(location.search).get('duel') || '';
    const m = duelParam.match(/^(king|ace|mind|detective|riddle|legend)-(\d+)$/i);
    if (m) {
      const duelGame = m[1].toLowerCase();
      const duelScore = Number(m[2]) || 60;
      const idx = DESTINY_GAMES.indexOf(duelGame);
      setTimeout(() => {
        if (idx >= 0 && cards[idx]) {
          resetCardTilt(cards[idx]);
          cards[idx].classList.add('is-flipped');
        }
        openRoyalGameModal(duelGame, openJokerDuelModal, duelScore);
      }, 380);
    }
  } catch {}
}

// ============================================================================
// ★ JOKER 21 — AUTHENTIC MONTE CARLO CASINO BLACKJACK TABLE
// ============================================================================
function createDeck() {
  const suits = [
    ['♠', 'spade', false],
    ['♥', 'heart', true],
    ['♦', 'diamond', true],
    ['♣', 'club', false]
  ];
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const deck = [];
  for (const [sym, key, red] of suits) {
    for (const r of ranks) deck.push({ rank: r, sym, key, red });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function handScore(hand) {
  let total = 0, aces = 0;
  for (const c of hand) {
    if (c.rank === 'A') { total += 11; aces++; }
    else if (['K', 'Q', 'J'].includes(c.rank)) total += 10;
    else total += Number(c.rank);
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

let dealerTimer = 0;

export function openJokerDuelModal(duelTarget = 0) {
  if (dealerTimer) { clearTimeout(dealerTimer); dealerTimer = 0; }
  let modal = document.getElementById('joker-duel-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'joker-duel-modal';
    modal.className = 'jduel-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Joker 21');
    document.body.append(modal);
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.classList.contains('open')) {
          if (dealerTimer) { clearTimeout(dealerTimer); dealerTimer = 0; }
          modal.classList.remove('open');
        }
      });
    }
  }

  let deck = [], player = [], dealer = [];
  let finished = false, dealerDrawing = false, holeRevealed = false;
  let wins = 0, rounds = 0, chips = 200, bet = 25, activeBet = 25;
  let freshTarget = ''; // 'init' | 'player' | 'dealer' | ''
  let statusMsg = '';
  let highlightWin = false;
  let acted = false;
  let firstPaint = true;

  try {
    const saved = JSON.parse(localStorage.getItem('tuspace-joker21-score') || 'null');
    if (saved && Number.isInteger(saved.wins) && Number.isInteger(saved.rounds)) {
      wins = saved.wins;
      rounds = saved.rounds;
      if (Number.isInteger(saved.chips) && saved.chips > 0) chips = saved.chips;
    }
  } catch {}

  const saveScore = () => {
    try { localStorage.setItem('tuspace-joker21-score', JSON.stringify({ wins, rounds, chips })); } catch {}
  };

  function startRound() {
    if (dealerTimer) { clearTimeout(dealerTimer); dealerTimer = 0; }
    if (chips <= 0) chips = 200;
    if (bet > chips) bet = Math.min(chips, 25);
    activeBet = bet;
    acted = false;
    if (deck.length < 14) deck = createDeck();
    player = [deck.pop(), deck.pop()];
    dealer = [deck.pop(), deck.pop()];
    finished = false;
    dealerDrawing = false;
    holeRevealed = false;
    highlightWin = false;
    freshTarget = 'init';
    statusMsg = `Cược ${activeBet} Phỉnh — Chọn Rút bài, Dừng hoặc Nhân đôi!`;
    playArcadeTone('card');

    if (player.length === 2 && player[0].rank === 'A' && player[1].rank === 'A') {
      holeRevealed = true;
      finished = true;
      rounds++;
      wins++;
      const bonus = activeBet * 2;
      chips += bonus;
      highlightWin = true;
      recordRoyalSeal('ace');
      statusMsg = `XÌ BÀNG ĐÔI ÁT (A+A)! Thắng tuyệt đối ×2 (+${bonus} Phỉnh)!`;
      setTimeout(() => playArcadeTone('win'), 90);
      saveScore();
      paint();
      triggerVictoryBurst(modal);
      return;
    } else if (handScore(player) === 21) {
      holeRevealed = true;
      finished = true;
      rounds++;
      const d = handScore(dealer);
      if (d === 21) {
        statusMsg = 'Cùng đạt Xì Dách 21 ngay từ đầu — Hòa phỉnh!';
      } else {
        wins++;
        const bonus = Math.round(activeBet * 1.5);
        chips += bonus;
        highlightWin = true;
        recordRoyalSeal('ace');
        statusMsg = `XÌ DÁCH 21 TỰ NHIÊN! Thưởng 3:2 (+${bonus} Phỉnh)!`;
        setTimeout(() => playArcadeTone('win'), 90);
        saveScore();
        paint();
        triggerVictoryBurst(modal);
        return;
      }
      saveScore();
    } else if (duelTarget > 0 && rounds === 0) {
      statusMsg = `Thách đấu Sòng Bài: Hãy nâng tổng Phỉnh vượt mốc ${duelTarget}!`;
    }
    paint();
  }

  function hit() {
    if (finished || dealerDrawing) return;
    acted = true;
    player.push(deck.pop());
    freshTarget = 'player';
    playArcadeTone('card');
    const pScore = handScore(player);
    if (pScore > 21) {
      holeRevealed = true;
      finished = true;
      rounds++;
      chips = Math.max(0, chips - activeBet);
      saveScore();
      statusMsg = `Quá 21 điểm (${pScore}) — Quắc bài (-${activeBet} Phỉnh)!`;
      setTimeout(() => playArcadeTone('lose'), 70);
      paint();
    } else if (player.length >= 5) {
      holeRevealed = true;
      finished = true;
      rounds++;
      wins++;
      const bonus = activeBet * 2;
      chips += bonus;
      highlightWin = true;
      recordRoyalSeal('ace');
      saveScore();
      statusMsg = `NGŨ LINH 5 LÁ (${pScore} điểm ≤ 21)! Thưởng ×2 (+${bonus} Phỉnh)!`;
      setTimeout(() => playArcadeTone('win'), 80);
      paint();
      triggerVictoryBurst(modal);
    } else if (pScore === 21) {
      stand();
    } else {
      statusMsg = `Bài của bạn: ${pScore} điểm (${player.length}/5 lá) — Rút tiếp săn Ngũ Linh hay Dừng?`;
      paint();
    }
  }

  function doubleDown() {
    if (finished || dealerDrawing || player.length !== 2 || chips < activeBet * 2) return;
    acted = true;
    activeBet *= 2;
    playArcadeTone('chip');
    player.push(deck.pop());
    freshTarget = 'player';
    setTimeout(() => playArcadeTone('card'), 60);
    const pScore = handScore(player);
    if (pScore > 21) {
      holeRevealed = true;
      finished = true;
      rounds++;
      chips = Math.max(0, chips - activeBet);
      saveScore();
      statusMsg = `Nhân đôi (${activeBet}) nhưng quá 21 điểm (${pScore})!`;
      setTimeout(() => playArcadeTone('lose'), 90);
      paint();
    } else {
      stand();
    }
  }

  function settleDealerOutcome() {
    dealerDrawing = false;
    finished = true;
    rounds++;
    const p = handScore(player), d = handScore(dealer);
    const dealerNatural21 = d === 21 && dealer.length === 2;
    if (d > 21) {
      wins++;
      chips += activeBet;
      highlightWin = true;
      recordRoyalSeal('ace');
      statusMsg = `Nhà cái quắc (${d} điểm) — Bạn thắng +${activeBet} Phỉnh!`;
      playArcadeTone('win');
    } else if (p > d) {
      wins++;
      chips += activeBet;
      highlightWin = true;
      recordRoyalSeal('ace');
      statusMsg = `Bạn thắng áp đảo (${p} – ${d}) · Nhận +${activeBet} Phỉnh!`;
      playArcadeTone('win');
    } else if (p === d && dealerNatural21 && player.length > 2) {
      chips = Math.max(0, chips - activeBet);
      statusMsg = `Nhà cái có Xì Dách 21 tự nhiên (2 lá) thắng 21 nhiều lá · Trừ ${activeBet} Phỉnh`;
      playArcadeTone('lose');
    } else if (p === d) {
      statusMsg = `Hòa điểm (${p} – ${d}) · Hoàn lại phỉnh cược!`;
      playArcadeTone('chip');
    } else {
      chips = Math.max(0, chips - activeBet);
      statusMsg = `Nhà cái thắng (${d} – ${p}) · Trừ ${activeBet} Phỉnh`;
      playArcadeTone('lose');
    }
    saveScore();
    paint();
    if (highlightWin) triggerVictoryBurst(modal);
  }

  function stepDealerDraw() {
    if (!modal.classList.contains('open')) return;
    if (handScore(dealer) < 17) {
      dealer.push(deck.pop());
      freshTarget = 'dealer';
      playArcadeTone('card');
      statusMsg = `Nhà cái rút thêm bài (${handScore(dealer)} điểm)...`;
      paint();
      dealerTimer = setTimeout(stepDealerDraw, 320);
    } else {
      settleDealerOutcome();
    }
  }

  function stand() {
    if (finished || dealerDrawing) return;
    acted = true;
    holeRevealed = true;
    freshTarget = 'hole';
    playArcadeTone('card');
    if (handScore(dealer) < 17) {
      dealerDrawing = true;
      statusMsg = `Nhà cái lật bài (${handScore(dealer)} điểm) — Đang rút tới 17...`;
      paint();
      dealerTimer = setTimeout(stepDealerDraw, 320);
    } else {
      settleDealerOutcome();
    }
  }

  function renderFannedHand(hand, isDealer) {
    const mid = (hand.length - 1) / 2;
    return hand.map((c, idx) => {
      const hidden = isDealer && !holeRevealed && idx === 1;
      const tilt = ((idx - mid) * 3.2).toFixed(1);
      const isFresh = freshTarget === 'init' ||
        (isDealer && freshTarget === 'dealer' && idx === hand.length - 1) ||
        (isDealer && freshTarget === 'hole' && idx === 1) ||
        (!isDealer && freshTarget === 'player' && idx === hand.length - 1);
      return renderRealPlayingCard(c, {
        hidden,
        size: 'md',
        dealIdx: freshTarget === 'init' ? idx : 0,
        tiltDeg: Number(tilt),
        extraCls: `fan-card ${isFresh ? 'deal-slide' : ''}`
      });
    }).join('');
  }

  function paint() {
    const pScore = handScore(player);
    const dScore = holeRevealed ? handScore(dealer) : `${handScore([dealer[0]])} + ?`;
    const canDouble = !finished && !dealerDrawing && player.length === 2 && chips >= activeBet * 2;

    updateModalHtml(modal, `
      <div class="jduel-box rgame-box glass">
        ${renderArcadeTabs('ace')}
        <div class="jduel-head">
          <div class="rgame-head-brand">
            ${renderCardMini('ace')}
            <div>
              <span class="jduel-badge">Lá bài II · Bàn bài hoàng gia</span>
              <h3>Xì Dách 21 &amp; Ngũ Linh</h3>
            </div>
          </div>
          <div class="rgame-head-right">
            <span class="jduel-streak">Phỉnh: <b>${chips}</b> · Thắng <b>${wins}</b>/${rounds}</span>
            <button type="button" class="jduel-close rgame-trophy-btn" data-jduel-trophies title="Ấn Chương Hoàng Gia" aria-label="Ấn Chương Hoàng Gia">${renderTrophyIconSvg()}</button>
            <button type="button" class="jduel-close" data-jduel-mute aria-label="Bật tắt âm thanh">${renderSpeakerSvg(isArcadeMuted())}</button>
            <button type="button" class="jduel-close" data-jduel-close aria-label="Đóng">×</button>
          </div>
        </div>
        ${renderStageBanner('ace', 'Sòng bài Monte Carlo')}
        <div class="rg-subbar">
          <div class="rg-pills">
            <button type="button" class="rg-pill active">Xì Dách 21 &amp; Ngũ Linh</button>
            <button type="button" class="rg-pill" data-rgame-switch="baucua">Bầu Cua Hoàng Gia</button>
            <button type="button" class="rg-pill" data-rgame-switch="hilo">Cao Hay Thấp 52 Lá</button>
          </div>
        </div>

        <div class="casino-felt-table jduel-table">
          <div class="felt-arc-motto" aria-hidden="true">BLACKJACK PAYS 3 TO 2 ✦ DEALER STANDS ON ALL 17</div>
          <div class="jduel-top-row">
            <div class="jduel-zone">
              <div class="jduel-label"><span class="croupier-badge">${CROUPIER_SVG}<em>NHÀ CÁI · TÚ AI</em></span> <span>Điểm: <b>${dScore}</b></span></div>
              <div class="jduel-hand fanned">${renderFannedHand(dealer, true)}</div>
            </div>
            <div class="jduel-shoe-corner" title="Hộp chia bài (${deck.length} lá)">
              <div class="card-shoe-stack sm">${renderRealPlayingCard(null, { hidden: true, size: 'sm' })}</div>
              <small>${deck.length} lá</small>
            </div>
          </div>

          <div class="jduel-status ${highlightWin ? 'is-highlight' : ''}">${statusMsg}</div>
          <div class="felt-pot-row">${potChips(activeBet)}</div>

          <div class="jduel-zone player-zone">
            <div class="jduel-label">TAY BÀI CỦA BẠN (CƯỢC ${activeBet}) <span>Điểm: <b>${pScore}</b></span></div>
            <div class="jduel-hand fanned">${renderFannedHand(player, false)}</div>
          </div>
        </div>

        ${(finished || (!acted && !dealerDrawing)) ? `
          <div class="hilo-bets" role="group" aria-label="Chọn phỉnh cược">
            ${[[10, 'blue'], [25, 'green'], [50, 'red'], [100, 'gold']].filter(([v]) => chips <= 0 || v <= chips || v === 10).map(([v, col]) =>
              `<button type="button" class="casino-chip ${col} ${(bet === v || (chips > 0 && chips < 10 && v === 10)) ? 'active' : ''}" data-jduel-bet="${v}"><span>${chips > 0 ? Math.min(chips, v) : v}</span></button>`
            ).join('')}
          </div>
        ` : ''}

        <div class="jduel-actions">
          ${!finished ? `
            <button type="button" class="btn main" data-jduel-hit ${dealerDrawing ? 'disabled' : ''}>Rút bài</button>
            <button type="button" class="btn" data-jduel-stand ${dealerDrawing ? 'disabled' : ''}>Dừng bài</button>
            ${canDouble ? `<button type="button" class="btn jduel-double-btn" data-jduel-double>Nhân đôi (${activeBet * 2})</button>` : ''}
            <button type="button" class="btn" data-jduel-odds ${dealerDrawing ? 'disabled' : ''}>Tính xác suất</button>
          ` : `
            <button type="button" class="btn main" data-jduel-new>${chips <= 0 ? 'Cấp lại 200 Phỉnh · Chia bài' : `Chia ván mới (Cược ${Math.min(chips, bet)})`}</button>
            <button type="button" class="btn" data-jduel-duel>Thách đấu bạn bè</button>
          `}
        </div>
      </div>
    `, firstPaint);
    firstPaint = false;
    freshTarget = '';
  }

  modal.onclick = async e => {
    if (e.target.closest('[data-jduel-trophies]')) {
      if (dealerTimer) { clearTimeout(dealerTimer); dealerTimer = 0; }
      modal.classList.remove('open');
      playArcadeTone('sparkle');
      openRoyalGameModal('trophies', openJokerDuelModal);
      return;
    }
    const sw = e.target.closest('[data-rgame-switch]');
    if (sw && sw.dataset.rgameSwitch !== 'ace') {
      if (dealerTimer) { clearTimeout(dealerTimer); dealerTimer = 0; }
      modal.classList.remove('open');
      playArcadeTone('card');
      openRoyalGameModal(sw.dataset.rgameSwitch, openJokerDuelModal);
      return;
    }
    if (e.target.closest('[data-jduel-odds]')) {
      const safe = deck.filter(c => handScore([...player, c]) <= 21).length;
      const pct = Math.round((safe / Math.max(1, deck.length)) * 100);
      statusMsg = `Xác suất an toàn nếu rút thêm: ${pct}% không quắc (${pct >= 52 ? 'Nên cân nhắc Rút' : 'Nên Dừng an toàn'})!`;
      playArcadeTone('chip');
      paint();
      return;
    }
    if (e.target.closest('[data-jduel-duel]')) {
      await copyChallengeLink('ace', Math.max(chips, 250), 'THE ACE · Xì Dách 21');
      statusMsg = 'Đã sao chép Link Thách Đấu Phỉnh gửi bạn bè qua Zalo / Messenger!';
      playArcadeTone('chip');
      paint();
      return;
    }
    const muteBtn = e.target.closest('[data-jduel-mute]');
    if (muteBtn) {
      muteBtn.innerHTML = renderSpeakerSvg(toggleArcadeMute());
      return;
    }
    const betBtn = e.target.closest('[data-jduel-bet]');
    if (betBtn) {
      bet = Number(betBtn.dataset.jduelBet) || 25;
      if (!finished && !acted) {
        activeBet = Math.max(1, Math.min(bet, chips));
        statusMsg = `Đã đổi cược thành ${activeBet} Phỉnh — Chọn Rút bài, Dừng hoặc Nhân đôi!`;
      }
      playArcadeTone('chip');
      paint();
      return;
    }
    if (e.target === modal || e.target.closest('[data-jduel-close]')) {
      if (dealerTimer) { clearTimeout(dealerTimer); dealerTimer = 0; }
      modal.classList.remove('open');
      return;
    }
    if (e.target.closest('[data-jduel-hit]')) hit();
    if (e.target.closest('[data-jduel-stand]')) stand();
    if (e.target.closest('[data-jduel-double]')) doubleDown();
    if (e.target.closest('[data-jduel-new]')) startRound();
  };

  modal.classList.add('open');
  deck = createDeck();
  startRound();
}

initRoyalDeck();
