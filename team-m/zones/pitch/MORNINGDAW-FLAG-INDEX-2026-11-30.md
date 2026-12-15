# MorningDAW 1.7.92 · индекс архитектуры по флагам
**Источник:** строковый корпус `MorningDaw.exe` (124 620 строк), собственные CLI-пробы приложения. Декомпиляции нет — EULA её запрещает (`EULA.txt:164`). Каждый флаг — названный механизм; 848 `--check-*` и есть оглавление архитектуры.

## 1. Семейства (1137 флагов)
| Семейство | Флагов |
|---|---:|
| `--check-*` | 849 |
| `--capture-*` | 115 |
| `--probe-*` | 34 |
| `--bench-*` | 25 |
| `--render-*` | 11 |
| `--export-*` | 6 |
| `--import-*` | 6 |
| `--nsf-*` | 6 |
| `--no-*` | 5 |
| `--gm-*` | 3 |
| `--list-*` | 3 |
| `--make-*` | 3 |
| `--sid-*` | 3 |
| `--build-*` | 2 |
| `--compare-*` | 2 |
| `--ftm-*` | 2 |
| `--presets-*` | 2 |
| `--print-*` | 2 |
| `--triangle-*` | 2 |
| `--ab-*` | 1 |
| `--allowed-*` | 1 |
| `--append-*` | 1 |
| `--au-*` | 1 |
| `--bank-*` | 1 |
| `--decode-*` | 1 |
| `--dest-*` | 1 |
| `--disallowed-*` | 1 |
| `--expansions-*` | 1 |
| `--fold-*` | 1 |
| `--fuzz-*` | 1 |
| `--fx-*` | 1 |
| `--gpu-*` | 1 |
| `--ignore-*` | 1 |
| `--install-*` | 1 |
| `--json-*` | 1 |
| `--keep-*` | 1 |
| `--link-*` | 1 |
| `--log-*` | 1 |
| `--mcp-*` | 1 |
| `--mdx-*` | 1 |
| `--midi-*` | 1 |
| `--new-*` | 1 |
| `--nofold-*` | 1 |
| `--output-*` | 1 |
| `--play-*` | 1 |
| `--plugin-*` | 1 |
| `--preserve-*` | 1 |
| `--rdaw-*` | 1 |
| `--real-*` | 1 |
| `--reference-*` | 1 |
| `--reset-*` | 1 |
| `--restart-*` | 1 |
| `--resume-*` | 1 |
| `--rows-*` | 1 |
| `--save-*` | 1 |
| `--scan-*` | 1 |
| `--score-*` | 1 |
| `--seconds-*` | 1 |
| `--session-*` | 1 |
| `--shutdown-*` | 1 |
| `--skip-*` | 1 |
| `--smoke-*` | 1 |
| `--speed-*` | 1 |
| `--startup-*` | 1 |
| `--stress-*` | 1 |
| `--strict-*` | 1 |
| `--test-*` | 1 |
| `--tools-*` | 1 |
| `--tracks-*` | 1 |
| `--type-*` | 1 |
| `--verbose-*` | 1 |
| `--version-*` | 1 |
| `--vrc6-*` | 1 |
| `--vrc7-*` | 1 |
| `--vst3-*` | 1 |

