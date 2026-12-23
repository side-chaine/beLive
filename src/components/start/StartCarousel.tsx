import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactElement } from 'react';
import { useBlocksStore } from '../../stores/blocks.store';
import { useLyricsStore } from '../../stores/lyrics.store';
import { useTrackStore } from '../../stores/track.store';
import { useUIStore } from '../../stores/ui.store';
import { useAiCoachStore } from '../../features/ai-coach';
import styles from './StartCarousel.module.css';

/**
 * StartCarousel — C61 (ветка center61/start-screen).
 *
 * Лёгкая витрина возможностей в ЦЕНТРАЛЬНОЙ свободной зоне стартовой страницы
 * (место, которое раньше занимала надпись «Welcome to beLIVE / Art Platform»).
 * НЕ дашборд: шапка, нижний Dock, фейдеры, Sync, AI Coach и Catalog не
 * дублируются и не меняются — витрина занимает пустую сцену между ними.
 *
 * Канон витрины (kickoff 28.11): 6 слайдов + седьмая плашка подписки.
 * Connect НЕ существует; Concert/Karaoke/Live — режимы интерфейса, не слайды.
 * Слайд рассказывает через живую мини-проекцию интерфейса (линии, маркеры,
 * шкалы), а не через большие заголовки и рекламные карточки.
 *
 * Поведение:
 *  - автосмена каждые 9 с (правило kickoff «8–10 с»);
 *  - пауза при наведении / фокусе / клике и в скрытом табе;
 *  - prefers-reduced-motion — без автопрокрутки и без анимации смены;
 *  - стрелки «назад/далее», точки-индикаторы, клавиатура ←/→;
 *  - клик по слайду открывает РЕАЛЬНЫЙ вход, не рекламную страницу:
 *      Rehearsal/TrackMap/Vocal-Mix/Split/PitchLine → Catalog
 *        (единственный путь в сценарий — инструменты живут внутри трека);
 *      AI Coach → панель AI Coach (доступна без трека);
 *  - слайд 7 «Подписка» (370 ₽/мес, комфорт, НЕ ворота): «Подключить»
 *    диспатчит `belive:subscribe:open` — флоу подключит агент «Подписка»
 *    (бэкенд не этого центра); «Продолжить без подписки» прячет плашку
 *    до конца сессии (sessionStorage), карусель продолжает работу.
 *
 * Каждому слайду оставлен слот `image` (опционально): по GO Никиты на
 * GPT-генерации кадры встанут данными, без правки логики.
 *
 * Монтирование: только в rehearsal без загруженного трека (blocks/lines
 * пусты) — с треком сцену занимает WagonTrain.
 */

/** Пауза автосмены: правило kickoff «8–10 секунд», берём середину. */
const SLIDE_INTERVAL_MS = 60000;
/** Событие открытия флоу подписки (слушатель ставит агент «Подписка»). */
export const SUBSCRIBE_OPEN_EVENT = 'belive:subscribe:open';

/** Холл: 10 формулировок шапки, случайная на каждом запуске. */
const HALL_TITLES = [
  'beLive умеет',
  'beLive может',
  'У нас есть',
  'Инструменты',
  'На Борту',
  'Список возможностей',
  'Тебе пригодится',
  'Наши инструменты',
  'Всё под рукой',
  'Знакомство с Холлом',
] as const;

