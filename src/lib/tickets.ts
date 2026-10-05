import { z } from "zod";

export const ticketCategories = ["residence","water","housing","facilities","safety","academics","general"] as const;
export const ticketPriorities = ["low","normal","high"] as const;
export const ticketStatuses = ["new","in_review","assigned","resolved"] as const;

export const ticketSubmissionSchema = z.object({
  type: z.enum(["report","suggestion"]),
  category: z.enum(ticketCategories),
  subject: z.string().trim().min(4).max(120),
  description: z.string().trim().min(12).max(2000),
  location: z.string().trim().max(160).optional().or(z.literal("")),
  priority: z.enum(ticketPriorities),
});

export type TicketSubmission = z.infer<typeof ticketSubmissionSchema>;
export type Ticket = {
  reference_number: string;
  type: "report" | "suggestion";
  category: (typeof ticketCategories)[number];
  subject: string;
  description: string;
  location: string | null;
  priority: (typeof ticketPriorities)[number];
  status: (typeof ticketStatuses)[number];
  created_at: string;
};
export const formatTicketStatus = (value: Ticket["status"]) =>
  value.replace("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