## 2. Домены `--check-*` (848 шт.)
| Домен | n | Механизмы |
|---|---:|---|
| **(корень)** | 54 | `accessibility` · `assistant` · `autoscroll` · `chorus` · `clock` · `conduct` · `cosmetics` · `dawproject` · `delay` · `drumsplit` · `ember` · `expansions` · `flint` · `gamepads` · `gl31` · `grabber` · `groove` · `hibernate` · `history` · `i18n` · `launcher` · `license` · `lv2` · `mcp` · `mdpresets` · `midi` · `modulation` · `monitoring` · `mpe` · `multisampler` · `organ` · `packages` · `panels` · `picture` · `psg49` · `recording` · `rotary` · `save` · `sends` · `shortcuts` · `sid` · `snapshot` · `snarl` · `starter` · `target` · `templates` · `tempo` · `themes` · `tuner` · `undo` · `video` · `vrc7` · `wyvern` · `ym2151` |
| **plugin** | 52 | `plugin-add-real` · `plugin-asks` · `plugin-cache-keeps` · `plugin-clock` · `plugin-deelay` · `plugin-denormals` · `plugin-device-lock` · `plugin-editor` · `plugin-folders` · `plugin-format-filter` · `plugin-fx-live` · `plugin-generic` · `plugin-ids-across-systems` · `plugin-keys` · `plugin-knob-tip` · `plugin-library` · `plugin-load` · `plugin-memory` · `plugin-menu-groups` · `plugin-offline` · `plugin-param-drag` · `plugin-per-voice` · `plugin-popup-full-screen` · `plugin-preset-box` · `plugin-preset-files` · `plugin-preset-setup` · `plugin-presets` · `plugin-programs` · `plugin-project-real` · `plugin-release` · `plugin-reload-real` · `plugin-rescan` · `plugin-sandbox` · `plugin-sandbox-isolate` · `plugin-scale` · `plugin-scan-guard` · `plugin-scan-report` · `plugin-sidechain` · `plugin-slow-load` · `plugin-state-roundtrip` · `plugin-steady` · `plugin-track-info` · `plugin-typed-values` · `plugin-window-bar` · `plugin-window-buttons` · `plugin-window-focus` · `plugin-window-follow-app` · `plugin-window-keys` · `plugin-window-menu` · `plugin-window-on-add` · `plugin-window-prefs` · `plugin-window-titles` |
| **clip** | 38 | `clip-aliases` · `clip-audition` · `clip-audition-learn` · `clip-bounce` · `clip-channels` · `clip-double-click` · `clip-edge-fade` · `clip-edit-view` · `clip-editor-loop` · `clip-editor-slip` · `clip-editor-tools` · `clip-export` · `clip-fade-edge` · `clip-fine` · `clip-fine-cut` · `clip-gain` · `clip-loop-seams` · `clip-marker-select` · `clip-ops` · `clip-overlap` · `clip-pie-selection` · `clip-position` · `clip-region-selection` · `clip-repeat` · `clip-replace-audio` · `clip-stage` · `clip-stage-audio-capture` · `clip-stage-drag` · `clip-stage-overdub` · `clip-stage-overdub-plugin` · `clip-stage-record` · `clip-stage-record-device` · `clip-stage-record-source` · `clip-stage-ui` · `clip-start-note` · `clip-tempo` · `clip-transpose` · `clip-wave-samples` |
| **midi** | 31 | `midi-channels` · `midi-drop` · `midi-event-list` · `midi-export-gs` · `midi-feedback` · `midi-fill` · `midi-fx` · `midi-import-tempo` · `midi-learn` · `midi-markers` · `midi-merge` · `midi-monitor` · `midi-monitor-device` · `midi-no-notes` · `midi-out-ports` · `midi-port-names` · `midi-ports` · `midi-profile-hotplug` · `midi-profile-import` · `midi-profile-ui` · `midi-profiles` · `midi-reference` · `midi-route-cc` · `midi-routing` · `midi-routing-plugin` · `midi-song-import` · `midi-surface-loopback` · `midi-sync` · `midi-takes` · `midi-tap` · `midi-transform` |
| **track** | 31 | `track-browse` · `track-color-follow` · `track-coloring` · `track-colors` · `track-delay` · `track-delete` · `track-docks` · `track-docks-ui` · `track-follow` · `track-freeze` · `track-groups` · `track-header-meter` · `track-header-pan` · `track-height-group` · `track-heights` · `track-icons-more` · `track-latency` · `track-memory` · `track-menu` · `track-menu-multi` · `track-midi` · `track-numbers` · `track-pie-selection` · `track-pie-template` · `track-presets` · `track-rename-tab` · `track-reorder` · `track-routing` · `track-settings-copy` · `track-sleep` · `track-templates` |
| **audio** | 26 | `audio-channel-pairs` · `audio-clip-resize` · `audio-clips` · `audio-configuration` · `audio-device-pending` · `audio-drop` · `audio-edit` · `audio-export` · `audio-formats` · `audio-never-waits` · `audio-onsets` · `audio-open-timeout` · `audio-rate-clean` · `audio-rate-curves` · `audio-rate-devices` · `audio-rate-level` · `audio-rate-mod` · `audio-rate-ring` · `audio-rate-source` · `audio-rate-voice` · `audio-report` · `audio-sample-rates` · `audio-streaming` · `audio-to-midi` · `audio-to-midi-ui` · `audio-workers` |
| **tracker** | 24 | `tracker-arrange-patterns` · `tracker-audio` · `tracker-automation` · `tracker-channel-solo` · `tracker-columns` · `tracker-digit-entry` · `tracker-font` · `tracker-header-focus` · `tracker-matrix` · `tracker-midi-entry` · `tracker-mouse` · `tracker-no-phantom-patterns` · `tracker-note-off` · `tracker-note-shortcuts` · `tracker-overlays` · `tracker-page-keys` · `tracker-playback` · `tracker-plugin-pitch` · `tracker-select-scroll` · `tracker-shortcuts` · `tracker-step-notes` · `tracker-track-drop` · `tracker-waveforms` · `tracker-wheel` |
| **piano** | 20 | `piano-edit-keys` · `piano-inspector` · `piano-keys-gesture` · `piano-knife` · `piano-lane-focus` · `piano-note-articulations` · `piano-note-colors` · `piano-note-edit` · `piano-preview-velocity` · `piano-roll` · `piano-ruler` · `piano-ruler-zoom` · `piano-snap` · `piano-step-input` · `piano-track-glide` · `piano-tracks` · `piano-triplet` · `piano-undo-selection` · `piano-unquantize` · `piano-velocity-selection` |
| **device** | 15 | `device-channel-index` · `device-channel-map` · `device-close-button` · `device-collapse` · `device-input-index` · `device-insert-plus` · `device-order` · `device-picker` · `device-presets` · `device-reconnect` · `device-reconnect-live` · `device-reveal` · `device-select` · `device-tree` · `device-watchdog` |
| **ahead** | 13 | `ahead-buses` · `ahead-eligibility` · `ahead-held-notes` · `ahead-latency` · `ahead-long-lead` · `ahead-meter` · `ahead-midi-out` · `ahead-overload` · `ahead-parts` · `ahead-plugins` · `ahead-sends-sidechain` · `ahead-settings` · `ahead-stage` |
| **arrange** | 13 | `arrange-loop-drag` · `arrange-master-hide` · `arrange-note-off` · `arrange-playhead` · `arrange-region` · `arrange-right-range` · `arrange-shift-box` · `arrange-time-selection` · `arrange-toolbar` · `arrange-triplet` · `arrange-under-master` · `arrange-undo-selection` · `arrange-zoom-anchor` |
| **mixer** | 13 | `mixer-colors` · `mixer-height` · `mixer-layout` · `mixer-middle-scroll` · `mixer-mono` · `mixer-new-sends` · `mixer-parts` · `mixer-phase` · `mixer-routing` · `mixer-slim` · `mixer-strip-lists` · `mixer-strip-select` · `mixer-wheel-scroll` |
| **pattern** | 13 | `pattern-automation` · `pattern-automation-close` · `pattern-chords` · `pattern-clip-click` · `pattern-entry` · `pattern-files` · `pattern-fine-steps` · `pattern-folder` · `pattern-graph` · `pattern-key-rows` · `pattern-pads` · `pattern-signature` · `pattern-step-select` |
| **live** | 10 | `live-automation` · `live-automation-real` · `live-bend` · `live-bend-targets` · `live-input-keys` · `live-mark-tooltip` · `live-new-project` · `live-over-clip` · `live-pedal` · `live-release` |
| **note** | 10 | `note-align` · `note-channel` · `note-chase` · `note-dedupe` · `note-flow` · `note-flow-real` · `note-fx` · `note-fx-by-place` · `note-time-edit` · `note-watch` |
| **record** | 10 | `record-delay` · `record-doubles` · `record-early` · `record-mono` · `record-options` · `record-project` · `record-seek` · `record-sustain` · `record-track-input` · `record-two-tracks` |
| **score** | 10 | `score-audition` · `score-basic` · `score-chords` · `score-edit` · `score-follow` · `score-font` · `score-lyrics` · `score-lyrics-ui` · `score-marks` · `score-parts` |
| **vis** | 10 | `vis-bar-menus` · `vis-bends` · `vis-clip-lanes` · `vis-export` · `vis-export-songs` · `vis-fami-timeline` · `vis-lyrics` · `vis-noise-pitch` · `vis-show-hide` · `vis-stage-key` |
| **export** | 9 | `export-audio-cli` · `export-custom-range` · `export-folder-pref` · `export-formats` · `export-job` · `export-loop` · `export-meter` · `export-midi` · `export-mono` |
| **drum** | 7 | `drum-choke-copy` · `drum-colors` · `drum-machine` · `drum-pad-moves` · `drum-pad-select` · `drum-pad-states` · `drum-pad-stems` |
| **instrument** | 7 | `instrument-browser` · `instrument-fx` · `instrument-pie-once` · `instrument-pitch` · `instrument-power` · `instrument-replace-undo` · `instrument-view` |
| **new** | 7 | `new-fx` · `new-project-audio` · `new-project-setup` · `new-track-clip` · `new-track-drop` · `new-track-input` · `new-track-key` |
| **fami** | 6 | `fami-card-controls` · `fami-presets` · `fami-render-start` · `fami-song-length` · `fami-studio` · `fami-synths` |
| **it** | 6 | `it-export` · `it-playhead` · `it-tone-porta` · `it-tremolo` · `it-vibrato` · `it-visualizer` |
| **mod** | 6 | `mod-drag` · `mod-graph` · `mod-mapping` · `mod-shapes` · `mod-timing` · `mod-trace` |
| **nsf** | 6 | `nsf-accuracy` · `nsf-banked` · `nsf-beat` · `nsf-import` · `nsf-pattern-share` · `nsf-pitch` |
| **stage** | 6 | `stage-audio-editor` · `stage-follow-jump` · `stage-launch` · `stage-launch-grid` · `stage-midi-learn` · `stage-scene-launch-device` |
| **ara** | 5 | `ara-editor` · `ara-model` · `ara-persist` · `ara-render` · `ara-scan` |
| **automation** | 5 | `automation-clip-trim` · `automation-copy` · `automation-lane-edit` · `automation-modes` · `automation-write-ember` |
| **editor** | 5 | `editor-clip` · `editor-dock` · `editor-frame-size` · `editor-place` · `editor-popups` |
| **layer** | 5 | `layer-add` · `layer-edits-live` · `layer-header` · `layer-mix` · `layer-mods` |
| **sample** | 5 | `sample-browser` · `sample-files` · `sample-header-drop` · `sample-paths` · `sample-search` |
| **sampler** | 5 | `sampler-clip-drop` · `sampler-modulation` · `sampler-over-zero` · `sampler-slices` · `sampler-voice` |
| **template** | 5 | `template-groups` · `template-menus` · `template-parts` · `template-resident` · `template-states` |
| **vst3** | 5 | `vst3-buses` · `vst3-com` · `vst3-host-features` · `vst3-run-loop` · `vst3-state-order` |
| **browser** | 4 | `browser-device-save` · `browser-drives` · `browser-places` · `browser-stretch` |
| **chord** | 4 | `chord-drop` · `chord-generator-twice` · `chord-step-entry` · `chord-track` |
| **expression** | 4 | `expression-map-help` · `expression-map-ids` · `expression-maps` · `expression-power` |
| **hardware** | 4 | `hardware-cc` · `hardware-export` · `hardware-io` · `hardware-pickers` |
| **pad** | 4 | `pad-automation` · `pad-playback` · `pad-sends` · `pad-sidechain` |
| **sandbox** | 4 | `sandbox-channels` · `sandbox-dpi-aware` · `sandbox-plugins` · `sandbox-reload-while-loading` |
| **song** | 4 | `song-cursor` · `song-defaults` · `song-lock-hold` · `song-ranges` |
| **studio** | 4 | `studio-chips` · `studio-fx` · `studio-patterns` · `studio-playback` |
| **analog** | 3 | `analog-desk-look` · `analog-filter` · `analog-mixer` |
| **bounce** | 3 | `bounce-options` · `bounce-send-fx` · `bounce-tempo-change` |
| **clap** | 3 | `clap-notes` · `clap-show-false` · `clap-thread-pool` |
| **event** | 3 | `event-list-messages` · `event-list-toggle` · `event-list-undo` |
| **fader** | 3 | `fader-cap` · `fader-nudge` · `fader-reset` |
| **file** | 3 | `file-drag-out` · `file-finder` · `file-finder-type-ahead` |
| **gp** | 3 | `gp-files` · `gp-import` · `gp-import-shell` |
| **group** | 3 | `group-fold` · `group-instrument-drop` · `group-resize` |
| **input** | 3 | `input-picker-names` · `input-preview` · `input-quantize` |
| **inspector** | 3 | `inspector-multi-clip` · `inspector-strip-parts` · `inspector-tabs` |
| **knob** | 3 | `knob-entry` · `knob-reset` · `knob-wheel` |
| **master** | 3 | `master-bus` · `master-flat` · `master-volume-targets` |
| **matrix** | 3 | `matrix-arrange-patterns` · `matrix-follow` · `matrix-slots` |
| **metronome** | 3 | `metronome-accent` · `metronome-rate` · `metronome-targets` |
| **pitch** | 3 | `pitch-detect` · `pitch-expression` · `pitch-paths` |
| **playhead** | 3 | `playhead-end` · `playhead-return` · `playhead-sync` |
| **project** | 3 | `project-folders` · `project-media` · `project-switch` |
| **render** | 3 | `render-ahead` · `render-ahead-inline` · `render-device` |
| **sid** | 3 | `sid-as-played` · `sid-export` · `sid-import` |
| **slot** | 3 | `slot-fx-moves` · `slot-fx-workers` · `slot-mod-delete` |
| **startup** | 3 | `startup-log` · `startup-memory` · `startup-time` |
| **tempo** | 3 | `tempo-analysis` · `tempo-card` · `tempo-lane` |
| **video** | 3 | `video-bounce` · `video-setup-ui` · `video-ui` |
| **a11y** | 2 | `a11y-census` · `a11y-tree` |
| **amp** | 2 | `amp-sim` · `amp-sim-drop` |
| **arrangement** | 2 | `arrangement-automation` · `arrangement-regions` |
| **asio** | 2 | `asio-guard` · `asio-reset` |
| **builtin** | 2 | `builtin-instrument-presets` · `builtin-preset-ui` |
| **cc** | 2 | `cc-curves` · `cc-lane-edit` |
| **chip** | 2 | `chip-timing` · `chip-tuning` |
| **clean** | 2 | `clean-drums` · `clean-up-project` |
| **close** | 2 | `close-front-window` · `close-project` |
| **comp** | 2 | `comp-slice-loop` · `comp-timeline` |
| **console** | 2 | `console-fx` · `console-window` |
| **cpu** | 2 | `cpu-cores` · `cpu-usage` |
| **dawproject** | 2 | `dawproject-robustness` · `dawproject-shell` |
| **dialogs** | 2 | `dialogs-above-plugins` · `dialogs-fit` |
| **display** | 2 | `display-fps` · `display-touch` |
| **drumsplit** | 2 | `drumsplit-drop` · `drumsplit-mixer` |
| **edit** | 2 | `edit-link` · `edit-link-warp` |
| **empty** | 2 | `empty-song` · `empty-track-line` |
| **eq** | 2 | `eq-automation-display` · `eq-variants` |
| **eq6** | 2 | `eq6-menu` · `eq6-shapes` |
| **exact** | 2 | `exact-loop` · `exact-timing` |
| **ffmpeg** | 2 | `ffmpeg-folder-messages` · `ffmpeg-install` |
| **gm** | 2 | `gm-controllers` · `gm-instrument` |
| **history** | 2 | `history-shell` · `history-unicode` |
| **mdx** | 2 | `mdx-factory-presets` · `mdx-note-deletion` |
| **multi** | 2 | `multi-out` · `multi-out-record` |
| **opm** | 2 | `opm-fast` · `opm-reference-presets` |
| **output** | 2 | `output-routing` · `output-strips` |
| **parallel** | 2 | `parallel-plugins` · `parallel-render` |
| **pie** | 2 | `pie-menu` · `pie-over-master` |
| **play** | 2 | `play-on` · `play-toggle` |
| **prefs** | 2 | `prefs-backup` · `prefs-search` |
| **recorded** | 2 | `recorded-clip-edits` · `recorded-clip-trim` |
| **release** | 2 | `release-notes-sections` · `release-velocity` |
| **retro** | 2 | `retro-fx` · `retro-record` |
| **rpp** | 2 | `rpp-import` · `rpp-import-shell` |
| **save** | 2 | `save-and-quit` · `save-dialog` |
| **shortcut** | 2 | `shortcut-editor` · `shortcut-tooltips` |
| **stop** | 2 | `stop-keeps-view` · `stop-shared-keys` |
| **synth** | 2 | `synth-aliasing` · `synth-mod-menu` |
| **take** | 2 | `take-undo` · `take-undo-keys` |
| **tooltip** | 2 | `tooltip-edges` · `tooltip-toggle` |
| **update** | 2 | `update-feed-size` · `update-stale-version` |
| **utf8** | 2 | `utf8-names` · `utf8-paths` |
| **warp** | 2 | `warp-quality` · `warp-restore` |
| **wave** | 2 | `wave-over-zero` · `wave-zoom` |
| **x68** | 2 | `x68-lzx` · `x68-pitch-fx` |
| **about** | 1 | `about-monitor-controls` |
| **add** | 1 | `add-device-track` |
| **aggregate** | 1 | `aggregate-device` |
| **aiff** | 1 | `aiff-import` |
| **alsa** | 1 | `alsa-midi` |
| **alt** | 1 | `alt-drag-selection` |
| **arm** | 1 | `arm-contrast` |
| **arr** | 1 | `arr-drag-scroll` |
| **articulation** | 1 | `articulation-plugin` |
| **async** | 1 | `async-plugin-load` |
| **au** | 1 | `au-sampler` |
| **backdrop** | 1 | `backdrop-logo` |
| **bands** | 1 | `bands-knobs` |
| **bar** | 1 | `bar-warp` |
| **buffering** | 1 | `buffering-prefs` |
| **build** | 1 | `build-layout` |
| **button** | 1 | `button-sizes` |
| **caps** | 1 | `caps-note-keys` |
| **category** | 1 | `category-folds` |
| **chain** | 1 | `chain-fold-group` |
| **change** | 1 | `change-instrument` |
| **channel** | 1 | `channel-order` |
| **chaos** | 1 | `chaos-mod` |
| **chrome** | 1 | `chrome-logo` |
| **cli** | 1 | `cli-args` |
| **click** | 1 | `click-playhead` |
| **clipped** | 1 | `clipped-content` |
| **collect** | 1 | `collect-project` |
| **compressed** | 1 | `compressed-project` |
| **consolidate** | 1 | `consolidate-from-start` |
| **contained** | 1 | `contained-instruments` |
| **container** | 1 | `container-drop` |
| **control** | 1 | `control-surface` |
| **count** | 1 | `count-in-meter` |
| **crash** | 1 | `crash-recovery` |
| **crossfade** | 1 | `crossfade-waves` |
| **custom** | 1 | `custom-color` |
| **dashboard** | 1 | `dashboard-drop` |
| **daybreak** | 1 | `daybreak-editing` |
| **db** | 1 | `db-scale-labels` |
| **default** | 1 | `default-pan-mode` |
| **delay** | 1 | `delay-compensation` |
| **delete** | 1 | `delete-track-volume` |
| **detail** | 1 | `detail-splitter` |
| **devices** | 1 | `devices-panel` |
| **dim** | 1 | `dim-solo` |
| **double** | 1 | `double-click-reset` |
| **dpcm** | 1 | `dpcm-presets` |
| **dsp** | 1 | `dsp-threads-compact` |
| **effect** | 1 | `effect-note-in` |
| **engine** | 1 | `engine-commands` |
| **extra** | 1 | `extra-instrument-presets` |
| **firewall** | 1 | `firewall-hint` |
| **frame** | 1 | `frame-cpu` |
| **freeze** | 1 | `freeze-plugin` |
| **ftm** | 1 | `ftm-audio` |
| **full** | 1 | `full-key-range` |
| **gainer** | 1 | `gainer-smooth` |
| **game** | 1 | `game-sound-long-session` |
| **gpu** | 1 | `gpu-choice` |
| **graph** | 1 | `graph-thread-share` |
| **graphics** | 1 | `graphics-switching` |
| **halo** | 1 | `halo-song` |
| **header** | 1 | `header-icon-first-fx` |
| **hit** | 1 | `hit-areas` |
| **hybrid** | 1 | `hybrid-midi-move` |
| **imager** | 1 | `imager-solo` |
| **import** | 1 | `import-audio` |
| **imported** | 1 | `imported-files` |
| **insert** | 1 | `insert-instrument-slot` |
| **interface** | 1 | `interface-scale` |
| **ivanov** | 1 | `ivanov-theme` |
| **join** | 1 | `join-timing` |
| **key** | 1 | `key-input-picture` |
| **keyboard** | 1 | `keyboard-layouts` |
| **lane** | 1 | `lane-ranges` |
| **launchkey** | 1 | `launchkey-mk4` |
| **launchpad** | 1 | `launchpad-mk2` |
| **layout** | 1 | `layout-ctrl-keys` |
| **level** | 1 | `level-smoothing` |
| **light** | 1 | `light-theme` |
| **lines** | 1 | `lines-per-beat` |
| **logo** | 1 | `logo-removal` |
| **loop** | 1 | `loop-region-marker` |
| **lv2** | 1 | `lv2-real` |
| **lyrics** | 1 | `lyrics-files` |
| **marker** | 1 | `marker-shortcuts` |
| **memory** | 1 | `memory-usage` |
| **menu** | 1 | `menu-click-through` |
| **minimal** | 1 | `minimal-shortcut` |
| **missing** | 1 | `missing-files` |
| **mix** | 1 | `mix-fx` |
| **module** | 1 | `module-import` |
| **monitor** | 1 | `monitor-change` |
| **morning** | 1 | `morning-fx` |
| **mpk** | 1 | `mpk-mini-iv` |
| **mute** | 1 | `mute-selection` |
| **muted** | 1 | `muted-clip-notes` |
| **nes** | 1 | `nes-stereo` |
| **noise** | 1 | `noise-sequences` |
| **onset** | 1 | `onset-low-cut` |
| **organ** | 1 | `organ-bar-mods` |
| **outputs** | 1 | `outputs-row-resize` |
| **overlay** | 1 | `overlay-keys` |
| **pack** | 1 | `pack-download` |
| **panel** | 1 | `panel-keys` |
| **part** | 1 | `part-outputs` |
| **pc98** | 1 | `pc98-import` |
| **poly** | 1 | `poly-modulators` |
| **popped** | 1 | `popped-undo` |
| **preferences** | 1 | `preferences-scroll` |
| **preset** | 1 | `preset-card` |
| **preview** | 1 | `preview-thread-stack` |
| **projects** | 1 | `projects-folder` |
| **punch** | 1 | `punch-io` |
| **quantize** | 1 | `quantize-audition` |
| **quit** | 1 | `quit-mid-scan` |
| **raw** | 1 | `raw-clip-edits-tempo-map` |
| **rec** | 1 | `rec-maps` |
| **region** | 1 | `region-punch` |
| **relative** | 1 | `relative-paths` |
| **remote** | 1 | `remote-rename` |
| **reverb** | 1 | `reverb-card` |
| **ring** | 1 | `ring-past-clips` |
| **routing** | 1 | `routing-matrix` |
| **rt** | 1 | `rt-primitives` |
| **scale** | 1 | `scale-selection` |
| **scope** | 1 | `scope-tone` |
| **screen** | 1 | `screen-trace` |
| **select** | 1 | `select-all` |
| **selected** | 1 | `selected-track-input` |
| **settings** | 1 | `settings-folder` |
| **show** | 1 | `show-in-file-manager` |
| **shutdown** | 1 | `shutdown-log` |
| **side** | 1 | `side-bar-layout` |
| **sidechain** | 1 | `sidechain-follow` |
| **smooth** | 1 | `smooth-browsing` |
| **snapshot** | 1 | `snapshot-render` |
| **sound** | 1 | `sound-packs` |
| **store** | 1 | `store-tips` |
| **stretch** | 1 | `stretch-modes` |
| **sysex** | 1 | `sysex-setup` |
| **templates** | 1 | `templates-folder` |
| **toolbar** | 1 | `toolbar-layout` |
| **touch** | 1 | `touch-automation` |
| **transport** | 1 | `transport-bpm` |
| **tuning** | 1 | `tuning-rate-mods` |
| **user** | 1 | `user-profile-paths` |
| **value** | 1 | `value-tips` |
| **velocity** | 1 | `velocity-flow` |
| **view** | 1 | `view-windows` |
| **viewport** | 1 | `viewport-placement` |
| **voice** | 1 | `voice-fx` |
| **wheel** | 1 | `wheel-areas` |
| **window** | 1 | `window-place` |
| **wrap** | 1 | `wrap-instrument` |
| **x11** | 1 | `x11-file-drag` |
| **xy** | 1 | `xy-pad-card` |
| **z** | 1 | `z-expand-docks` |
| **zoom** | 1 | `zoom-to-selection` |

