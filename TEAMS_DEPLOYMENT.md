# Special Event Operations in Microsoft Teams

Special Event Operations (`jonpedder/special-event-monitoring`, published at
`https://jonpedder.github.io/special-event-monitoring/`) can run as a Microsoft
Teams personal app and channel tab with a single ArcGIS sign-in.

## Configuration

| Area | Production |
| --- | --- |
| ArcGIS OAuth client | `2eURPxapfMdaZiS7` (`config.json`, `src/teams-oauth.js`) |
| Teams app | App ID in `teams-app/manifest.json`, named **Special Event Ops**, with a personal app and a channel tab |
| Browser storage | SDK namespace and storage keys use the `special-event-monitoring` prefix |
| Map tools | The Operations Map uses the `arcgis-zoom`, `arcgis-home`, `arcgis-layer-list`, `arcgis-basemap-gallery`, `arcgis-bookmarks` and `arcgis-expand` components instead of the deprecated widgets |
| Sign-in in Teams | The Teams host signs in once and renews the session (below). The Operations Map shows **Checking your ArcGIS session…** until the credential arrives; Settings stores browser preferences only and opens immediately |
| Data | Uses the production layers with full read/write functionality |

Standalone (outside Teams) the pages keep the existing browser sign-in and the
gate in `src/teams-gate.js` stays inactive. `aar-app.html` is the standalone
single-file build and is unchanged.

## Sign-in and session renewal

The Teams tab opens `teams-host.html`. It shows **Restoring your ArcGIS
session…**, signs in once with the ArcGIS authorization-code flow (PKCE) and
passes the credential in memory to the Operations Map and Settings pages, which
load in its iframe.

- The refresh token is limited to 12 hours, so users sign in about once a day.
- The host renews the access token before it expires and when the tab becomes
  visible, Teams resumes the app or a page asks for the credential.
- Signing out removes the saved state and revokes the refresh token.

Storage risk: pages on `jonpedder.github.io` share one browser origin, so any
page there could read the saved refresh token. The 12-hour limit and
revocation on sign-out reduce, but do not remove, that risk.

## OAuth redirect URIs

The production registration (`2eURPxapfMdaZiS7`) must include:

- `https://jonpedder.github.io/special-event-monitoring/teams-oauth-callback.html`
- `https://jonpedder.github.io/special-event-monitoring/oauth-callback.html` (standalone pop-up sign-in)
- `https://jonpedder.github.io/special-event-monitoring/`
- `https://jonpedder.github.io/special-event-monitoring/index.html`
- `https://jonpedder.github.io/special-event-monitoring/settings.html`

## Install in Teams

1. Zip `teams-app/manifest.json`, `teams-app/color.png` and
   `teams-app/outline.png` with the files at the ZIP root
   (`special-event-monitoring-teams.zip`).
2. In Teams, select **Apps** > **Manage your apps** > **Upload an app** >
   **Upload a custom app** (or ask a Teams admin to publish it to the
   organization), choose the ZIP and select **Add**.
3. In a channel select **+**, choose **Special Event Ops** and **Save**.
4. Select **Sign in with ArcGIS** and confirm the Operations Map opens.

## Verification checklist

1. **Navigation**: move between the Operations Map and Settings without
   another sign-in.
2. **Tab switching**: switch to other Teams tabs and back; the app restores
   without asking for sign-in.
3. **Map tools**: zoom, home, layers, basemaps and bookmarks (add and edit)
   work; playback, asset selection and CSV export behave as before.
4. **Console**: no ArcGIS deprecation warnings.
5. **Sign-out**: the header sign-out returns the tab to the sign-in card.