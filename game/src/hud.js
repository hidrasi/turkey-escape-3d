// Gobble Escape — the HUD and the menus, all plain DOM over the 3D view:
// score, distance, stage, hearts, stamina, the farmer gap meter, banners,
// the title screen and the caught / escaped end screens.
export class Hud {
  constructor() {
    this.scoreEl = document.getElementById('hud-score');
    this.distanceEl = document.getElementById('hud-distance');
    this.stageEl = document.getElementById('hud-stage');
    this.heartsEl = document.getElementById('hud-hearts');
    this.staminaFill = document.getElementById('stamina-fill');
    this.gapFill = document.getElementById('gap-fill');
    this.gapLabel = document.getElementById('gap-label');
    this.bannerEl = document.getElementById('banner');
    this.hudEl = document.getElementById('hud');
    this.titleEl = document.getElementById('title-screen');
    this.endEl = document.getElementById('end-screen');
    this.endTitle = document.getElementById('end-title');
    this.endText = document.getElementById('end-text');
    this.endScore = document.getElementById('end-score');
    this.vignette = document.getElementById('danger-vignette');
    this.bannerTimer = null;
  }

  update(state) {
    this.scoreEl.textContent = `Score ${state.score}`;
    this.distanceEl.textContent = `${Math.floor(state.distance)} m`;
    this.stageEl.textContent = `${state.stageName}  •  ${Math.floor(state.stageProgress * 100)}%`;
    this.heartsEl.textContent = '♥'.repeat(state.hearts) + '♡'.repeat(Math.max(0, 3 - state.hearts));
    this.staminaFill.style.width = `${Math.round(state.stamina)}%`;
    const gapFraction = Math.max(0, Math.min(1, state.gap / 22));
    this.gapFill.style.width = `${Math.round(gapFraction * 100)}%`;
    this.gapLabel.textContent = state.gap <= 5 ? 'HE IS RIGHT BEHIND YOU!' : `Farmer ${state.gap.toFixed(0)} m behind`;
    this.gapFill.classList.toggle('danger', state.gap <= 5);
    this.vignette.style.opacity = state.gap <= 5 ? String(0.55 - state.gap * 0.06) : '0';
  }

  showBanner(text, ms = 2600) {
    this.bannerEl.textContent = text;
    this.bannerEl.classList.add('show');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.bannerEl.classList.remove('show'), ms);
  }

  showHud(show) {
    this.hudEl.classList.toggle('hidden', !show);
  }

  showTitle(show) {
    this.titleEl.classList.toggle('hidden', !show);
  }

  showEnd(result, score, distance, corn) {
    this.endTitle.textContent = result === 'escaped' ? 'ESCAPED!' : 'CAUGHT!';
    this.endTitle.classList.toggle('escaped', result === 'escaped');
    this.endText.textContent =
      result === 'escaped'
        ? 'Tom the turkey made it to the Safe Forest. No Thanksgiving dinner tonight — freedom tastes better than stuffing!'
        : 'Farmer Bram caught Tom… but a turkey never gives up. The oven can wait — run again!';
    this.endScore.textContent = `Score ${score}  •  ${Math.floor(distance)} m  •  ${corn} corn`;
    this.endEl.classList.remove('hidden');
  }

  hideEnd() {
    this.endEl.classList.add('hidden');
  }
}
