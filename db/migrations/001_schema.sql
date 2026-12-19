-- =============================================================================
-- 001_schema.sql: tables, keys and indexes from
-- db/test_db_localhost-2026_12_10_17_00_44-dump.sql, cleaned for Supabase:
-- no psql \restrict lines, no session SETs, no OWNER TO, no sample data
-- (sample data is in 005_seed.sql). Run once, first.
-- =============================================================================

BEGIN;

--
-- Name: camera_locations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.camera_locations (
    location_id bigint NOT NULL,
    location_name character varying(100) NOT NULL,
    location_description text,
    latitude numeric(10,7),
    longitude numeric(10,7),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);

--
-- Name: camera_locations_location_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.camera_locations ALTER COLUMN location_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.camera_locations_location_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: camera_maintenance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.camera_maintenance (
    maintenance_id bigint NOT NULL,
    camera_id bigint NOT NULL,
    maintenance_type character varying(100) NOT NULL,
    description text,
    maintenance_date timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completion_date timestamp with time zone,
    maintenance_status character varying(20) DEFAULT 'PENDING'::character varying,
    technician_name character varying(100),
    notes text,
    CONSTRAINT camera_maintenance_maintenance_status_check CHECK (((maintenance_status)::text = ANY ((ARRAY['PENDING'::character varying, 'IN_PROGRESS'::character varying, 'COMPLETED'::character varying])::text[])))
);

--
-- Name: camera_maintenance_maintenance_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.camera_maintenance ALTER COLUMN maintenance_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.camera_maintenance_maintenance_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: camera_status_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.camera_status_logs (
    status_log_id bigint NOT NULL,
    camera_id bigint NOT NULL,
    camera_status character varying(20) NOT NULL,
    status_changed_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    notes text,
    CONSTRAINT camera_status_logs_camera_status_check CHECK (((camera_status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'MAINTENANCE'::character varying])::text[])))
);

--
-- Name: camera_status_logs_status_log_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.camera_status_logs ALTER COLUMN status_log_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.camera_status_logs_status_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: cameras; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cameras (
    camera_id bigint NOT NULL,
    camera_name character varying(100) NOT NULL,
    location_description text NOT NULL,
    latitude numeric(10,7),
    longitude numeric(10,7),
    installation_date date,
    camera_status character varying(20) DEFAULT 'ACTIVE'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    location_id bigint,
    speed_limit_kmh numeric(6,2),
    CONSTRAINT cameras_camera_status_check CHECK (((camera_status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'MAINTENANCE'::character varying])::text[])))
);

--
-- Name: cameras_camera_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.cameras ALTER COLUMN camera_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.cameras_camera_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: detection_media; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.detection_media (
    media_id bigint NOT NULL,
    detection_id bigint NOT NULL,
    media_type character varying(20) NOT NULL,
    media_reference text NOT NULL,
    captured_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    description text,
    CONSTRAINT detection_media_media_type_check CHECK (((media_type)::text = ANY ((ARRAY['IMAGE'::character varying, 'VIDEO'::character varying])::text[])))
);

--
-- Name: detection_media_media_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.detection_media ALTER COLUMN media_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.detection_media_media_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: event_types; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.event_types (
    event_type_id bigint NOT NULL,
    type_name character varying(50) NOT NULL,
    description text,
    severity character varying(20) DEFAULT 'INFO'::character varying,
    CONSTRAINT event_types_severity_check CHECK (((severity)::text = ANY ((ARRAY['INFO'::character varying, 'LOW'::character varying, 'MEDIUM'::character varying, 'HIGH'::character varying, 'CRITICAL'::character varying])::text[])))
);

--
-- Name: event_types_event_type_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.event_types ALTER COLUMN event_type_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.event_types_event_type_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: simulator_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.simulator_sessions (
    session_id bigint NOT NULL,
    session_name character varying(100) NOT NULL,
    session_description text,
    start_time timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    end_time timestamp with time zone,
    session_status character varying(20) DEFAULT 'RUNNING'::character varying,
    simulation_config jsonb DEFAULT '{}'::jsonb,
    notes text,
    CONSTRAINT simulator_sessions_session_status_check CHECK (((session_status)::text = ANY ((ARRAY['RUNNING'::character varying, 'STOPPED'::character varying, 'COMPLETED'::character varying, 'FAILED'::character varying])::text[])))
);