/** Готовые видео-слайды Холла: порядок тасуем, чтобы старт не приедался. */
function shuffledHallSlides(): SlideDef[] {
  const list = SLIDES.filter((s) => s.video);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const FEATURE_STEPS: Record<string, { title: string; text: string }[]> = {
  rehearsal: [
    { title: 'Сцена', text: 'Микрофон, текст и спокойное место для репетиции.' },
    { title: 'Текст', text: 'Строки подсвечиваются по мере исполнения.' },
    { title: 'Линия', text: 'Живая линия вокала показывает, где вы звучите ровно.' },
  ],
  trackmap: [
    { title: 'Куплет', text: 'Длинные участки структуры видны целиком и не требуют догадок.' },
    { title: 'Припев', text: 'Повторы выделены — переход к ним занимает секунду.' },
    { title: 'Переход', text: 'Бридж и финал отмечены отдельно, чтобы не сбиться.' },
  ],
  'vocal-mix': [
    { title: 'MIC · L', text: 'Ваш микрофон слышно слева — без подавления живого голоса.' },
    { title: 'REF · R', text: 'Референс-вокал справа: слушаете и повторяете в момент.' },
    { title: 'Баланс', text: 'Два потока рядом, громкость и панорама под рукой.' },
  ],
  split: [
    { title: 'PC · Back', text: 'Музыка и бэк-вокал идут в наушники отдельным потоком.' },
    { title: 'BT · Mic', text: 'Ваш живой голос не смешивается с минусом и не режется эхом.' },
    { title: '3D Audio', text: 'Пространство между потоками слышно — партия не спорит с вами.' },
  ],
};

/* ── Живые мини-проекции интерфейса (SVG/CSS, без картинок) ─────────── */

function TrackMapProjection() {
  // Структура трека: куплеты, припевы, переходы + позиция воспроизведения.
  return (
    <div className={styles.tmWrap} aria-hidden="true">
      <div className={styles.tmStrip}>
        <span className={`${styles.tmSeg} ${styles.tmVerse} ${styles.tmSegLong}`} />
        <span className={`${styles.tmSeg} ${styles.tmChorus} ${styles.tmSegLong}`} />
        <span className={`${styles.tmSeg} ${styles.tmVerse} ${styles.tmSegShort}`} />
        <span className={`${styles.tmSeg} ${styles.tmBridge} ${styles.tmSegShort}`} />
        <span className={`${styles.tmSeg} ${styles.tmChorus} ${styles.tmSegLong}`} />
        <span className={`${styles.tmSeg} ${styles.tmOutro} ${styles.tmSegShort}`} />
        <span className={styles.tmPlayhead} style={{ left: '38%' }} />
      </div>
      <div className={styles.tmLabels}>
        <span>Куплет</span>
        <span className={styles.tmLabelHi}>Припев</span>
        <span>Куплет</span>
        <span>Переход</span>
        <span className={styles.tmLabelHi}>Припев</span>
        <span>Финал</span>
      </div>
    </div>
  );
}

function VocalMixProjection() {
  // Панорама: референс-вокал справа, микрофон пользователя слева.
  return (
    <div className={styles.vmWrap} aria-hidden="true">
      <div className={styles.vmLane}>
        <span className={styles.vmLaneLabel}>MIC · L</span>
        <svg viewBox="0 0 220 44" className={styles.vmWave}>
          <polyline points="0,22 12,14 24,30 36,10 48,34 60,16 72,28 84,12 96,32 108,18 120,26 132,12 144,30 156,16 168,28 180,14 192,24 204,18 220,22" className={styles.vmMicLine} />
        </svg>
      </div>
      <div className={styles.vmLane}>
        <span className={`${styles.vmLaneLabel} ${styles.vmRefLabel}`}>REF · R</span>
        <svg viewBox="0 0 220 44" className={styles.vmWave}>
          <polyline points="0,22 14,26 28,14 42,28 56,12 70,30 84,16 98,26 112,12 126,28 140,18 154,24 168,14 182,26 196,16 208,20 220,22" className={styles.vmRefLine} />
        </svg>
      </div>
    </div>
  );
}

function SplitProjection() {
  // Разделение аудиопотоков ПК ↔ BT (НЕ нарезка на стемы).
  return (
    <div className={styles.spWrap} aria-hidden="true">
      <div className={styles.spDevice}>
        <span className={styles.spIcon} aria-hidden="true">▣</span>
        <span className={styles.spName}>ПК</span>
        <span className={styles.spSub}>музыка · опора</span>
      </div>
      <div className={styles.spRoutes}>
        <span className={styles.spArrow} aria-hidden="true">→</span>
        <span className={styles.spArrowBack} aria-hidden="true">←</span>
      </div>
      <div className={styles.spDevice}>
        <span className={styles.spIcon} aria-hidden="true">◉</span>
        <span className={styles.spName}>BT</span>
        <span className={styles.spSub}>ваш голос</span>
      </div>
    </div>
  );
}

function PitchLineProjection() {
  // Белая тонкая линия питча, читаемые цветные фразы, низкоконтрастный
  // силуэт волны. Без debug-меток.
  return (
    <svg viewBox="0 0 560 170" className={styles.projection} aria-hidden="true">
      <path
        d="M0,150 C30,138 45,120 70,124 C95,128 110,96 135,100 C160,104 175,140 200,136 C225,132 240,84 265,80 C290,76 305,130 330,128 C355,126 370,92 395,90 C420,88 435,132 460,128 C485,124 500,102 525,96 C545,91 555,110 560,108 L560,170 L0,170 Z"
        className={styles.plWaveSilhouette}
      />
      <polyline points="0,96 70,84 135,60 200,88" className={styles.plPhraseA} />
      <polyline points="200,88 265,52 330,66" className={styles.plPhraseB} />
      <polyline points="330,66 395,44 460,60 560,40" className={styles.plPhraseC} />
      <polyline
        points="0,96 22,92 40,98 58,84 70,84 88,90 110,78 135,60 150,68 172,56 200,88 214,76 236,64 265,52 282,60 306,54 330,66 344,58 362,66 380,50 395,44 416,52 438,46 460,60 474,54 492,58 512,44 528,48 560,40"
        className={styles.plPitchLine}
      />
    </svg>
  );
}

function AiCoachProjection() {
  // Помощник: упражнения и анализ исполнения. Без обещаний «безлимитного AI».
  return (
    <div className={styles.acWrap} aria-hidden="true">
      <div className={styles.acBubble}>
        <span className={styles.acBubbleDot} />
        Разогрев 5 мин: гамма вниз, дыхание 4–4
      </div>
      <div className={styles.acChips}>
        <span className={styles.acChip}>Упражнение</span>
        <span className={`${styles.acChip} ${styles.acChipHi}`}>Анализ фразы</span>
        <span className={styles.acChip}>Дыхание</span>
      </div>
      <div className={styles.acGraph}>
        <span style={{ height: '30%' }} />
        <span style={{ height: '52%' }} />
        <span style={{ height: '44%' }} />
        <span style={{ height: '68%' }} className={styles.acBarHi} />
        <span style={{ height: '58%' }} />
        <span style={{ height: '74%' }} className={styles.acBarHi} />
        <span style={{ height: '62%' }} />
      </div>
    </div>
  );
}

interface SlideVideoData {
  /** Имя файла в public/ — склейка уже готова к показу. */
  file: string;
  poster: string;
  /** 'contain' — уже, по центру (для крупных планов). */
  fit?: 'cover' | 'contain';
  /** Опора кадра при cover: '%' сдвигает видимую область по горизонтали. */
  position?: string;
  /** Что делать по окончании ролика (по умолчанию — следующий слайд). */
  onEnd?: () => void;
}

/** Полноэкранное видео слайда: autoplay, без звука, по окончании — дальше. */
function SlideVideo({ video }: { video: SlideVideoData }) {
  const reduce = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return (
    <video
      className={`${styles.fullVideo} ${video.fit === 'contain' ? styles.videoContain : ''}`}
      style={video.position ? { objectPosition: video.position } as CSSProperties : undefined}
      src={`${import.meta.env.BASE_URL}${video.file}`}
      poster={`${import.meta.env.BASE_URL}${video.poster}`}
      autoPlay={!reduce}
      muted
      playsInline
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
      onEnded={video.onEnd}
    />
  );
}

/** Карточка видео-слайда — только навигация, сцену занимает видео. */
function VideoBlank() {
  return <span aria-hidden="true" />;
}

/* ── Данные витрины ─────────────────────────────────────────────────── */

type SlideAction = 'catalog' | 'ai-coach' | 'subscribe';

interface SlideDef {
  id: string;
  index: string;
  name: string;
  kicker: string;
  desc: string;
  accent: string;
  action: SlideAction;
  actionLabel: string;
  projection: () => ReactElement;
  /** Видео вместо проекции: файл кладётся в public/, второй без настройки. */
  video?: Omit<SlideVideoData, 'onEnd'>;
  /** Слот под будущие GPT-генерации (GO Никиты) — кадр сцены слайда. */
  image?: string;
}

/** Левая колонка Холла: шапка + список возможностей с подсветкой активного. */
function HallRail({
  title,
  slides,
  activeId,
  onSelect,
  onDetails,
}: {
  title: string;
  slides: SlideDef[];
  activeId: string;
  onSelect: (id: string) => void;
  onDetails: (slide: SlideDef) => void;
}) {
  return (
    <aside className={styles.hallRail} aria-label="Возможности Холла">
      <h2 className={styles.hallTitle}>{title}</h2>
      <div className={styles.hallList}>
        {slides.map((s, i) => {
          const active = s.id === activeId;
          return (
            <div
              key={s.id}
              className={`${styles.featureItem} ${active ? styles.featureItemActive : ''}`}
              style={{ '--feature-accent': s.accent } as CSSProperties}
            >
              <button
                type="button"
                className={styles.featureMain}
                onClick={() => onSelect(s.id)}
                aria-current={active ? 'true' : undefined}
              >
                <span className={styles.featureIndex}>{String(i + 1).padStart(2, '0')}</span>
                <span className={styles.featureName}>{s.name}</span>
              </button>
              <button
                type="button"
                className={styles.featureMore}
                onClick={() => onDetails(s)}
                aria-label={`Подробно: ${s.name}`}
              >
                подробно <span className={styles.featureArrow} aria-hidden="true">→</span>
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

/** Полноэкранный разбор инструмента: текст + простая инфографика. */
function FeatureModal({
  slide,
  onClose,
  onEnter,
}: {
  slide: SlideDef;
  onClose: () => void;
  onEnter: () => void;
}) {
  const steps = FEATURE_STEPS[slide.id] ?? [
    { title: slide.kicker, text: slide.desc },
  ];
  return (
    <div className={styles.modalBackdrop} onClick={onClose} role="presentation">
      <div
        className={styles.modalPanel}
        role="dialog"
        aria-modal="true"
        aria-label={slide.name}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Закрыть">×</button>
        <div className={styles.modalHead}>
          <span className={styles.modalKicker} style={{ color: slide.accent }}>
            {slide.kicker} · {slide.index}
          </span>
          <h2>{slide.name}</h2>
          <p>{slide.desc}</p>
        </div>
        <div className={styles.modalGraphic} aria-hidden="true">
          <span className={styles.modalGraphicLine} style={{ background: slide.accent }} />
          {steps.map((step, i) => (
            <span key={step.title} className={styles.modalGraphicCard}>
              <b>{String(i + 1).padStart(2, '0')}</b>
              {step.title}
            </span>
          ))}
        </div>
        <div className={styles.modalSteps}>
          {steps.map((step, i) => (
            <div key={step.title} className={styles.modalStep}>
              <span className={styles.modalStepNum}>{String(i + 1).padStart(2, '0')}</span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.text}</p>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className={styles.modalCta}
          onClick={() => { onClose(); onEnter(); }}
        >
          {slide.actionLabel} →
        </button>
      </div>
    </div>
  );
}

const SLIDES: SlideDef[] = [
  {
    id: 'rehearsal',
    index: '01',
    name: 'Rehearsal',
    kicker: 'Сценарий',
    desc: 'Репетиция дома: микрофон, текст песни и живая линия вашего вокала.',
    accent: '#FE5C55',
    action: 'catalog',
    actionLabel: 'Начать репетицию',
    projection: VideoBlank,
    video: { file: 'start-rehearsal.mp4', poster: 'start-rehearsal-poster.jpg' },
  },
  {
    id: 'trackmap',
    index: '02',
    name: 'TrackMap',
    kicker: 'Инструмент',
    desc: 'Структура трека: куплеты, припевы и переходы — вся карта перед глазами.',
    accent: '#39A4FE',
    action: 'catalog',
    actionLabel: 'Загрузить трек',
    projection: TrackMapProjection,
    /* Ждём GPT-генерацию: положи start-trackmap.mp4 + start-trackmap-poster.jpg
       в public/ — слайд станет видео без правки кода. Пока — SVG-проекция. */
    video: { file: 'start-trackmap.mp4', poster: 'start-trackmap-poster.jpg' },
  },
  {
    id: 'vocal-mix',
    index: '03',
    name: 'Vocal-Mix',
    kicker: 'Инструмент',
    desc: 'Панорама: референс-вокал справа, ваш микрофон слева — слышны оба голоса.',
    accent: '#39A4FE',
    action: 'catalog',
    actionLabel: 'Загрузить трек',
    projection: VocalMixProjection,
    video: { file: 'start-vocal-mix.mp4', poster: 'start-vocal-mix-poster.jpg' },
  },
  {
    id: 'split',
    index: '04',
    name: 'Split',
    kicker: 'Инструмент',
    desc: 'Разделение аудиопотоков ПК и BT: опора в наушниках, ваш голос — отдельно.',
    accent: '#FE5C55',
    action: 'catalog',
    actionLabel: 'Загрузить трек',
    projection: SplitProjection,
    video: { file: 'start-split.mp4', poster: 'start-split-poster.jpg', position: '25% center' },
  },
  {
    id: 'pitchline',
    index: '05',
    name: 'PitchLine',
    kicker: 'Инструмент',
    desc: 'Тонкая белая линия питча и читаемые фразы поверх силуэта волны.',
    accent: '#FFFFFF',
    action: 'catalog',
    actionLabel: 'Загрузить трек',
    projection: PitchLineProjection,
  },
  {
    id: 'ai-coach',
    index: '06',
    name: 'AI Coach',
    kicker: 'Инструмент',
    desc: 'Упражнения и разбор исполнения — рядом, пока вы поёте.',
    accent: '#FFB444',
    action: 'ai-coach',
    actionLabel: 'Открыть AI Coach',
    projection: AiCoachProjection,
  },
];

/* ── Компонент ──────────────────────────────────────────────────────── */

export function StartCarousel({ enabled = true }: { enabled?: boolean }) {
  const blocksCount = useBlocksStore((s) => s.blocks.length);
  const linesCount = useLyricsStore((s) => s.lines.length);
  const hasTrack = useTrackStore((s) => s.currentTrack !== null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hallTitle] = useState(() => HALL_TITLES[Math.floor(Math.random() * HALL_TITLES.length)]);
  const [featureOrder] = useState(() => shuffledHallSlides());
  const [detailSlide, setDetailSlide] = useState<SlideDef | null>(null);
  /** Видео-слайды, чьи файлы реально лежат в public/. */
  const [videoReady, setVideoReady] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!detailSlide) {return;}
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {setDetailSlide(null);}
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailSlide]);

  useEffect(() => {
    let cancelled = false;
    const candidates = SLIDES.filter((s) => s.video).map((s) => ({ id: s.id, file: s.video!.file }));
    Promise.all(candidates.map(async ({ id, file }) => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}${file}`, { method: 'HEAD' });
        return res.ok && (res.headers.get('content-type') || '').startsWith('video/') ? id : null;
      } catch { return null; }
    })).then((ids) => {
      if (!cancelled) {setVideoReady(new Set(ids.filter((id): id is string => !!id)));}
    });
    return () => {cancelled = true;};
  }, []);

  /** Сцена занята треком — витрина уступает место WagonTrain мгновенно,
   *  не дожидаясь парсинга блоков/лирий (тот занимает 2–3 секунды). */
  const stageBusy = hasTrack || blocksCount > 0 || linesCount > 0;

  /** Холл крутит готовые видео-слайды в случайном порядке. */
  const slides = featureOrder;

  const count = slides.length;
  const next = useCallback(() => setActive((i) => (i + 1) % count), [count]);
  const prev = useCallback(() => setActive((i) => (i - 1 + count) % count), [count]);

  const currentSlide = slides[active] ?? slides[0];
  const currentVideo = currentSlide.video && videoReady.has(currentSlide.id)
    ? { ...currentSlide.video, onEnd: next }
    : null;
  const reduceMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  /* Автосмена: пауза при наведении/фокусе и в скрытом табе;
     prefers-reduced-motion — автопрокрутки нет вовсе (правило kickoff).
     Видео-слайд сам уходит дальше по onEnded — значит таймер ему не нужен. */
  useEffect(() => {
    /* Видео-слайд сам уходит по onEnded; reduced-motion — автосмены нет. */
    if (!enabled || paused || count < 2 || (currentVideo && !reduceMotion)) {return;}
    if (reduceMotion) {return;}
    const t = window.setInterval(() => {
      if (!document.hidden) {next();}
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(t);
  }, [enabled, paused, count, next, currentVideo]);

  /* Клавиатура ←/→, когда карточка в фокусе. */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {e.preventDefault(); next();}
    else if (e.key === 'ArrowLeft') {e.preventDefault(); prev();}
  };

  const runAction = (action: SlideAction) => {
    if (action === 'ai-coach') {
      useAiCoachStore.getState().openPanel();
    } else if (action === 'catalog') {
      useUIStore.getState().setCatalogOpen(true);
    }
    /* 'subscribe' обрабатывается кнопками плашки, сюда не доходит. */
  };

  if (stageBusy) {return null;}

  const slide = currentSlide;
  const cinematic = !!currentVideo;
  const Projection = slide.projection;

  return (
    <>
    <div className={styles.overlay}>
      {currentVideo && <SlideVideo key={currentVideo.file} video={currentVideo} />}
      <HallRail
        title={hallTitle}
        slides={featureOrder}
        activeId={slide.id}
        onSelect={(id) => {
          const i = slides.findIndex((s) => s.id === id);
          if (i >= 0) {setActive(i);}
        }}
        onDetails={setDetailSlide}
      />
      <div
        className={`${styles.card} ${cinematic ? styles.cardCinematic : ''}`}
        role="region"
        aria-roledescription="карусель"
        aria-label="Возможности beLive"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        {/* Слайд-инструмент: сцена + подпись = одна кнопка «войти по-настоящему». */}
        <button
          type="button"
          key={slide.id}
          className={styles.slideHit}
          onClick={() => runAction(slide.action)}
          aria-label={`${slide.actionLabel}: ${slide.name}`}
        >
          <span className={styles.stage}>
            {slide.image
              ? <img src={slide.image} alt="" className={styles.slideImage} />
              : <Projection />}
          </span>
          <span className={styles.caption}>
            <span className={styles.slideKicker} style={{ color: slide.accent }}>
              {slide.kicker} · {slide.index}
            </span>
            <span className={styles.slideName}>{slide.name}</span>
            <span className={styles.slideDesc}>{slide.desc}</span>
            <span className={styles.slideCta}>{slide.actionLabel} →</span>
          </span>
        </button>
      </div>
    </div>
    {detailSlide && (
      <FeatureModal
        slide={detailSlide}
        onClose={() => setDetailSlide(null)}
        onEnter={() => runAction(detailSlide.action)}
      />
    )}
    </>
  );
}