## 3. Остальные 289 флагов

### `--ab-*` (1)

`--ab-wav`

### `--allowed-*` (1)

`--allowed`

### `--append-*` (1)

`--append-system-prompt`

### `--au-*` (1)

`--au-probe`

### `--bank-*` (1)

`--bank`

### `--bench-*` (25)

`--bench` · `--bench-audio` · `--bench-audio-rate-mod` · `--bench-audio-streaming` · `--bench-clip-sync` · `--bench-devices` · `--bench-history` · `--bench-idle` · `--bench-instances` · `--bench-play` · `--bench-plugin-mix` · `--bench-plugin-unload` · `--bench-project` · `--bench-score` · `--bench-silent-tracks` · `--bench-snapshot` · `--bench-song-copy` · `--bench-stop` · `--bench-studio` · `--bench-studio-frame` · `--bench-template-cpu` · `--bench-template-project` · `--bench-template-state` · `--bench-template-switch` · `--bench-ui-play`

### `--build-*` (2)

`--build-gm-bank` · `--build-info`

### `--capture-*` (115)

`--capture` · `--capture-all-fx-cards` · `--capture-amp-sim` · `--capture-arm-contrast` · `--capture-audio-preferences` · `--capture-audio-to-midi` · `--capture-autoscroll` · `--capture-bands` · `--capture-button-sizes` · `--capture-category-folds` · `--capture-chaos-mod` · `--capture-chords` · `--capture-clean-drums` · `--capture-clip-inspector` · `--capture-clip-position` · `--capture-clip-stage` · `--capture-clips` · `--capture-console-fx` · `--capture-control-surface` · `--capture-custom-color` · `--capture-daybreak-card` · `--capture-db-scale` · `--capture-device-perf` · `--capture-device-picker` · `--capture-device-select` · `--capture-drum-pad-select` · `--capture-drum-pad-states` · `--capture-drumsplit` · `--capture-dsp-graph` · `--capture-dsp-perf` · `--capture-ember` · `--capture-eq-card` · `--capture-eq-linear` · `--capture-eq6` · `--capture-event-list` · `--capture-expansion-devices` · `--capture-expansions-card` · `--capture-export-clips` · `--capture-export-formats` · `--capture-expression-maps` · `--capture-fami-cards` · `--capture-flint` · `--capture-flint-pad` · `--capture-fm-device` · `--capture-frozen-clips` · `--capture-fx-card` · `--capture-gate` · `--capture-gm-card` · `--capture-graphic-eq` · `--capture-groove-popup` · `--capture-lane-ranges` · `--capture-lines-per-beat` · `--capture-memory-usage` · `--capture-midi-monitor` · `--capture-midi-monitor-device` · `--capture-mixer-colors` · `--capture-mixer-layout` · `--capture-mixer-slim` · `--capture-mods` · `--capture-morning-fx` · `--capture-new-song` · `--capture-new-track-drop` · `--capture-noise-editor` · `--capture-organ` · `--capture-output-routing` · `--capture-pack-art` · `--capture-panels` · `--capture-pattern-automation` · `--capture-pattern-editor` · `--capture-piano-note-edit` · `--capture-piano-pie` · `--capture-piano-ruler` · `--capture-piano-step-input` · `--capture-pie-over-master` · `--capture-plugin-asks` · `--capture-plugin-format-filter` · `--capture-plugin-presets` · `--capture-plugin-scan-report` · `--capture-project-save` · `--capture-psg49` · `--capture-punch` · `--capture-record-delay` · `--capture-release-notes` · `--capture-reverb-card` · `--capture-rotary` · `--capture-rpp-report` · `--capture-sampler` · `--capture-sampler-slices` · `--capture-save-dialog` · `--capture-scope` · `--capture-score` · `--capture-send-mod` · `--capture-shell` · `--capture-sid` · `--capture-sidechain-band` · `--capture-snarl` · `--capture-ssg` · `--capture-stereo-clips` · `--capture-take-editor` · `--capture-tempo-curve` · `--capture-test-tone` · `--capture-touch-surface` · `--capture-track-browse` · `--capture-track-groups` · `--capture-track-icons` · `--capture-track-numbers` · `--capture-track-presets` · `--capture-tracker` · `--capture-tracker-audio` · `--capture-tracker-automation` · `--capture-tracker-patterns` · `--capture-tuner` · `--capture-vis` · `--capture-voice-fx` · `--capture-wyvern`

