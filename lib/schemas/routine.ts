import { z } from "zod";
import type { Selected } from "@/lib/database";
import { formDecoder } from "@/lib/form-decode";

// Routines = daily habits. The DB layout is simple on purpose: the
// routine row is just metadata + a sort position, and a completion is
// a (routine_id, completed_date) pair. Everything else (current streak,
// longest streak, rate) is derived from the completion log.

export const TimeOfDayBucketSchema = z.enum(["morning", "afternoon", "evening", "anytime"]);
export type TimeOfDayBucket = z.infer<typeof TimeOfDayBucketSchema>;

export const TIME_OF_DAY_LABELS: Record<TimeOfDayBucket, string> = {
	morning: "Morning",
	afternoon: "Afternoon",
	evening: "Evening",
	anytime: "Anytime",
};

// Display + sort order. 'anytime' last because it's the catch-all.
export const TIME_OF_DAY_ORDER: TimeOfDayBucket[] = ["morning", "afternoon", "evening", "anytime"];

// HH:MM (with optional :SS) — what an <input type="time"> emits and what
// the Postgres TIME column accepts. We accept either form on the wire so
// the form doesn't have to pad seconds.
const timeOfDayString = z.string().regex(/^\d{2}:\d{2}(?::\d{2})?$/, "Use HH:MM (24-hour).");

export const CreateRoutineSchema = z.object({
	name: z.string({ error: "Give the routine a name." }).min(1, "Give the routine a name."),
	description: z.string().nullable().optional(),
	position: z.number().int().optional(),
	time_of_day: TimeOfDayBucketSchema.optional(),
	specific_time: timeOfDayString.nullable().optional(),
	reminder_enabled: z.boolean().optional(),
	goal_days: z.number().int().positive().nullable().optional(),
});

export const UpdateRoutineSchema = z.object({
	name: z.string().min(1).optional(),
	description: z.string().nullable().optional(),
	position: z.number().int().optional(),
	active: z.boolean().optional(),
	time_of_day: TimeOfDayBucketSchema.optional(),
	specific_time: timeOfDayString.nullable().optional(),
	reminder_enabled: z.boolean().optional(),
	goal_days: z.number().int().positive().nullable().optional(),
	// Allow the server to set/clear archived_at directly so a manual
	// archive/unarchive action goes through the same PATCH endpoint.
	archived_at: z.string().datetime({ offset: true }).nullable().optional(),
});

/** The routine forms' one decode each, shared by the optimistic half and the server (docs/adr/0087). */
export const createRoutineForm = formDecoder(CreateRoutineSchema);
export type CreateRoutineFormInput = z.output<typeof CreateRoutineSchema>;
export const updateRoutineForm = formDecoder(UpdateRoutineSchema);
export type UpdateRoutineFormInput = z.output<typeof UpdateRoutineSchema>;

// ─── Rows the routines service returns (lib/services/routines.ts) ───────

export const ROUTINE_SELECT =
	"id, name, description, position, active, time_of_day, specific_time, reminder_enabled, last_reminder_sent_date, goal_days, archived_at, created_at, updated_at" as const;
export type RoutineRow = Selected<"routines", typeof ROUTINE_SELECT>;

export const COMPLETION_SELECT = "id, routine_id, completed_date, created_at" as const;
export type CompletionRow = Selected<"routine_completions", typeof COMPLETION_SELECT>;

/**
 * A routine with its completion dates (YYYY-MM-DD, ascending) since the start
 * of the history window (ROUTINE_HISTORY_DAYS, lib/routine-stats.ts). The
 * entity store's routine row (#29): a tick changes the row, so one version
 * covers the routine and its log, and Today and /routines read the same one.
 */
export type RoutineWithHistory = RoutineRow & { completions: string[] };
