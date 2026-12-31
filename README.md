# Fani Aqfal wireframes

Open **Fani-Aqfal.html** directly in a browser for the standalone version. Download the file before opening it from GitHub. All images, fonts and the viewer are embedded. The Next.js version uses the same canvas and assets.

| Role | Registered routes | Flow boards | Screen states |
| --- | ---: | ---: | ---: |
| Customer | 45 | 8 | 109 |
| Technician | 41 | 7 | 100 |

## Explore

Choose a role and a flow. Drag to pan, use the zoom controls or wheel, and choose **Fit** to see a whole board. Toggle **Wiring** to hide connections. Solid lines trace the main sequence. Dashed branches show related actions and alternate states.

Select a phone to inspect the full capture, scroll long forms, follow destinations, download a WebP, or select **Show flow** to switch boards. Use the arrow keys to browse and Escape to close. **All screens** searches the selected role. The copy button copies a direct link when hosted, or a screen reference when offline.

In the technician viewer, open **Job requests** and follow **Pending bids** to review the My bids shortcut. From **Earnings**, inspect the weekly, monthly and all-time totals, follow cash or online payments to transaction details, and open the linked support form.

## Coverage and limits

The [source snapshot](https://github.com/NikkiAbot/faniaqfal/tree/2b94f13f7c326ead79fddcbaf467ee31dd2a4d69) supplies the customer and technician components. The gallery contains 418 light and dark captures, including forms, pickers, sheets, confirmations, error cases and workflow stages. Most captures use English, with Arabic overview examples. The viewer presents static captures with navigable links. It does not run the native apps or connect to live services.

Booking, tracking and job maps show Leaflet views of Riyadh with map data [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The unavailable-map state intentionally shows the address fallback. No tile requests are needed to open the viewer.

Screens are rendered with React Native Web, fixture data, simulated permissions and controlled application state. Long scroll views are stitched for inspection. Route coverage checks verify each registered route has a capture. They cannot establish every possible input, system dialog, device rendering or backend outcome.

## Development

Use Node.js 22 or later and npm. Run `npm ci`, then `npm run dev` for Next.js. Run `npm run typecheck` and `npm run build` to verify the production build.

- `npm run manifest` regenerates the graph from `tools/flows.cjs` and `tools/manifest.cjs`.
- `npm run offline` builds the standalone HTML after viewer or capture changes.
- `npm run check` verifies route coverage, both image sets, navigation, wire labels, mobile controls, and offline image decoding. Set `CHROME_PATH` to a Chromium executable or install the matching Playwright browser with `npx playwright-core install chromium`.

Only capture regeneration requires the separate source checkout. Clone the linked repository into `../faniaqfal-wireframe-source` at the revision above. Run `npm run capture` from this project with Chromium available and network access for the visible map tiles. The renderer transforms the source in memory. Set the environment variable `SMOKE=1` and run `node tools/render.cjs` to exercise both apps’ tab bars in both themes without writing captures. Clear the variable before regenerating. Recheck the fixture transforms and graph if the source changes. Run `npm run offline` and `npm run check` after regenerating.
