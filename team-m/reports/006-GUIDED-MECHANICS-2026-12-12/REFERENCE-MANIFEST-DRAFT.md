# REFERENCE MANIFEST · DRAFT · 2026-12-12

**Status:** DRAFT, not approved for metric experiments.
**Source:** read-only listing and SHA calculation from `C:\Users\nikit\Desktop\Референсы`.
**Hard rule:** files were not moved, renamed, copied or modified. 006 must not access Desktop files without explicit OWNER-approved allowlist.

---

## Purpose

This manifest separates:

- application ZIP loaded into isolated browser;
- vocal reference stem on disk;
- MIDI melody reference on disk;
- provenance and validation status.

A file pair existing on disk does not prove correct alignment, timebase or annotation validity.

---

## Track · Metallica — The Unforgiven II

```json
{
  "trackId": "METALLICA-UNFORGIVEN-II",
  "displayName": "Metallica — The Unforgiven II",
  "applicationState": {
    "loadedInIsolatedBrowser": true,
    "screenshot": "screenshots/079-reimport-again.png",
    "screenshotSha256": "5f86385046cdf7d37936e71d72c454fdc1edcd0e7810c4837043d47f7cd37b8d",
    "catalogRowVisible": true,
    "zipUploadPath": "PORT → file chooser → setFiles",
    "zipSha256": "FULL_SHA_NOT_AVAILABLE",
    "zipShaPrefixSeenInReport": "5dd8a15b…",
    "dragDrop": "FORBIDDEN for large ZIP: page crash observed"
  },
  "vocalReference": {
    "path": "C:/Users/nikit/Desktop/Референсы/Metallica - The Unforgiven II_vocals.mp3",
    "sha256": "875b92756902bdbc76cb2d977c153f643f2e2f7f581ee0be61d8cf784f6780a2",
    "sampleRate": null,
    "channels": null,
    "durationSec": null,
    "validationStatus": "HASHED_ONLY"
  },
  "midiReference": {
    "path": "C:/Users/nikit/Desktop/Референсы/Metallica - The Unforgiven II_vocals Melody - Metallica - The Unforgiven II_vocals Melody.mid",
    "sha256": "878993026ef79ecdaaaba9013ce42ce95156fdc8330b73df8718fb09b727ed0b",
    "timebase": null,
    "noteCount": null,
    "alignmentStatus": "NOT-VERIFIED",
    "validationStatus": "HASHED_ONLY"
  },
  "alignment": {
    "offsetMs": null,
    "status": "NOT-VERIFIED",
    "method": null
  },
  "referenceDefects": {
    "status": "NOT-AUDITED",
    "knownRisk": "reference can contain octave flips; agreement is not correctness"
  },
  "usage": {
    "allowedNow": ["bootstrap", "infrastructure pilot", "UI mechanics"],
    "notAllowedNow": ["Pitch quality conclusion", "acceptance gate", "parameter tuning"]
  }
}
```

---

## Other files seen in `Референсы`

Read-only listing only; not hashed in this pass:

- `one-step-closer._bs6stem_mt_0_vocals_[mvsep.com].mp3` + MIDI;
- `with-you._bs6stem_mt_0_vocals_.mp3` + MIDI;
- `papercut._bs6stem_mt_0_vocals_[mvsep.com].mp3` + MIDI;
- `points-of-authority._bs6stem_mt_0_vocals_[mvsep.com].mp3` + MIDI;
- `in-the-end._bs6stem_mt_0_vocals.mp3` + MIDI;
- `10-from-the-inside._bs6stem_mt_0_vocals.mp3` + MIDI;
- `Linkin Park - Breaking the Habit_vocals.mp3` + MIDI;
- `Linkin Park - Crawling_vocals.mp3` + MIDI.

All require SHA, sample rate, duration, alignment and validation status before use.

---

## Required before any metric experiment

- OWNER-approved allowlist for reference files;
- full ZIP SHA for the exact uploaded archive;
- sample rate, channels and duration for every stem;
- MIDI timebase and note count;
- offset/alignment status;
- reference defect audit;
- tuning/holdout split by source and vocalist.