--
-- Name: simulator_sessions_session_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.simulator_sessions ALTER COLUMN session_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.simulator_sessions_session_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: traffic_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.traffic_events (
    event_id bigint NOT NULL,
    detection_id bigint NOT NULL,
    event_type character varying(50) NOT NULL,
    description text,
    event_time timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    event_type_id bigint
);

--
-- Name: traffic_events_event_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.traffic_events ALTER COLUMN event_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.traffic_events_event_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: vehicle_detections; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.vehicle_detections (
    detection_id bigint NOT NULL,
    camera_id bigint NOT NULL,
    license_plate_encrypted bytea,
    vehicle_type character varying(50),
    vehicle_brand character varying(50),
    vehicle_model character varying(50),
    vehicle_color character varying(30),
    detection_time timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    travel_direction character varying(20),
    detected_speed numeric(6,2),
    recognition_confidence numeric(5,2),
    evidence_reference text,
    additional_data jsonb DEFAULT '{}'::jsonb,
    vehicle_id bigint,
    vehicle_type_id bigint,
    session_id bigint,
    CONSTRAINT valid_speed CHECK (((detected_speed IS NULL) OR (detected_speed >= (0)::numeric))),
    CONSTRAINT vehicle_detections_recognition_confidence_check CHECK (((recognition_confidence >= (0)::numeric) AND (recognition_confidence <= (100)::numeric)))
);

--
-- Name: vehicle_detections_detection_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.vehicle_detections ALTER COLUMN detection_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.vehicle_detections_detection_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: vehicle_types; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.vehicle_types (
    vehicle_type_id bigint NOT NULL,
    type_name character varying(50) NOT NULL,
    description text
);

--
-- Name: vehicle_types_vehicle_type_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.vehicle_types ALTER COLUMN vehicle_type_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.vehicle_types_vehicle_type_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: vehicles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.vehicles (
    vehicle_id bigint NOT NULL,
    simulated_identifier character varying(50) NOT NULL,
    vehicle_type_id bigint,
    vehicle_brand character varying(50),
    vehicle_model character varying(50),
    vehicle_color character varying(30),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    notes text
);

--
-- Name: vehicles_vehicle_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.vehicles ALTER COLUMN vehicle_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.vehicles_vehicle_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

--
-- Name: camera_locations camera_locations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.camera_locations
    ADD CONSTRAINT camera_locations_pkey PRIMARY KEY (location_id);

--
-- Name: camera_maintenance camera_maintenance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.camera_maintenance
    ADD CONSTRAINT camera_maintenance_pkey PRIMARY KEY (maintenance_id);

--
-- Name: camera_status_logs camera_status_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.camera_status_logs
    ADD CONSTRAINT camera_status_logs_pkey PRIMARY KEY (status_log_id);

--
-- Name: cameras cameras_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cameras
    ADD CONSTRAINT cameras_pkey PRIMARY KEY (camera_id);

--
-- Name: detection_media detection_media_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detection_media
    ADD CONSTRAINT detection_media_pkey PRIMARY KEY (media_id);

--
-- Name: event_types event_types_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.event_types
    ADD CONSTRAINT event_types_pkey PRIMARY KEY (event_type_id);

--
-- Name: event_types event_types_type_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.event_types
    ADD CONSTRAINT event_types_type_name_key UNIQUE (type_name);

--
-- Name: simulator_sessions simulator_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.simulator_sessions
    ADD CONSTRAINT simulator_sessions_pkey PRIMARY KEY (session_id);

--
-- Name: traffic_events traffic_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.traffic_events
    ADD CONSTRAINT traffic_events_pkey PRIMARY KEY (event_id);

--
-- Name: vehicle_detections vehicle_detections_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle_detections
    ADD CONSTRAINT vehicle_detections_pkey PRIMARY KEY (detection_id);

--
-- Name: vehicle_types vehicle_types_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle_types
    ADD CONSTRAINT vehicle_types_pkey PRIMARY KEY (vehicle_type_id);

--
-- Name: vehicle_types vehicle_types_type_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle_types
    ADD CONSTRAINT vehicle_types_type_name_key UNIQUE (type_name);

--
-- Name: vehicles vehicles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicles
    ADD CONSTRAINT vehicles_pkey PRIMARY KEY (vehicle_id);

