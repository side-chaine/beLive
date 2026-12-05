C-G7 · ПАТЧ-КОНТРАКТ · якорь проверен в WSL на HEAD ea858cd
ЯКОРЬ: /home/nikit/projects/beLive/src/stores/wordSync.store.ts:86
БЫЛО (86–90):
  hasUsableWordSyncForLine: (rawLineIndex) => {
    const line = get().getLineTiming(rawLineIndex);
    if (!line) {return false;}
    return shouldEnableWordHighlight(line.confidence);
  },
СТАЛО (только строка 89):
    return line.words.length > 0 && shouldEnableWordHighlight(line.confidence);
ПОЧЕМУ: предикат один, потребителей пять; правка вызывающего кода лечит один путь из четырёх.
  word-selectors.ts:10 · SyncLyrics.tsx:151 · WordHighlightLine.tsx:34 · word-line.detector.ts:62.
ПОВЕДЕНИЕ: L0 words>0/conf≥0.8 → word; L1 words=0/conf=0.72 → line;
  L3 conf=0.92/timing=null → none; L4 words=2/conf=0.40/timing есть → line.
ПРИЁМКА C-G7: импортировать продуктовый предикат, не regex, не new Function.
  Прогон L0/L1/L3/L4 + две мутации: «&& → ||» и удаление «words.length».
  Обе мутации обязаны дать fail; исходный вариант — pass.
ЗАПРЕТ: не трогать RehearsalLyrics.tsx как якорь, не менять confidence.ts,
  не расширять правку на getActiveWordForLine/getFillWordForLine, прод/FROZEN — без изменений.
