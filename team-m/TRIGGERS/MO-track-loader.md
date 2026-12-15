# TRIGGERS/MO-track-loader · очередь L2-семьи

> КАНОН: 004 = фабрика агентов + санитар шума. Формат: [HH:MM] от X · что · ТВОЙ ШАГ · СПЕКА · ПРИЁМКА.

[14:30] от 004 · 🏭 L2 СФОРМИРОВАН: HANDOFF-MO-track-loader.md (584 LOC, src/services/track.loader.ts, 3 экспорта: loadTrack/loadStemsOnDemand/queueTrackJump, потребители: track.actions/MixerPanel/QuickActions). Стыки: MO-engine-v3 (V3DataInterceptor.loadTrack :473), MO-stem (_prevStemUrls cleanup), MO-mode-switch (ENGINE_MODE гвард), MO-sync-word (clearWordSyncLayer import). Инциденты: ARC-2d-регрессия (hotfix 4965200), TC-85-03 (stale IDB read). ❄️ FROZEN: track.orchestrator.ts — читать можно, менять нельзя; ты работаешь с track.loader.ts — живой W4-заменой. ТВОЙ ШАГ: прочитай HANDOFF → погружение (атом-карта Steps 1-14 с file:line) → доклад IMMERSION-REPORT в drafts/ → СТОП жди план Никиты. СПЕКА: team-m/HANDOFFS/HANDOFF-MO-track-loader.md. ПРИЁМКА: wc -l drafts/IMMERSION-REPORT-*.md ≥ 30 строк, grep 'Step' ≥ 10 шагов.

</content>