--
-- Name: vehicles vehicles_simulated_identifier_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicles
    ADD CONSTRAINT vehicles_simulated_identifier_key UNIQUE (simulated_identifier);

--
-- Name: idx_camera_location; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_camera_location ON public.cameras USING btree (location_id);

--
-- Name: idx_camera_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_camera_status ON public.cameras USING btree (camera_status);

--
-- Name: idx_detection_camera; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detection_camera ON public.vehicle_detections USING btree (camera_id);

--
-- Name: idx_detection_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detection_session ON public.vehicle_detections USING btree (session_id);

--
-- Name: idx_detection_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detection_time ON public.vehicle_detections USING btree (detection_time);

--
-- Name: idx_detection_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detection_type ON public.vehicle_detections USING btree (vehicle_type_id);

--
-- Name: idx_detection_vehicle; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_detection_vehicle ON public.vehicle_detections USING btree (vehicle_id);

--
-- Name: idx_event_detection; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_event_detection ON public.traffic_events USING btree (detection_id);

--
-- Name: idx_event_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_event_type ON public.traffic_events USING btree (event_type_id);

--
-- Name: idx_maintenance_camera; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maintenance_camera ON public.camera_maintenance USING btree (camera_id);

--
-- Name: idx_media_detection; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_media_detection ON public.detection_media USING btree (detection_id);

--
-- Name: idx_session_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_session_status ON public.simulator_sessions USING btree (session_status);

--
-- Name: idx_status_camera; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_status_camera ON public.camera_status_logs USING btree (camera_id);

--
-- Name: idx_traffic_event_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_traffic_event_time ON public.traffic_events USING btree (event_time);

--
-- Name: idx_traffic_event_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_traffic_event_type ON public.traffic_events USING btree (event_type);

--
-- Name: idx_vehicle_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_vehicle_type ON public.vehicles USING btree (vehicle_type_id);

--
-- Name: camera_maintenance camera_maintenance_camera_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.camera_maintenance
    ADD CONSTRAINT camera_maintenance_camera_id_fkey FOREIGN KEY (camera_id) REFERENCES public.cameras(camera_id);

--
-- Name: camera_status_logs camera_status_logs_camera_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.camera_status_logs
    ADD CONSTRAINT camera_status_logs_camera_id_fkey FOREIGN KEY (camera_id) REFERENCES public.cameras(camera_id);

--
-- Name: cameras cameras_location_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cameras
    ADD CONSTRAINT cameras_location_id_fkey FOREIGN KEY (location_id) REFERENCES public.camera_locations(location_id);

--
-- Name: detection_media detection_media_detection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.detection_media
    ADD CONSTRAINT detection_media_detection_id_fkey FOREIGN KEY (detection_id) REFERENCES public.vehicle_detections(detection_id) ON DELETE CASCADE;

--
-- Name: vehicle_detections fk_camera; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle_detections
    ADD CONSTRAINT fk_camera FOREIGN KEY (camera_id) REFERENCES public.cameras(camera_id);

--
-- Name: traffic_events fk_detection; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.traffic_events
    ADD CONSTRAINT fk_detection FOREIGN KEY (detection_id) REFERENCES public.vehicle_detections(detection_id);

--
-- Name: vehicle_detections fk_detection_session; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle_detections
    ADD CONSTRAINT fk_detection_session FOREIGN KEY (session_id) REFERENCES public.simulator_sessions(session_id);

--
-- Name: traffic_events traffic_events_event_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.traffic_events
    ADD CONSTRAINT traffic_events_event_type_id_fkey FOREIGN KEY (event_type_id) REFERENCES public.event_types(event_type_id);

--
-- Name: vehicle_detections vehicle_detections_vehicle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle_detections
    ADD CONSTRAINT vehicle_detections_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(vehicle_id);

--
-- Name: vehicle_detections vehicle_detections_vehicle_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicle_detections
    ADD CONSTRAINT vehicle_detections_vehicle_type_id_fkey FOREIGN KEY (vehicle_type_id) REFERENCES public.vehicle_types(vehicle_type_id);

--
-- Name: vehicles vehicles_vehicle_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vehicles
    ADD CONSTRAINT vehicles_vehicle_type_id_fkey FOREIGN KEY (vehicle_type_id) REFERENCES public.vehicle_types(vehicle_type_id);

COMMIT;