### `--check-*` (1)

`--check`

### `--compare-*` (2)

`--compare-ftm-nsf` · `--compare-nsf-triangle`

### `--decode-*` (1)

`--decode-audio`

### `--dest-*` (1)

`--dest`

### `--disallowed-*` (1)

`--disallowed`

### `--expansions-*` (1)

`--expansions`

### `--export-*` (6)

`--export-audio` · `--export-expansion` · `--export-ftm` · `--export-midi` · `--export-nsf` · `--export-sid`

### `--fold-*` (1)

`--fold`

### `--ftm-*` (2)

`--ftm-to-rdaw` · `--ftm-trace`

### `--fuzz-*` (1)

`--fuzz-ui`

### `--fx-*` (1)

`--fx-golden`

### `--gm-*` (3)

`--gm-bank-presets` · `--gm-reference` · `--gm-soundfont-demo`

### `--gpu-*` (1)

`--gpu`

### `--ignore-*` (1)

`--ignore-user-config`

### `--import-*` (6)

`--import-ftm` · `--import-it` · `--import-mdx` · `--import-midi` · `--import-nsf` · `--import-sid`

### `--install-*` (1)

`--install-pack`

### `--json-*` (1)

`--json`

### `--keep-*` (1)

`--keep`

### `--link-*` (1)

