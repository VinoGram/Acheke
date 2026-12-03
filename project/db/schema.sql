-- Acheke Food Bazar 2026 — Neon schema

CREATE TABLE IF NOT EXISTS registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number int NOT NULL,
  ticket_code text NOT NULL UNIQUE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  package text NOT NULL DEFAULT 'general',
  checked_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS registrations_ticket_number_key
  ON registrations (ticket_number);

CREATE OR REPLACE FUNCTION register_ticket(p_full_name text, p_email text, p_phone text, p_package text)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
  v_count int;
  v_code text;
  v_ticket registrations;
BEGIN
  IF p_full_name IS NULL OR btrim(p_full_name) = '' THEN
    RAISE EXCEPTION 'Please enter your full name';
  END IF;
  IF p_email IS NULL OR btrim(p_email) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Please enter a valid email address';
  END IF;
  IF p_phone IS NULL OR btrim(p_phone) = '' THEN
    RAISE EXCEPTION 'Please enter your phone number';
  END IF;
  IF p_package NOT IN ('general', 'student') THEN
    RAISE EXCEPTION 'Please choose a valid package';
  END IF;

  PERFORM pg_advisory_xact_lock(748291065);

  SELECT count(*) INTO v_count FROM registrations;
  IF v_count >= 200 THEN
    RAISE EXCEPTION 'Registration is full - all 200 spots for Acheke Food Bazar 2026 have been taken';
  END IF;

  LOOP
    v_code := 'AFB2026-';
    FOR i IN 1..6 LOOP
      v_code := v_code || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', floor(random() * 31)::int + 1, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM registrations WHERE ticket_code = v_code);
  END LOOP;

  INSERT INTO registrations (ticket_number, ticket_code, full_name, email, phone, package)
  VALUES (v_count + 1, v_code, btrim(p_full_name), btrim(p_email), btrim(p_phone), p_package)
  RETURNING * INTO v_ticket;

  RETURN json_build_object(
    'ticket_number', v_ticket.ticket_number,
    'ticket_code', v_ticket.ticket_code,
    'full_name', v_ticket.full_name,
    'package', v_ticket.package,
    'created_at', v_ticket.created_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION check_in_ticket(p_code text)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
  v_ticket registrations;
BEGIN
  UPDATE registrations
  SET checked_in_at = now()
  WHERE ticket_code = upper(btrim(p_code))
    AND checked_in_at IS NULL
  RETURNING * INTO v_ticket;

  IF v_ticket.id IS NOT NULL THEN
    RETURN json_build_object(
      'status', 'ok',
      'ticket_number', v_ticket.ticket_number,
      'ticket_code', v_ticket.ticket_code,
      'full_name', v_ticket.full_name,
      'package', v_ticket.package,
      'checked_in_at', v_ticket.checked_in_at
    );
  END IF;

  SELECT * INTO v_ticket FROM registrations WHERE ticket_code = upper(btrim(p_code));

  IF v_ticket.id IS NOT NULL THEN
    RETURN json_build_object(
      'status', 'already_used',
      'ticket_number', v_ticket.ticket_number,
      'ticket_code', v_ticket.ticket_code,
      'full_name', v_ticket.full_name,
      'package', v_ticket.package,
      'checked_in_at', v_ticket.checked_in_at
    );
  END IF;

  RETURN json_build_object('status', 'not_found');
END;
$$;
