import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useAiCoachStore } from './ai-coach.store';
import { aiCoachService } from './ai-coach.service';
import { AiCoachMessageList } from './AiCoachMessageList';
import { AiCoachComposer } from './AiCoachComposer';
import { parseFocusWord, stripTextCommands } from '../../components/TrackInfoBoard/ai-tools';
import { usePlateStore } from '../../stores/plate.store';
import styles from './AiCoachPanel.module.css';

/** Нижняя граница панели — над доком, какой бы высоты он ни был. */
function useDockOffset(): number {
  const [offset, setOffset] = useState(60);

  useEffect(() => {
    const dock = document.querySelector<HTMLElement>('[data-bl-deck]');
    if (!dock) {return;}

    // Пич_Визуал: при открытом слое питча (?s702=1) спрайт Билли стоит на Доке
    // в правом нижнем углу и накрывал поле ввода чата. Поднимаем низ панели
    // на высоту спрайта + зазор только в этом режиме.
    const billyExtra = () => (document.documentElement.dataset.s702 ? 48 : 0);
    const apply = () => setOffset(dock.offsetHeight + 12 + billyExtra());
    apply();

    const ro = new ResizeObserver(apply);
    ro.observe(dock);
    // слой питча включает data-s702 на <html> уже ПОСЛЕ маунта панели —
    // пересчитываем, когда режим меняется, иначе запас под спрайт не встаёт
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-s702'] });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, []);

  return offset;
}

/**
 * AI Coach — правая панель чата.
 * Фаза 1: оболочка (открытие/сворачивание, лента, ввод). Подключение к LLM — Фаза 2.
 */
export function AiCoachPanel() {
  const open = useAiCoachStore((s) => s.open);
  const collapsed = useAiCoachStore((s) => s.collapsed);
  const platePosition = usePlateStore((s) => s.position);
  const toolSide = platePosition === 'right' ? 'left' : 'right';
  const messages = useAiCoachStore((s) => s.messages);
  const isStreaming = useAiCoachStore((s) => s.isStreaming);
  const toggleCollapsed = useAiCoachStore((s) => s.toggleCollapsed);
  const setCollapsed = useAiCoachStore((s) => s.setCollapsed);
  // Слой песка ставит data-s702 на <html> уже после маунта панели —
  // поэтому следим за атрибутом, а не читаем один раз.
  const [s702, setS702] = useState(() => typeof document !== 'undefined'
    && document.documentElement.dataset.s702 === 'on');
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setS702(root.dataset.s702 === 'on');
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ['data-s702'] });
    return () => mo.disconnect();
  }, []);
  const addMessage = useAiCoachStore((s) => s.addMessage);
  const appendToken = useAiCoachStore((s) => s.appendToken);
  const setMessageContent = useAiCoachStore((s) => s.setMessageContent);
  const setStreaming = useAiCoachStore((s) => s.setStreaming);
  const setFocusWord = useAiCoachStore((s) => s.setFocusWord);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dockOffset = useDockOffset();

  // Фокус в поле ввода при открытии/развороте.
  useEffect(() => {
    if (open && !collapsed) {inputRef.current?.focus();}
  }, [open, collapsed]);

  // Esc сворачивает панель, не теряя переписку.
  useEffect(() => {
    if (!open || collapsed) {return;}
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setCollapsed(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, collapsed, setCollapsed]);

  if (!open) {return null;}

  const handleSend = (text: string) => {
    if (isStreaming) {return;}

    // История — строго ДО текущего вопроса: иначе он попадёт в промпт дважды.
    const history = useAiCoachStore.getState().messages;
    addMessage({ role: 'user', content: text });
    const assistantId = addMessage({ role: 'assistant', content: '' });
    setStreaming(true);

    void aiCoachService
      .send(history, text, {
        onToken: (token) => appendToken(assistantId, token),
        onDone: (fullText) => {
          const streamed =
            useAiCoachStore.getState().messages.find((m) => m.id === assistantId)?.content ?? '';
          const raw = fullText || streamed;
          setMessageContent(assistantId, stripTextCommands(raw));
          setFocusWord(parseFocusWord(raw));
        },
        onError: (error) => {
          const partial =
            useAiCoachStore.getState().messages.find((m) => m.id === assistantId)?.content ?? '';
          setMessageContent(
            assistantId,
            partial
              ? `${stripTextCommands(partial)}\n\n— ответ оборвался: ${error.message}`
              : error.message,
          );
        },
      })
      .finally(() => setStreaming(false));
  };

  return (
    <aside
      className={styles.panel}
      data-collapsed={collapsed}
      data-tool-side={toolSide}
      style={{
        '--ai-coach-bottom': `${dockOffset}px`,
        // 902 · песок: при ?s702=1 и открытом слое ширину правой колонки задаёт
        // песочный каркас (симметрия с телеметрией, ресайз, сворачивание в 56 px).
        // Без флага переменной нет — остаётся исходный clamp(360px, 34vw, 420px).
        ...(s702 ? { width: 'var(--s702-col-width)' } : null),
      } as CSSProperties}
      role="complementary"
      aria-label="AI Coach"
    >
      <header className={styles.header}>
        <button
          type="button"
          className={styles.badge}
          onClick={toggleCollapsed}
          aria-label={collapsed ? 'Развернуть AI Coach' : 'Свернуть AI Coach'}
          aria-expanded={!collapsed}
        >
          <span aria-hidden="true">✦</span>
        </button>

        {!collapsed && (
          <>
            <span className={styles.title}>AI Coach</span>
            <span className={styles.online}>
              <i className={styles.dot} aria-hidden="true" />
              Online
            </span>
            <button
              type="button"
              className={styles.chevron}
              onClick={toggleCollapsed}
              aria-label="Свернуть AI Coach"
              tabIndex={-1}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="m3.5 6 4.5 4 4.5-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}

        {collapsed && <span className={styles.railLabel} aria-hidden="true">AI</span>}
      </header>

      {!collapsed && (
        <>
          <AiCoachMessageList
            messages={messages}
            isStreaming={isStreaming}
            onSuggestion={handleSend}
          />
          <AiCoachComposer
            inputRef={inputRef}
            isStreaming={isStreaming}
            onSend={handleSend}
          />
        </>
      )}
    </aside>
  );
}