`--link-preset-samples`

### `--list-*` (3)

`--list` · `--list-clap-presets` · `--list-expansions`

### `--log-*` (1)

`--log-mouse`

### `--make-*` (3)

`--make-automation-fixture` · `--make-factory-presets` · `--make-factory-templates`

### `--mcp-*` (1)

`--mcp-config`

### `--mdx-*` (1)

`--mdx-loudness`

### `--midi-*` (1)

`--midi-setup`

### `--new-*` (1)

`--new-target-project`

### `--no-*` (5)

`--no-cv3` · `--no-expansions` · `--no-preserve-timing` · `--no-such-mode` · `--no-vrc6`

### `--nofold-*` (1)

`--nofold`

### `--nsf-*` (6)

`--nsf-accuracy` · `--nsf-beat` · `--nsf-lengths` · `--nsf-live` · `--nsf-sounds` · `--nsf-writes`

### `--output-*` (1)

`--output-format`

### `--play-*` (1)

`--play`

### `--plugin-*` (1)

`--plugin-sandbox`

### `--preserve-*` (1)

`--preserve-timing`

### `--presets-*` (2)

`--presets` · `--presets-vib`

### `--print-*` (2)

`--print` · `--print-reply`

### `--probe-*` (34)

`--probe-ara-plugin` · `--probe-ara-print` · `--probe-asio-driver` · `--probe-audio-inputs` · `--probe-audio-outputs` · `--probe-bar-warp` · `--probe-beats` · `--probe-dawproject-import` · `--probe-export-midi` · `--probe-link-warp` · `--probe-lyrics` · `--probe-mod-timing` · `--probe-multi-out` · `--probe-outputs` · `--probe-pitch-detect` · `--probe-playback` · `--probe-plugin-asks` · `--probe-plugin-drag` · `--probe-plugin-editor-recreate` · `--probe-plugin-look` · `--probe-plugin-menu-real` · `--probe-plugin-popup` · `--probe-plugin-preset-drop` · `--probe-plugin-release-real` · `--probe-plugin-scale` · `--probe-plugin-state` · `--probe-plugin-tree` · `--probe-plugin-typed-values` · `--probe-project-media` · `--probe-rhythm` · `--probe-rpp-import` · `--probe-sidechain-follow` · `--probe-stage-scene` · `--probe-stretch-read`

