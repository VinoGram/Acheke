import { sql } from './db';

export type PackageType = 'general' | 'student';

export interface Attendee {
  id: string;
  ticket_number: number;
  ticket_code: string;
  full_name: string;
  email: string;
  phone: string;
  ip: string | null;
  package: PackageType;
  checked_in_at: string | null;
  created_at: string;
}

export interface Ticket {
  ticket_number: number;
  ticket_code: string;
  full_name: string;
  package: PackageType;
  created_at: string;
}

export interface CheckInResult {
  status: 'ok' | 'already_used' | 'not_found';
  ticket_number?: number;
  ticket_code?: string;
  full_name?: string;
  package?: PackageType;
  checked_in_at?: string;
}

export interface EventStats {
  registered: number;
  capacity: number;
  general: number;
  student: number;
}

export async function fetchEventStats(): Promise<EventStats> {
  const rows = await sql`
    SELECT
      count(*)::int AS registered,
      500 AS capacity,
      count(*) FILTER (WHERE package = 'general')::int AS general,
      count(*) FILTER (WHERE package = 'student')::int AS student
    FROM registrations
  `;
  return rows[0] as EventStats;
}

export async function registerAttendee(
  fullName: string,
  email: string,
  phone: string,
  pkg: PackageType,
  ip: string | null,
): Promise<Ticket> {
  const rows = await sql`SELECT register_ticket(${fullName}, ${email}, ${phone}, ${pkg}, ${ip}) AS result`;
  const result = rows[0].result;
  if (result.error) throw new Error(result.error);
  return result as Ticket;
}

export async function checkInTicket(code: string): Promise<CheckInResult> {
  const rows = await sql`SELECT check_in_ticket(${code}) AS result`;
  return rows[0].result as CheckInResult;
}

export async function fetchAttendees(): Promise<Attendee[]> {
  const rows = await sql`
    SELECT id, ticket_number, ticket_code, full_name, email, phone, ip, package, checked_in_at, created_at
    FROM registrations
    ORDER BY ticket_number ASC
  `;
  return rows as Attendee[];
}
