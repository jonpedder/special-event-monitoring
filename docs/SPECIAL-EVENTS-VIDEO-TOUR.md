# Special Events Audit video-aligned guided tour

## Review record

- **Video:** `Special Events Audit.mp4` (authorized Esri SharePoint/Stream page)
- **Duration:** 4:32 (media duration reported as 272.142 seconds)
- **Reviewed:** 2026-12-30
- **Captions/transcript:** unavailable. The player explicitly reported, “This video doesn't contain closed captions.” The text track contained no cues.
- **Review method:** direct visual review in the authenticated SharePoint player, including coarse and transition-focused contact sheets. Temporary contact-sheet overlays were removed, and the normal player was restored at 0:00 in a paused state.
- **Limit:** with no captions or transcript, chapter intent and wording below are inferred from visible screen activity, not quoted narration. Fine-grained pointer actions may not be represented.

## Video-to-tour mapping

The implementation is declarative in `guided-tour.mjs`. Timestamps are references, not links and not automatic video playback.

| Step | Video | Chapter | Observed activity / intent | Current target | Tour behavior |
|---:|:---:|---|---|---|---|
| 1 | 00:00 | Orientation | Supporting item/solution information | Settings **Guided tour** launcher | Explains current, view-only scope |
| 2 | 00:35 | Operations view | Enter the monitoring app | Header/identity context | Cross-page resume to Operations Map |
| 3 | 00:43 | Filter | Event filter | Event selector | Points only; does not select |
| 4 | 00:54 | Filter | Time/filter controls | Date filter and fields | Notes current all-dates option |
| 5 | 01:03 | Filter | Apply filter | Apply | Never invokes the query |
| 6 | 01:12 | Map review | Review mapped event assets | Operations map | Explains observed trails versus routes |
| 7 | 01:20 | Workflow design | Workflow Manager diagram | Asset/workflow panel | Relates design to visible delivery status |
| 8 | 01:45 | Workflow design | Asset-oriented workflow | Asset list | Leaves selection manual |
| 9 | 02:25 | Workflow design | Workflow configuration/status | Timeline and summary | Explains status and “Not required” |
| 10 | 02:35 | Current audit app | Headline audit metrics | KPI row | Reconciliation guidance |
| 11 | 02:49 | Current audit app | Focused map review | Return to filtered extent | Safe existing-state reset; not auto-run |
| 12 | 03:02 | Current audit app | Map navigation | Zoom/map fallback | Notes current component-based tools |
| 13 | 03:18 | Playback | Animated audit reconstruction | Play | Never starts playback |
| 14 | 03:28 | Playback | Inspect a playback moment | Time slider | Leaves slider unchanged |
| 15 | 03:38 | Playback | Adjust replay cadence | Speed slider/label | Presentation-only explanation |
| 16 | 03:48 | Playback | View movement direction | Endpoint legend/map | Explains gold origin and cyan destination |
| 17 | 03:58 | Review | Inspect one asset | Summary/timeline | Visible evidence and scope |
| 18 | 04:07 | Review | Export/report area | Export CSV | Manual-only warning; never downloads |
| 19 | 04:14 | Current safeguards | Current app controls | Settings/Help control | Explains browser-local configuration |
| 20 | 04:18 | Current safeguards | Supporting/settings information | Settings page | Cross-page finish and post-video additions |

## Current capabilities preserved

The tour does not recreate the older interface shown in the recording. It preserves and explains capabilities that now exist in production:

- explicit authenticated identity and sign-out;
- date filtering on/off with all-date history support;
- five audit KPIs and client-computed movement distance;
- all-asset and single-asset playback without changing the operator's map viewpoint;
- movement origin/destination arrows;
- ArcGIS Maps SDK 5.1 map components for Zoom, Home, Layers, Basemaps, and Bookmarks;
- automatic refresh guidance and browser-local defaults;
- current Workflow Manager delivery status in asset summaries and timelines;
- Microsoft Teams authentication handoff.

## Narration

Narration uses only the browser Web Speech API. It is **off by default** and all visible instructions are complete without audio.

- Every step has a reviewed, conversational narration script.
- Default selection prefers a same-language Mark voice whose name includes Natural, Neural, Enhanced, or Premium; then another same-language Mark; then another same-language/default voice.
- A user-selected voice always wins while it remains available.
- Voice controls provide **Preview voice** and **Replay step**.
- Speech rate is fixed at a calm 0.95×.
- Only `enabled`, `voiceName`, and `rate` are stored in the app-specific local preference. No narration text, audio, identity, or microphone data is stored.
- Speech is cancelled before a new utterance, on step changes, Back/Next, cross-page navigation, Exit, Finish, Escape, `pagehide`, and `beforeunload`.
- Unsupported browsers show a visible fallback message and retain the full written tour.

Browser and operating-system voice inventories vary. A Mark voice is preferred, not guaranteed. After a cross-page navigation, autoplay rules may require the operator to select **Replay step**.

## Interaction and safety contract

The nonmodal tour uses `aria-modal="false"`, bounded 10-second target waits, selector/fallback/function target support, missing-target guidance, progress and timestamps, Back/Next/Finish/Exit/Escape, focus restoration, responsive placement, and reduced-motion behavior. Cross-page position is stored in session storage and cleared on exit or finish.

The tour may highlight controls and navigate between the app's own Operations Map and Settings pages. It deliberately does **not** automatically:

- create or update an audit record;
- create, advance, approve, close, or otherwise act on a Workflow Manager job;
- save, edit, delete, submit, share, upload, or open a file picker;
- geocode, route, enrich, analyze, generate a report, or initiate a billable request;
- invoke Apply, Refresh, Play, Export, the Event Operations Planner, or map-analysis controls;
- request location, microphone, camera, or other sensitive permissions.

Controls that could query, download, edit, or navigate to an editing app are explained but remain manual operator decisions.

## Maintenance

When the UI changes:

1. Update target selectors and fallbacks in `TOUR_STEPS`.
2. Keep timestamps in nondecreasing video order and retain 15–25 steps.
3. Keep a complete `narration` string on every step.
4. Do not add a `before` hook that calls production operations; safe reveal actions must remain allowlisted and presentation-only.
5. Run `npm test`, `npm run build`, `npm run verify`, and `git diff --check`.
