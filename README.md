# ARSAS — Road Surveillance Audit System (prototype)

A frontend prototype backed by **Supabase** (Postgres, Auth and row level
security). The browser talks to Supabase directly with supabase-js; there is no
custom backend. Cameras, vehicles and events are simulated data on real Jakarta
roads.

## Set up the database

Run the files in `db/migrations/` once, in order, in the Supabase SQL editor of
an empty project:

| File               | What it does                                                        |
| ------------------ | ------------------------------------------------------------------- |
| `001_schema.sql`   | Tables, keys and indexes (from the team's database dump)             |
| `002_changes.sql`  | `traffic_events.camera_id`, extra columns, two database functions    |
| `003_auth.sql`     | `profiles` (name, badge, role) and the sign-up trigger              |
| `004_rls.sql`      | Row level security: who may read and write what                     |
| `005_seed.sql`     | Demonstration data                                                  |

## Configure the app

Copy `.env.example` to `.env` and fill in the project URL and the **anon /
publishable** key (Supabase → Project Settings → API). Never put the
service_role / secret key in `.env`: everything in `VITE_` variables is sent
to the browser, and the app refuses to start with a secret key.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and production build into dist/
```

## Accounts and roles

- Anyone can create an account (name, email, password) from the login screen.
  A new account has **no role** and sees only "Your account is waiting for
  access" until an Admin gives it one in **Settings → Users**.
- The first Admin is set once in the SQL editor, after signing up:

  ```sql
  UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
  ```

| Role     | Can do                                                                  |
| -------- | ----------------------------------------------------------------------- |
| Admin    | Everything: master data, all Settings tabs, user roles (not their own)  |
| Operator | View everything; run simulations, record maintenance, set camera status |
| Viewer   | View only                                                               |

- Roles are read from `public.profiles`, never from data the user can edit,
  and enforced by the database (`004_rls.sql`), not only by the screens.
- Users are signed out after 15 minutes without mouse, keyboard or touch input.
- If Supabase asks new users to confirm their email (Authentication →
  Providers → Email), they sign in after opening the confirmation link.

## Simulation

Settings → Simulation starts a session (a `simulator_sessions` row). Each
"Add simulated vehicle" writes a detection, its evidence image and a traffic
event in one transaction. At most one vehicle is saved every 3 seconds; a few
extra clicks wait in a queue. Stopping the session sets its end time.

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
