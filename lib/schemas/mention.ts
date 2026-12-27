import { z } from "zod";

export const MentionSourceTypeSchema = z.enum(["task", "note"]);
