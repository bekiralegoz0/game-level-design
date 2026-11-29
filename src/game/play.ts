// Oyun akışı: açılış sorusu, sıralı level'lar, engel tanıtımları, geç, olay kaydı.
import type { LevelRecord } from '../levels/schema';
import { formatTime, type GameApp } from './app';
import type { AttemptResult, EventLogger } from './events';
import { canSkip, firstObstacleLevels, levelObstacles, nextLevelIndex, type Obstacle } from './flow';
import { INTROS } from './intro';
import { encodeMoveLog } from './movelog';
import type { ProgressStore } from './progress';
import type { Session } from './session';

export interface FlowOptions {
  /** HUD etiketi öneki; varsayılan 'Level'. */
  label?: string;
  /** Paket bitince gösterilecek ekran; verilmezse varsayılan "Bitti". */
  finished?: { title: string; text: string; secondary?: { label: string; onClick: () => void } };
}

export class PlayFlow {
  private attemptOpen = false;
  private attemptNo = 0;
  private readonly firstObstacle: Partial<Record<Obstacle, string>>;

  constructor(
    private readonly app: GameApp,
    private readonly progress: ProgressStore,
    private readonly logger: EventLogger,
    private readonly levels: LevelRecord[],
    private readonly now: () => number = () => performance.now(),
    private readonly options: FlowOptions = {},
  ) {
    this.firstObstacle = firstObstacleLevels(levels);
    window.addEventListener('pagehide', () => this.onPageHide());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void this.logger.flush();
    });
  }

  start(): void {
    if (this.levels.length === 0) {
      this.app.showOverlay({ title: 'Level yok', text: "levels/levels.json boş. Önce 'npm run levels:pull' çalıştırın.", buttons: [] });
      return;
    }
    if (this.progress.data.experienced === undefined) {
      this.app.showOverlay({
        title: 'Ghost Block',
        text: 'Blokları kendi renklerindeki çıkışlardan çıkar. Sonuçlar anonim olarak kaydedilir.\n\nBlock Out ya da benzeri bir oyun oynadınız mı?',
        buttons: [
          { label: 'Evet', onClick: () => this.answerExperienced(true) },
          { label: 'Hayır', onClick: () => this.answerExperienced(false), primary: false },
        ],
      });
      return;
    }
    this.logger.common.experienced = this.progress.data.experienced;
    this.logger.log({ event: 'session_start' });
    this.startLevel();
  }

  private answerExperienced(v: boolean): void {
    this.progress.setExperienced(v);
    this.logger.common.experienced = v;
    this.logger.log({ event: 'session_start' });
    this.startLevel();
  }

  private get levelIndex(): number {
    return nextLevelIndex(this.levels, this.progress.data.resolved, this.progress.pendingIndex);
  }

  private get level(): LevelRecord | undefined {
    return this.levels[this.levelIndex];
  }

  private startLevel(): void {
    const level = this.level;
    if (!level) {
      this.finished();
      return;
    }
    this.app.load(level);
    this.app.setLabel(`${this.options.label ?? 'Level'} ${this.levelIndex + 1} / ${this.levels.length}`);
    const intros = levelObstacles(level).filter((o) => this.firstObstacle[o] === level.levelId && !this.progress.introSeen(o));
    this.showIntros(intros, () => this.beginAttempt());
  }

  private showIntros(list: Obstacle[], done: () => void): void {
    const next = list[0];
    if (!next) {
      done();
      return;
    }
    const spec = INTROS[next];
    this.app.showOverlay({
      title: spec.title,
      text: spec.sentence,
      image: spec.image,
      buttons: [
        {
          label: 'Anladım',
          onClick: () => {
            this.progress.markIntroSeen(next);
            this.app.hideOverlay();
            this.showIntros(list.slice(1), done);
          },
        },
      ],
    });
  }

  private beginAttempt(): void {
    const level = this.level;
    const session = this.app.current;
    if (!level || !session) return;
    this.app.hideOverlay();
    this.attemptNo = this.progress.attempts(level.levelId) + 1;
    this.attemptOpen = true;
    session.shownAt(this.now());
    this.logger.log({ ...this.levelFields(level), event: 'level_start', attemptNo: this.attemptNo });
  }

  private levelFields(level: LevelRecord) {
    return { levelId: level.levelId, levelVersion: level.version, variant: level.variant, order: level.order };
  }

  private endAttempt(result: AttemptResult, session: Session): void {
    const level = this.level;
    if (!level || !this.attemptOpen) return;
    this.attemptOpen = false;
    const sum = session.summary(this.now());
    this.logger.log({
      ...this.levelFields(level),
      event: 'level_end',
      attemptNo: this.attemptNo,
      result,
      preTouchMs: session.preTouchMs,
      durationMs: sum.durationMs,
      moves: sum.moves,
      timeLeftMs: sum.timeLeftMs,
      blocksLeft: sum.blocksLeft,
      exitTimesMs: session.exitTimesMs,
      lastGateOpenMs: session.lastGateOpenMs,
      ghostPasses: sum.ghostPasses,
      moveLog: encodeMoveLog(session.moveLog),
      moveLogDropped: session.moveLogDropped,
    });
    this.progress.recordAttempt(level.levelId, result === 'win');
  }

  /** GameApp.onOutcome */
  onOutcome(outcome: 'won' | 'lost', session: Session): void {
    const level = this.level;
    if (!level) return;
    this.endAttempt(outcome === 'won' ? 'win' : 'fail_time', session);
    if (outcome === 'won') {
      const last = this.levelIndex >= this.levels.length - 1;
      this.app.showOverlay({
        title: 'Tamamlandı',
        text: `${session.state.moves} hamle, ${formatTime(this.app.frozenRemainingMs)} kaldı.`,
        buttons: [
          {
            label: last ? 'Bitir' : 'Sonraki level',
            onClick: () => {
              this.progress.markResolved(level.levelId, 'win');
              this.startLevel();
            },
          },
        ],
      });
      return;
    }
    const buttons = [
      {
        label: 'Yeniden dene',
        onClick: () => {
          this.app.restart();
          this.beginAttempt();
        },
      },
    ];
    if (canSkip(this.progress.failedAttempts(level.levelId))) {
      buttons.push({ label: 'Geç', primary: false, onClick: () => this.skip(session) } as (typeof buttons)[number]);
    }
    this.app.showOverlay({ title: 'Süre bitti', text: 'Tahtayı tekrar dene.', buttons });
  }

  /** GameApp.onRestart: süre başladıysa deneme restart sonucuyla kapanır, yeni deneme açılır. */
  onRestart(session: Session): void {
    if (session.started) this.endAttempt('restart', session);
    else this.attemptOpen = false;
    // app.restart() hemen ardından çağrılır; yeni denemeyi bir sonraki karede aç.
    setTimeout(() => this.beginAttempt(), 0);
  }

  private skip(session: Session): void {
    const level = this.level;
    if (!level) return;
    this.logger.log({ ...this.levelFields(level), event: 'level_end', attemptNo: this.attemptNo + 1, result: 'skip', durationMs: 0, moves: 0, blocksLeft: session.state.blocks.filter((b) => !b.exited).length });
    this.progress.markResolved(level.levelId, 'skip');
    this.startLevel();
  }

  private finished(): void {
    this.progress.setFinished();
    const f = this.options.finished;
    const replay = {
      label: 'Baştan oyna',
      primary: false,
      onClick: () => {
        this.progress.resetProgress();
        this.startLevel();
      },
    };
    this.app.showOverlay({
      title: f?.title ?? 'Bitti',
      text: f?.text ?? "Tüm level'ları tamamladın. Teşekkürler!",
      buttons: f?.secondary ? [{ label: f.secondary.label, onClick: f.secondary.onClick }, replay] : [replay],
    });
  }

  private onPageHide(): void {
    const session = this.app.current;
    if (session && this.attemptOpen && session.started && session.outcome === 'playing') this.endAttempt('quit', session);
    this.logger.beacon();
  }
}
