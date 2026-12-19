-- =============================================================================
-- 005_seed.sql: demonstration data (fictional cameras, vehicles and events on
-- real Jakarta roads), generated from src/data/mockData.ts. Run once, last,
-- on empty tables. Timestamps are WIB (+07:00). Ids are explicit, so each
-- identity sequence is moved past the highest id at the end.
-- Vehicle types 1-6 and event types 1-5 are the rows of the original database
-- seed; vehicle type 7 (SUV) and event types 6-9 are added by the app.
-- =============================================================================

BEGIN;

-- camera_locations (30)
INSERT INTO public.camera_locations (location_id, location_name, location_description, latitude, longitude, created_at, area, location_type)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'JORR Toll Road, Pondok Pinang', 'Jakarta Outer Ring Road at the Pondok Pinang interchange.', -6.27353, 106.76784, '2026-11-26T17:18:36+07:00', 'South Jakarta', 'Toll road'),
    (2, 'Tanjung Duren Toll Gate, Inner City Toll Road', 'Toll gate on the inner city toll road at Tanjung Duren.', -6.17314, 106.79048, '2026-11-26T17:18:36+07:00', 'West Jakarta', 'Toll gate'),
    (3, 'Jl. M.H. Thamrin, Bundaran HI', 'Main city-centre avenue at the Hotel Indonesia roundabout.', -6.19499, 106.82267, '2026-11-26T17:18:36+07:00', 'Central Jakarta', 'Main road'),
    (4, 'Tanjung Priok Port', 'Main freight port; heavy truck traffic at all hours.', -6.10456, 106.88055, '2026-11-26T17:18:36+07:00', 'North Jakarta', 'Port'),
    (5, 'Jl. H.R. Rasuna Said, Kuningan', 'Approach to the Kuningan underpass; monitored for speeding and wrong-way driving.', -6.22506, 106.83309, '2026-11-26T17:18:36+07:00', 'South Jakarta', 'Main road'),
    (6, 'Jl. Cikini Raya School Zone, Menteng', 'Low-speed zone outside schools during morning drop-off.', -6.19211, 106.83864, '2026-11-26T17:18:36+07:00', 'Central Jakarta', 'School zone'),
    (7, 'Cililitan Toll Gate, Jagorawi Toll Road', 'Toll gate at the start of the Jagorawi toll road.', -6.27484, 106.87299, '2026-11-26T17:18:36+07:00', 'East Jakarta', 'Toll gate'),
    (8, 'Jl. Casablanca Raya, Tebet', 'Busy main road below the Casablanca flyover.', -6.22501, 106.84187, '2026-11-26T17:18:36+07:00', 'South Jakarta', 'Main road'),
    (9, 'Jl. Medan Merdeka Barat, Gambir', 'Main road along the west side of the National Monument.', -6.17717, 106.82303, '2026-11-26T17:18:36+07:00', 'Central Jakarta', 'Main road'),
    (10, 'Senayan Toll Gate, Inner City Toll Road', 'Toll gate on the inner city toll road at Senayan.', -6.21608, 106.80985, '2026-11-26T17:18:36+07:00', 'Central Jakarta', 'Toll gate'),
    (11, 'Jl. Kramat Raya, Senen', 'Main road between Senen and Salemba.', -6.18711, 106.84533, '2026-11-26T17:18:36+07:00', 'Central Jakarta', 'Main road'),
    (12, 'SMAN 1 Jakarta School Zone, Jl. Budi Utomo', 'School zone outside SMA Negeri 1 Jakarta.', -6.16643, 106.83756, '2026-11-26T17:18:36+07:00', 'Central Jakarta', 'School zone'),
    (13, 'Kelapa Gading Toll Gate', 'Toll gate on the Kelapa Gading toll interchange.', -6.15783, 106.90069, '2026-11-26T17:18:36+07:00', 'North Jakarta', 'Toll gate'),
    (14, 'Jl. Boulevard Kelapa Gading', 'Shopping-district main road near Mal Kelapa Gading.', -6.1574, 106.90837, '2026-11-26T17:18:36+07:00', 'North Jakarta', 'Main road'),
    (15, 'Jl. Pluit Raya, Penjaringan', 'Main road through Pluit towards the coast.', -6.12698, 106.79326, '2026-11-26T17:18:36+07:00', 'North Jakarta', 'Main road'),
    (16, 'Koja Container Terminal Gate', 'Container terminal entrance at Koja; port trucks only.', -6.10284, 106.89522, '2026-11-26T17:18:36+07:00', 'North Jakarta', 'Port'),
    (17, 'SMAN 13 Jakarta School Zone, Koja', 'School zone outside SMA Negeri 13 Jakarta.', -6.11925, 106.89488, '2026-11-26T17:18:36+07:00', 'North Jakarta', 'School zone'),
    (18, 'Kebon Jeruk Toll Gate, Jakarta–Tangerang Toll Road', 'Toll gate on the Jakarta–Tangerang toll road.', -6.18998, 106.76906, '2026-11-26T17:18:36+07:00', 'West Jakarta', 'Toll gate'),
    (19, 'Jl. Daan Mogot, Cengkareng', 'Main road to Tangerang through Cengkareng.', -6.15334, 106.72345, '2026-11-26T17:18:36+07:00', 'West Jakarta', 'Main road'),
    (20, 'Jl. Panjang, Kebon Jeruk', 'Main road through Kebon Jeruk.', -6.22643, 106.77193, '2026-11-26T17:18:36+07:00', 'West Jakarta', 'Main road'),
    (21, 'Jl. Gajah Mada, Taman Sari', 'Main road from Harmoni towards Kota Tua.', -6.14323, 106.815, '2026-11-26T17:18:36+07:00', 'West Jakarta', 'Main road'),
    (22, 'SMAN 78 Jakarta School Zone, Kemanggisan', 'School zone outside SMA Negeri 78 Jakarta.', -6.19174, 106.7829, '2026-11-26T17:18:36+07:00', 'West Jakarta', 'School zone'),
    (23, 'Jl. Jenderal Sudirman, Bundaran Senayan', 'Main avenue at the Senayan roundabout.', -6.22788, 106.80098, '2026-11-26T17:18:36+07:00', 'South Jakarta', 'Main road'),
    (24, 'SMAN 70 Jakarta School Zone, Bulungan', 'School zone outside SMA Negeri 70 Jakarta.', -6.2415, 106.79683, '2026-11-26T17:18:36+07:00', 'South Jakarta', 'School zone'),
    (25, 'Lenteng Agung Toll Gate', 'Toll gate on the Depok–Antasari toll road.', -6.30126, 106.83547, '2026-11-26T17:18:36+07:00', 'South Jakarta', 'Toll gate'),
    (26, 'Jl. D.I. Panjaitan, Cawang', 'Main road north of the Cawang interchange.', -6.24079, 106.87809, '2026-11-26T17:18:36+07:00', 'East Jakarta', 'Main road'),
    (27, 'Jl. Jatinegara Barat', 'Main road beside Jatinegara market and station.', -6.22467, 106.86557, '2026-11-26T17:18:36+07:00', 'East Jakarta', 'Main road'),
    (28, 'Pulo Gadung Bus Terminal, Jl. Bekasi Raya', 'Bus terminal entrance on Jl. Bekasi Raya.', -6.18324, 106.90829, '2026-11-26T17:18:36+07:00', 'East Jakarta', 'Main road'),
    (29, 'SMAN 14 Jakarta School Zone, Cililitan', 'School zone outside SMA Negeri 14 Jakarta.', -6.25655, 106.86786, '2026-11-26T17:18:36+07:00', 'East Jakarta', 'School zone'),
    (30, 'Jl. Pemuda, Rawamangun', 'Main road through Rawamangun.', -6.19353, 106.88605, '2026-11-26T17:18:36+07:00', 'East Jakarta', 'Main road');

