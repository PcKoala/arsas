# ARSAS — Road Surveillance Audit System (prototype)

A **frontend-only presentation prototype**. There is no backend or database: all
cameras, vehicles, events and accounts are demo data held in the browser, and
changes are lost when the page is reloaded.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and production build into dist/
```

## Demo sign-in

Sign in with an email and password, then enter the verification code. The
account decides the role; there is no role picker.

| Role     | Email                        | Password             | Can do                                                   |
| -------- | ---------------------------- | -------------------- | -------------------------------------------------------- |
| Admin    | `dewi.lestari@arsas.example` | `Admin-Demo-2026`    | Everything, including all Settings tabs                  |
| Operator | `andi.saputra@arsas.example` | `Operator-Demo-2026` | View everything; Settings → Simulation and Maintenance   |
| Viewer   | `rina.hartono@arsas.example` | `Viewer-Demo-2026`   | View only; no Settings                                   |

**Verification code (all accounts): `246810`**

- No email is actually sent; "Send a new code" only shows a message.
- After 5 wrong codes you are sent back to the sign-in step.
- Accounts and the code are defined in one place:
  [`src/config/demoAccounts.ts`](src/config/demoAccounts.ts). If you change them
  there, update this table too.

> These are demo credentials, checked in the browser and visible in the source.
> They are not a security measure. A real deployment needs server-side
> authentication and authorisation.

## Camera view

- Cameras without a stream address show an **animated traffic simulation**
  (canvas, no video files), seen from a camera on a pole about 6 m up, looking
  down the road (ETLE style). Every view is labelled "Simulation" and shows the
  camera ID, location, date and time, and speed limit.
- The scene follows the location type:
  - **Main road**: junction with stop line, zebra crossing and a traffic light
    cycle. Vehicles stop on red; a driver who runs it is flagged "RED LIGHT".
  - **Toll road**: wide carriageway, median barrier, sign gantry; no motorbikes.
  - **Toll gate**: booths under a "GERBANG TOL" canopy; vehicles slow through
    them and speed up towards the camera.
  - **School zone**: two-lane road, zebra crossing, school building and sign.
  - **Port**: container yard, warehouses and cranes; mostly trucks.
- Vehicles entering the detection area are boxed with a demo plate and speed;
  the box is red only for speeding (over the camera's limit) or a red-light
  violation.
- Offline cameras show "Feed unavailable"; cameras under maintenance show that.
- The simulation only animates while it is on screen and the tab is visible.
  With "reduce motion" turned on it shows a still picture that updates every
  few seconds.
- An Admin can set a stream address (HLS `.m3u8` or MP4) per camera in
  Settings → Cameras. A stream is shown as-is with only a "Live stream" label;
  nothing simulated is ever drawn over it. Only use streams you operate or are
  authorised to use.

## Map

MapLibre GL JS with the OpenFreeMap "liberty" style; map data © OpenStreetMap
contributors. Camera locations are real Jakarta places; everything recorded at
them is simulated.