### `--rdaw-*` (1)

`--rdaw`

### `--real-*` (1)

`--real`

### `--reference-*` (1)

`--reference-ftm`

### `--render-*` (11)

`--render` · `--render-ember-demo` · `--render-flint` · `--render-it-as` · `--render-psg49-demo` · `--render-sample-pack` · `--render-sid-demo` · `--render-slice-demo` · `--render-starter` · `--render-wav` · `--render-wyvern-demo`

### `--reset-*` (1)

`--reset-windows`

### `--restart-*` (1)

`--restart-after`

### `--resume-*` (1)

`--resume`

### `--rows-*` (1)

`--rows`

### `--save-*` (1)

`--save`

### `--scan-*` (1)

`--scan-plugins`

### `--score-*` (1)

`--score`

### `--seconds-*` (1)

`--seconds`

### `--session-*` (1)

`--session`

### `--shutdown-*` (1)

`--shutdown-log-child`

### `--sid-*` (3)

`--sid-fidelity` · `--sid-live` · `--sid-studio`

### `--skip-*` (1)

`--skip-git-repo-check`

### `--smoke-*` (1)

`--smoke-multiexport`

### `--speed-*` (1)

`--speed`

### `--startup-*` (1)

`--startup-crash-dialog`

### `--stress-*` (1)

`--stress-session`

### `--strict-*` (1)

`--strict-mcp-config`

### `--test-*` (1)

`--test-plugin-window`

### `--tools-*` (1)

`--tools`

### `--tracks-*` (1)

`--tracks`

### `--triangle-*` (2)

`--triangle-from` · `--triangle-octave`

### `--type-*` (1)

`--type`

### `--verbose-*` (1)

`--verbose`

### `--version-*` (1)

`--version`

### `--vrc6-*` (1)

`--vrc6`

### `--vrc7-*` (1)

`--vrc7-tone`

### `--vst3-*` (1)

`--vst3-probe`