-- cameras (30)
INSERT INTO public.cameras (camera_id, camera_name, location_description, latitude, longitude, installation_date, camera_status, created_at, location_id, speed_limit_kmh, stream_url)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'CAM-01 JORR Pondok Pinang', 'JORR Toll Road, Pondok Pinang', -6.27353, 106.76784, '2025-03-14', 'ACTIVE', '2026-11-26T17:18:36+07:00', 1, 100, ''),
    (2, 'CAM-02 Tanjung Duren Toll Gate', 'Tanjung Duren Toll Gate, Inner City Toll Road', -6.17314, 106.79048, '2025-04-02', 'ACTIVE', '2026-11-26T17:18:36+07:00', 2, 80, ''),
    (3, 'CAM-03 Bundaran HI', 'Jl. M.H. Thamrin, Bundaran HI', -6.19499, 106.82267, '2025-01-19', 'ACTIVE', '2026-11-26T17:18:36+07:00', 3, 50, ''),
    (4, 'CAM-04 Tanjung Priok Port', 'Tanjung Priok Port', -6.10456, 106.88055, '2025-05-27', 'ACTIVE', '2026-11-26T17:18:36+07:00', 4, 60, ''),
    (5, 'CAM-05 Rasuna Said Kuningan', 'Jl. H.R. Rasuna Said, Kuningan', -6.22506, 106.83309, '2025-02-11', 'ACTIVE', '2026-11-26T17:18:36+07:00', 5, 60, ''),
    (6, 'CAM-06 Cikini School Zone', 'Jl. Cikini Raya School Zone, Menteng', -6.19211, 106.83864, '2024-11-08', 'MAINTENANCE', '2026-11-26T17:18:36+07:00', 6, 30, ''),
    (7, 'CAM-07 Cililitan Toll Gate', 'Cililitan Toll Gate, Jagorawi Toll Road', -6.27484, 106.87299, '2025-06-15', 'ACTIVE', '2026-11-26T17:18:36+07:00', 7, 100, ''),
    (8, 'CAM-08 Casablanca', 'Jl. Casablanca Raya, Tebet', -6.22501, 106.84187, '2024-09-22', 'INACTIVE', '2026-11-26T17:18:36+07:00', 8, 60, ''),
    (9, 'CAM-09 Medan Merdeka Barat', 'Jl. Medan Merdeka Barat, Gambir', -6.17717, 106.82303, '2025-07-01', 'ACTIVE', '2026-11-26T17:18:36+07:00', 9, 50, ''),
    (10, 'CAM-10 Senayan Toll Gate', 'Senayan Toll Gate, Inner City Toll Road', -6.21608, 106.80985, '2025-07-09', 'ACTIVE', '2026-11-26T17:18:36+07:00', 10, 80, ''),
    (11, 'CAM-11 Kramat Raya', 'Jl. Kramat Raya, Senen', -6.18711, 106.84533, '2025-07-21', 'ACTIVE', '2026-11-26T17:18:36+07:00', 11, 50, ''),
    (12, 'CAM-12 Budi Utomo School Zone', 'SMAN 1 Jakarta School Zone, Jl. Budi Utomo', -6.16643, 106.83756, '2025-08-04', 'ACTIVE', '2026-11-26T17:18:36+07:00', 12, 30, ''),
    (13, 'CAM-13 Kelapa Gading Toll Gate', 'Kelapa Gading Toll Gate', -6.15783, 106.90069, '2025-08-12', 'ACTIVE', '2026-11-26T17:18:36+07:00', 13, 80, ''),
    (14, 'CAM-14 Kelapa Gading Boulevard', 'Jl. Boulevard Kelapa Gading', -6.1574, 106.90837, '2025-08-19', 'ACTIVE', '2026-11-26T17:18:36+07:00', 14, 50, ''),
    (15, 'CAM-15 Pluit Raya', 'Jl. Pluit Raya, Penjaringan', -6.12698, 106.79326, '2025-08-26', 'ACTIVE', '2026-11-26T17:18:36+07:00', 15, 50, ''),
    (16, 'CAM-16 Koja Container Terminal', 'Koja Container Terminal Gate', -6.10284, 106.89522, '2025-09-02', 'ACTIVE', '2026-11-26T17:18:36+07:00', 16, 40, ''),
    (17, 'CAM-17 Koja School Zone', 'SMAN 13 Jakarta School Zone, Koja', -6.11925, 106.89488, '2025-09-09', 'ACTIVE', '2026-11-26T17:18:36+07:00', 17, 30, ''),
    (18, 'CAM-18 Kebon Jeruk Toll Gate', 'Kebon Jeruk Toll Gate, Jakarta–Tangerang Toll Road', -6.18998, 106.76906, '2025-09-16', 'ACTIVE', '2026-11-26T17:18:36+07:00', 18, 80, ''),
    (19, 'CAM-19 Daan Mogot', 'Jl. Daan Mogot, Cengkareng', -6.15334, 106.72345, '2025-09-23', 'MAINTENANCE', '2026-11-26T17:18:36+07:00', 19, 60, ''),
    (20, 'CAM-20 Jalan Panjang', 'Jl. Panjang, Kebon Jeruk', -6.22643, 106.77193, '2025-09-30', 'ACTIVE', '2026-11-26T17:18:36+07:00', 20, 50, ''),
    (21, 'CAM-21 Gajah Mada', 'Jl. Gajah Mada, Taman Sari', -6.14323, 106.815, '2025-10-07', 'ACTIVE', '2026-11-26T17:18:36+07:00', 21, 50, ''),
    (22, 'CAM-22 Kemanggisan School Zone', 'SMAN 78 Jakarta School Zone, Kemanggisan', -6.19174, 106.7829, '2025-10-14', 'ACTIVE', '2026-11-26T17:18:36+07:00', 22, 30, ''),
    (23, 'CAM-23 Bundaran Senayan', 'Jl. Jenderal Sudirman, Bundaran Senayan', -6.22788, 106.80098, '2025-10-21', 'ACTIVE', '2026-11-26T17:18:36+07:00', 23, 60, ''),
    (24, 'CAM-24 Bulungan School Zone', 'SMAN 70 Jakarta School Zone, Bulungan', -6.2415, 106.79683, '2025-10-28', 'ACTIVE', '2026-11-26T17:18:36+07:00', 24, 30, ''),
    (25, 'CAM-25 Lenteng Agung Toll Gate', 'Lenteng Agung Toll Gate', -6.30126, 106.83547, '2025-11-04', 'ACTIVE', '2026-11-26T17:18:36+07:00', 25, 80, ''),
    (26, 'CAM-26 D.I. Panjaitan Cawang', 'Jl. D.I. Panjaitan, Cawang', -6.24079, 106.87809, '2025-11-11', 'ACTIVE', '2026-11-26T17:18:36+07:00', 26, 60, ''),
    (27, 'CAM-27 Jatinegara Barat', 'Jl. Jatinegara Barat', -6.22467, 106.86557, '2025-11-18', 'INACTIVE', '2026-11-26T17:18:36+07:00', 27, 50, ''),
    (28, 'CAM-28 Pulo Gadung', 'Pulo Gadung Bus Terminal, Jl. Bekasi Raya', -6.18324, 106.90829, '2025-11-25', 'ACTIVE', '2026-11-26T17:18:36+07:00', 28, 50, ''),
    (29, 'CAM-29 Cililitan School Zone', 'SMAN 14 Jakarta School Zone, Cililitan', -6.25655, 106.86786, '2025-12-02', 'ACTIVE', '2026-11-26T17:18:36+07:00', 29, 30, ''),
    (30, 'CAM-30 Pemuda Rawamangun', 'Jl. Pemuda, Rawamangun', -6.19353, 106.88605, '2025-12-05', 'ACTIVE', '2026-11-26T17:18:36+07:00', 30, 50, '');

-- camera_status_logs (30)
INSERT INTO public.camera_status_logs (status_log_id, camera_id, camera_status, status_changed_at, notes)
OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (2, 2, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (3, 3, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (4, 4, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (5, 5, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (6, 6, 'MAINTENANCE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (7, 7, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (8, 8, 'INACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (9, 9, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (10, 10, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (11, 11, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (12, 12, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (13, 13, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (14, 14, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (15, 15, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (16, 16, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (17, 17, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (18, 18, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (19, 19, 'MAINTENANCE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (20, 20, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (21, 21, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (22, 22, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (23, 23, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (24, 24, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (25, 25, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (26, 26, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (27, 27, 'INACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (28, 28, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (29, 29, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status'),
    (30, 30, 'ACTIVE', '2026-11-26T17:18:36+07:00', 'Initial status');

-- vehicle_types (7)
INSERT INTO public.vehicle_types (vehicle_type_id, type_name, description)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'CAR', 'Passenger cars'),
    (2, 'MOTORCYCLE', 'Motorcycles and scooters'),
    (3, 'TRUCK', 'Commercial trucks'),
    (4, 'BUS', 'Passenger buses'),
    (5, 'VAN', 'Passenger and cargo vans'),
    (6, 'OTHER', 'Other vehicle categories'),
    (7, 'SUV', 'Sport utility vehicles');

-- vehicles (19)
INSERT INTO public.vehicles (vehicle_id, simulated_identifier, vehicle_type_id, vehicle_brand, vehicle_model, vehicle_color, created_at, notes, is_watchlisted)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'B 1921 KJA', 1, 'BMW', '330i', 'Black', '2026-11-26T17:18:36+07:00', 'Watchlist — repeated speeding', true),
    (2, 'B 9812 PQA', 5, 'Daihatsu', 'Gran Max', 'White', '2026-11-26T17:18:36+07:00', 'City government vehicle', false),
    (3, 'B 9104 UIX', 3, 'Hino', '500 Series', 'Silver', '2026-11-26T17:18:36+07:00', 'Hazardous cargo permit — port access', false),
    (4, 'D 4820 ABM', 7, 'Toyota', 'Fortuner', 'Navy Blue', '2026-11-26T17:18:36+07:00', 'Reported stolen — police report #994', false),
    (5, 'B 5512 TJD', 1, 'Toyota', 'Avanza', 'Gray', '2026-11-26T17:18:36+07:00', 'No issues on record', false),
    (6, 'B 3304 WBR', 2, 'Kawasaki', 'Ninja ZX-25R', 'Red', '2026-11-26T17:18:36+07:00', 'Watchlist — dangerous riding', true),
    (7, 'B 2088 SLV', 7, 'Hyundai', 'Ioniq 5', 'Forest Green', '2026-11-26T17:18:36+07:00', 'Electric vehicle — exempt from odd-even rule', false),
    (8, 'L 6619 UP', 3, 'Mitsubishi', 'Fuso Fighter', 'Blue', '2026-11-26T17:18:36+07:00', 'Registered port freight carrier', false),
    (9, 'B 1557 PQD', 1, 'Toyota', 'Vios', 'White', '2026-11-26T17:18:36+07:00', 'City inspection vehicle', false),
    (10, 'F 7741 RA', 5, 'Toyota', 'HiAce', 'Charcoal', '2026-11-26T17:18:36+07:00', 'Licensed courier service', false),
    (11, 'B 8119 KSA', 7, 'Mitsubishi', 'Pajero Sport', 'Black', '2026-11-26T17:18:36+07:00', 'Transit security patrol', false),
    (12, 'B 3602 SPA', 1, 'Honda', 'City', 'Silver', '2026-11-26T17:18:36+07:00', 'Expired registration', false),
    (13, 'B 6991 VZA', 1, 'Honda', 'Civic Type R', 'Red', '2026-11-26T17:18:36+07:00', NULL, false),
    (14, 'B 2448 HJK', 1, 'Toyota', 'Vios', 'White', '2026-11-26T17:18:36+07:00', NULL, false),
    (15, 'B 9120 WXA', 3, 'Isuzu', 'Giga', 'White', '2026-11-26T17:18:36+07:00', NULL, false),
    (16, 'B 883 ZOE', 7, 'Porsche', 'Cayenne', 'Slate', '2026-11-26T17:18:36+07:00', NULL, false),
    (17, 'B 2417 TKS', 1, 'Toyota', 'Avanza', 'White', '2026-11-26T17:18:36+07:00', NULL, false),
    (18, 'B 6630 UJR', 2, 'Honda', 'Vario 160', 'Red', '2026-11-26T17:18:36+07:00', NULL, false),
    (19, 'B 1188 NAV', 7, 'Mitsubishi', 'Pajero Sport', 'Black', '2026-11-26T17:18:36+07:00', NULL, false);

-- event_types (9)
INSERT INTO public.event_types (event_type_id, type_name, description, severity)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'SPEEDING', 'Vehicle exceeded the configured speed limit', 'HIGH'),
    (2, 'VEHICLE_DETECTED', 'A vehicle was detected by a camera', 'INFO'),
    (3, 'CAMERA_OFFLINE', 'A camera became unavailable', 'MEDIUM'),
    (4, 'UNUSUAL_ACTIVITY', 'An unusual traffic event was detected', 'MEDIUM'),
    (5, 'OTHER', 'Other traffic-related events', 'INFO'),
    (6, 'WATCHLIST_MATCH', 'Plate matches a vehicle on the watchlist or with a registry note.', 'MEDIUM'),
    (7, 'WRONG_WAY', 'Vehicle driving against the direction of traffic.', 'CRITICAL'),
    (8, 'RED_LIGHT', 'Vehicle crossed the stop line while the traffic light was red.', 'HIGH'),
    (9, 'MOVEMENT_DETECTED', 'Camera detected movement in a monitored lane.', 'LOW');

-- simulator_sessions (3)
INSERT INTO public.simulator_sessions (session_id, session_name, session_description, start_time, end_time, session_status, simulation_config, notes)
OVERRIDING SYSTEM VALUE VALUES
    (40, 'Overnight port traffic #40', NULL, '2026-12-10T02:00:00+07:00', '2026-12-10T05:30:00+07:00', 'STOPPED', '{}'::jsonb, NULL),
    (41, 'Early morning camera check #41', NULL, '2026-12-10T06:00:00+07:00', '2026-12-10T07:45:00+07:00', 'STOPPED', '{}'::jsonb, NULL),
    (42, 'Morning rush hour #42', NULL, '2026-12-10T08:00:00+07:00', NULL, 'RUNNING', '{}'::jsonb, NULL);

-- vehicle_detections (21)
INSERT INTO public.vehicle_detections (detection_id, camera_id, vehicle_type, vehicle_brand, vehicle_model, vehicle_color, detection_time, travel_direction, detected_speed, recognition_confidence, additional_data, vehicle_id, vehicle_type_id, session_id)
OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'CAR', 'BMW', '330i', 'Black', '2026-12-10T08:04:18+07:00', 'Eastbound', 128, 98.6, '{}'::jsonb, 1, 1, 42),
    (2, 2, 'VAN', 'Daihatsu', 'Gran Max', 'White', '2026-12-10T08:09:42+07:00', 'Eastbound', 74, 96.4, '{}'::jsonb, 2, 5, 42),
    (3, 4, 'TRUCK', 'Hino', '500 Series', 'Silver', '2026-12-10T08:14:05+07:00', 'Northbound', 58, 97.1, '{}'::jsonb, 3, 3, 42),
    (4, 3, 'SUV', 'Toyota', 'Fortuner', 'Navy Blue', '2026-12-10T08:19:33+07:00', 'Northbound', 64, 99.2, '{}'::jsonb, 4, 7, 42),
    (5, 5, 'MOTORCYCLE', 'Kawasaki', 'Ninja ZX-25R', 'Red', '2026-12-10T08:25:12+07:00', 'Southbound', 89, 91.4, '{}'::jsonb, 6, 2, 42),
    (6, 1, 'CAR', 'Toyota', 'Avanza', 'Gray', '2026-12-10T08:30:40+07:00', 'Eastbound', 96, 97.8, '{}'::jsonb, 5, 1, 42),
    (7, 7, 'CAR', 'Honda', 'Civic Type R', 'Red', '2026-12-10T08:36:15+07:00', 'Southbound', 142, 96.7, '{}'::jsonb, 13, 1, 42),
    (8, 2, 'SUV', 'Hyundai', 'Ioniq 5', 'Forest Green', '2026-12-10T08:42:51+07:00', 'Eastbound', 79, 98.5, '{}'::jsonb, 7, 7, 42),
    (9, 5, 'CAR', 'Toyota', 'Vios', 'White', '2026-12-10T08:49:09+07:00', 'Northbound', 54, 95.2, '{"wrongWay":true}'::jsonb, 14, 1, 42),
    (10, 4, 'TRUCK', 'Mitsubishi', 'Fuso Fighter', 'Blue', '2026-12-10T08:55:27+07:00', 'Northbound', 55, 97.4, '{}'::jsonb, 8, 3, 42),
    (11, 3, 'CAR', 'Toyota', 'Vios', 'White', '2026-12-10T09:03:44+07:00', 'Southbound', 47, 99.1, '{}'::jsonb, 9, 1, 42),
    (12, 1, 'CAR', 'BMW', '330i', 'Black', '2026-12-10T09:11:08+07:00', 'Westbound', 134, 98.9, '{}'::jsonb, 1, 1, 42),
    (13, 7, 'VAN', 'Toyota', 'HiAce', 'Charcoal', '2026-12-10T09:18:55+07:00', 'Southbound', 94, 95.8, '{}'::jsonb, 10, 5, 42),
    (14, 2, 'CAR', 'Honda', 'City', 'Silver', '2026-12-10T09:26:19+07:00', 'Westbound', 98, 94.6, '{}'::jsonb, 12, 1, 42),
    (15, 6, 'SUV', 'Mitsubishi', 'Pajero Sport', 'Black', '2026-12-10T09:32:02+07:00', 'Northbound', 28, 98.1, '{}'::jsonb, 11, 7, 42),
    (16, 4, 'TRUCK', 'Isuzu', 'Giga', 'White', '2026-12-10T09:41:11+07:00', 'Southbound', 76, 93.5, '{}'::jsonb, 15, 3, 42),
    (17, 3, 'MOTORCYCLE', 'Kawasaki', 'Ninja ZX-25R', 'Red', '2026-12-10T09:48:37+07:00', 'Eastbound', 74, 89.2, '{}'::jsonb, 6, 2, 42),
    (18, 7, 'SUV', 'Porsche', 'Cayenne', 'Slate', '2026-12-10T09:55:20+07:00', 'Southbound', 138, 97.9, '{}'::jsonb, 16, 7, 42),
    (19, 3, 'CAR', 'Toyota', 'Avanza', 'White', '2026-12-10T09:12:37+07:00', 'Northbound', 46, 97.2, '{}'::jsonb, 17, 1, 42),
    (20, 5, 'MOTORCYCLE', 'Honda', 'Vario 160', 'Red', '2026-12-10T09:31:05+07:00', 'Southbound', 41, 94.4, '{}'::jsonb, 18, 2, 42),
    (21, 9, 'SUV', 'Mitsubishi', 'Pajero Sport', 'Black', '2026-12-10T09:47:52+07:00', 'Northbound', 53, 98.1, '{}'::jsonb, 19, 7, 42);

-- detection_media (34)
INSERT INTO public.detection_media (media_id, detection_id, media_type, media_reference, captured_at, description)
OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 'IMAGE', 'EVD_20261210_080418_CAM01.jpg', '2026-12-10T08:04:18+07:00', 'Plate capture'),
    (2, 1, 'VIDEO', 'CLIP_20261210_080418_CAM01.mp4', '2026-12-10T08:04:18+07:00', 'Violation clip'),
    (3, 2, 'IMAGE', 'EVD_20261210_080942_CAM02.jpg', '2026-12-10T08:09:42+07:00', 'Plate capture'),
    (4, 3, 'IMAGE', 'EVD_20261210_081405_CAM04.jpg', '2026-12-10T08:14:05+07:00', 'Plate capture'),
    (5, 4, 'IMAGE', 'EVD_20261210_081933_CAM03.jpg', '2026-12-10T08:19:33+07:00', 'Plate capture'),
    (6, 4, 'VIDEO', 'CLIP_20261210_081933_CAM03.mp4', '2026-12-10T08:19:33+07:00', 'Violation clip'),
    (7, 5, 'IMAGE', 'EVD_20261210_082512_CAM05.jpg', '2026-12-10T08:25:12+07:00', 'Plate capture'),
    (8, 5, 'VIDEO', 'CLIP_20261210_082512_CAM05.mp4', '2026-12-10T08:25:12+07:00', 'Violation clip'),
    (9, 6, 'IMAGE', 'EVD_20261210_083040_CAM01.jpg', '2026-12-10T08:30:40+07:00', 'Plate capture'),
    (10, 7, 'IMAGE', 'EVD_20261210_083615_CAM07.jpg', '2026-12-10T08:36:15+07:00', 'Plate capture'),
    (11, 7, 'VIDEO', 'CLIP_20261210_083615_CAM07.mp4', '2026-12-10T08:36:15+07:00', 'Violation clip'),
    (12, 8, 'IMAGE', 'EVD_20261210_084251_CAM02.jpg', '2026-12-10T08:42:51+07:00', 'Plate capture'),
    (13, 9, 'IMAGE', 'EVD_20261210_084909_CAM05.jpg', '2026-12-10T08:49:09+07:00', 'Plate capture'),
    (14, 9, 'VIDEO', 'CLIP_20261210_084909_CAM05.mp4', '2026-12-10T08:49:09+07:00', 'Violation clip'),
    (15, 10, 'IMAGE', 'EVD_20261210_085527_CAM04.jpg', '2026-12-10T08:55:27+07:00', 'Plate capture'),
    (16, 11, 'IMAGE', 'EVD_20261210_090344_CAM03.jpg', '2026-12-10T09:03:44+07:00', 'Plate capture'),
    (17, 12, 'IMAGE', 'EVD_20261210_091108_CAM01.jpg', '2026-12-10T09:11:08+07:00', 'Plate capture'),
    (18, 12, 'VIDEO', 'CLIP_20261210_091108_CAM01.mp4', '2026-12-10T09:11:08+07:00', 'Violation clip'),
    (19, 13, 'IMAGE', 'EVD_20261210_091855_CAM07.jpg', '2026-12-10T09:18:55+07:00', 'Plate capture'),
    (20, 14, 'IMAGE', 'EVD_20261210_092619_CAM02.jpg', '2026-12-10T09:26:19+07:00', 'Plate capture'),
    (21, 14, 'VIDEO', 'CLIP_20261210_092619_CAM02.mp4', '2026-12-10T09:26:19+07:00', 'Violation clip'),
    (22, 15, 'IMAGE', 'EVD_20261210_093202_CAM06.jpg', '2026-12-10T09:32:02+07:00', 'Plate capture'),
    (23, 16, 'IMAGE', 'EVD_20261210_094111_CAM04.jpg', '2026-12-10T09:41:11+07:00', 'Plate capture'),
    (24, 16, 'VIDEO', 'CLIP_20261210_094111_CAM04.mp4', '2026-12-10T09:41:11+07:00', 'Violation clip'),
    (25, 17, 'IMAGE', 'EVD_20261210_094837_CAM03.jpg', '2026-12-10T09:48:37+07:00', 'Plate capture'),
    (26, 17, 'VIDEO', 'CLIP_20261210_094837_CAM03.mp4', '2026-12-10T09:48:37+07:00', 'Violation clip'),
    (27, 18, 'IMAGE', 'EVD_20261210_095520_CAM07.jpg', '2026-12-10T09:55:20+07:00', 'Plate capture'),
    (28, 18, 'VIDEO', 'CLIP_20261210_095520_CAM07.mp4', '2026-12-10T09:55:20+07:00', 'Violation clip'),
    (29, 19, 'IMAGE', 'EVD_20261210_091237_CAM03.jpg', '2026-12-10T09:12:37+07:00', 'Plate capture'),
    (30, 19, 'VIDEO', 'CLIP_20261210_091237_CAM03.mp4', '2026-12-10T09:12:37+07:00', 'Violation clip'),
    (31, 20, 'IMAGE', 'EVD_20261210_093105_CAM05.jpg', '2026-12-10T09:31:05+07:00', 'Plate capture'),
    (32, 20, 'VIDEO', 'CLIP_20261210_093105_CAM05.mp4', '2026-12-10T09:31:05+07:00', 'Violation clip'),
    (33, 21, 'IMAGE', 'EVD_20261210_094752_CAM09.jpg', '2026-12-10T09:47:52+07:00', 'Plate capture'),
    (34, 21, 'VIDEO', 'CLIP_20261210_094752_CAM09.mp4', '2026-12-10T09:47:52+07:00', 'Violation clip');

-- traffic_events (26)
INSERT INTO public.traffic_events (event_id, detection_id, camera_id, event_type, description, event_time, event_type_id)
OVERRIDING SYSTEM VALUE VALUES
    (1, 1, 1, 'SPEEDING', 'B 1921 KJA recorded at 128 km/h in a 100 km/h zone (28 km/h over).', '2026-12-10T08:04:18+07:00', 1),
    (2, 1, 1, 'WATCHLIST_MATCH', 'B 1921 KJA is on the watchlist for repeated speeding.', '2026-12-10T08:04:19+07:00', 6),
    (3, 2, 2, 'VEHICLE_DETECTED', 'City government van B 9812 PQA passed at 74 km/h.', '2026-12-10T08:09:42+07:00', 2),
    (4, 3, 4, 'WATCHLIST_MATCH', 'Hazardous cargo permit for truck B 9104 UIX confirmed at the port gate.', '2026-12-10T08:14:05+07:00', 6),
    (5, 4, 3, 'WATCHLIST_MATCH', 'Stolen vehicle D 4820 ABM (police report #994) seen at Bundaran HI.', '2026-12-10T08:19:33+07:00', 6),
    (6, 4, 3, 'SPEEDING', 'D 4820 ABM recorded at 64 km/h in a 50 km/h zone.', '2026-12-10T08:19:34+07:00', 1),
    (7, 5, 5, 'SPEEDING', 'Motorcycle B 3304 WBR recorded at 89 km/h in a 60 km/h zone.', '2026-12-10T08:25:12+07:00', 1),
    (8, NULL, 8, 'CAMERA_OFFLINE', 'Casablanca camera stopped sending video.', '2026-12-10T08:27:00+07:00', 3),
    (9, 6, 1, 'VEHICLE_DETECTED', 'Car B 5512 TJD passed within the speed limit (96 km/h).', '2026-12-10T08:30:40+07:00', 2),
    (10, 7, 7, 'SPEEDING', 'B 6991 VZA recorded at 142 km/h in a 100 km/h zone (42 km/h over).', '2026-12-10T08:36:15+07:00', 1),
    (11, 8, 2, 'MOVEMENT_DETECTED', 'Movement recorded in lane 2 for B 2088 SLV.', '2026-12-10T08:42:51+07:00', 9),
    (12, 9, 5, 'WRONG_WAY', 'B 2448 HJK entered the Kuningan Underpass against the traffic.', '2026-12-10T08:49:09+07:00', 7),
    (13, 10, 4, 'VEHICLE_DETECTED', 'Freight truck L 6619 UP passed in lane 1 at 55 km/h.', '2026-12-10T08:55:27+07:00', 2),
    (14, 11, 3, 'MOVEMENT_DETECTED', 'Movement across the roundabout recorded for B 1557 PQD.', '2026-12-10T09:03:44+07:00', 9),
    (15, 12, 1, 'SPEEDING', 'Repeat offender B 1921 KJA recorded at 134 km/h.', '2026-12-10T09:11:08+07:00', 1),
    (16, 12, 1, 'WATCHLIST_MATCH', 'Second watchlist match for B 1921 KJA within 70 minutes.', '2026-12-10T09:11:09+07:00', 6),
    (17, 13, 7, 'VEHICLE_DETECTED', 'Courier van F 7741 RA passed the toll gate at 94 km/h.', '2026-12-10T09:18:55+07:00', 2),
    (18, 14, 2, 'SPEEDING', 'B 3602 SPA recorded at 98 km/h in an 80 km/h zone (registration expired).', '2026-12-10T09:26:19+07:00', 1),
    (19, 15, 6, 'MOVEMENT_DETECTED', 'Patrol vehicle B 8119 KSA passed before the camera went into maintenance.', '2026-12-10T09:32:02+07:00', 9),
    (20, 16, 4, 'SPEEDING', 'Truck B 9120 WXA recorded at 76 km/h in a 60 km/h zone.', '2026-12-10T09:41:11+07:00', 1),
    (21, 17, 3, 'SPEEDING', 'Watchlist motorcycle B 3304 WBR recorded at 74 km/h in a 50 km/h zone.', '2026-12-10T09:48:37+07:00', 1),
    (22, 18, 7, 'SPEEDING', 'B 883 ZOE recorded at 138 km/h in a 100 km/h zone.', '2026-12-10T09:55:20+07:00', 1),
    (23, NULL, 27, 'CAMERA_OFFLINE', 'Jatinegara Barat camera stopped sending video.', '2026-12-10T08:52:00+07:00', 3),
    (24, 19, 3, 'RED_LIGHT', 'B 2417 TKS crossed the stop line at Bundaran HI 3 s after the light turned red.', '2026-12-10T09:12:37+07:00', 8),
    (25, 20, 5, 'RED_LIGHT', 'B 6630 UJR crossed the stop line at Rasuna Said Kuningan 4 s after the light turned red.', '2026-12-10T09:31:05+07:00', 8),
    (26, 21, 9, 'RED_LIGHT', 'B 1188 NAV crossed the stop line at Medan Merdeka Barat 5 s after the light turned red.', '2026-12-10T09:47:52+07:00', 8);

-- camera_maintenance (8)
INSERT INTO public.camera_maintenance (maintenance_id, camera_id, maintenance_type, description, maintenance_date, completion_date, maintenance_status, technician_name, notes)
OVERRIDING SYSTEM VALUE VALUES
    (1, 6, 'Lens cleaning and night-vision adjustment', NULL, '2026-12-10T09:00:00+07:00', NULL, 'IN_PROGRESS', 'D. Kurniawan', 'Fitting a sun-glare shield and installing a software update.'),
    (2, 8, 'Network cable and power supply replacement', NULL, '2026-12-10T09:00:00+07:00', NULL, 'PENDING', 'R. Hidayat', 'Repair crew assigned to the Casablanca roadside cabinet.'),
    (3, 1, 'Speed sensor accuracy check', NULL, '2026-12-08T09:00:00+07:00', '2026-12-08T15:00:00+07:00', 'COMPLETED', 'D. Kurniawan', 'Speed readings confirmed accurate to within 1 km/h.'),
    (4, 4, 'Weatherproof housing repair', NULL, '2026-12-06T09:00:00+07:00', '2026-12-06T15:00:00+07:00', 'COMPLETED', 'S. Putri', 'Replaced a corroded seal caused by salt air at the port.'),
    (5, 5, 'Low-light image adjustment', NULL, '2026-12-04T09:00:00+07:00', '2026-12-04T15:00:00+07:00', 'COMPLETED', 'R. Hidayat', 'Improved plate readability at the underpass entrance.'),
    (6, 3, 'Quarterly software check', NULL, '2026-12-14T09:00:00+07:00', NULL, 'PENDING', 'S. Putri', 'Routine update of plate recognition software.'),
    (7, 19, 'Camera housing replacement', NULL, '2026-12-10T09:00:00+07:00', NULL, 'IN_PROGRESS', 'S. Putri', 'Housing cracked after a truck strike on the pole.'),
    (8, 27, 'Power supply check', NULL, '2026-12-11T09:00:00+07:00', NULL, 'PENDING', 'R. Hidayat', 'Camera lost power during the morning; crew booked for tomorrow.');

-- Next generated id follows the highest seeded id.
SELECT setval(pg_get_serial_sequence('public.camera_locations', 'location_id'), (SELECT max(location_id) FROM public.camera_locations));
SELECT setval(pg_get_serial_sequence('public.cameras', 'camera_id'), (SELECT max(camera_id) FROM public.cameras));
SELECT setval(pg_get_serial_sequence('public.camera_status_logs', 'status_log_id'), (SELECT max(status_log_id) FROM public.camera_status_logs));
SELECT setval(pg_get_serial_sequence('public.vehicle_types', 'vehicle_type_id'), (SELECT max(vehicle_type_id) FROM public.vehicle_types));
SELECT setval(pg_get_serial_sequence('public.vehicles', 'vehicle_id'), (SELECT max(vehicle_id) FROM public.vehicles));
SELECT setval(pg_get_serial_sequence('public.event_types', 'event_type_id'), (SELECT max(event_type_id) FROM public.event_types));
SELECT setval(pg_get_serial_sequence('public.simulator_sessions', 'session_id'), (SELECT max(session_id) FROM public.simulator_sessions));
SELECT setval(pg_get_serial_sequence('public.vehicle_detections', 'detection_id'), (SELECT max(detection_id) FROM public.vehicle_detections));
SELECT setval(pg_get_serial_sequence('public.detection_media', 'media_id'), (SELECT max(media_id) FROM public.detection_media));
SELECT setval(pg_get_serial_sequence('public.traffic_events', 'event_id'), (SELECT max(event_id) FROM public.traffic_events));
SELECT setval(pg_get_serial_sequence('public.camera_maintenance', 'maintenance_id'), (SELECT max(maintenance_id) FROM public.camera_maintenance));

COMMIT;
