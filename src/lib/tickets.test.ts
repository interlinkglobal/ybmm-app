import { describe, expect, test } from "bun:test";
import { ticketSubmissionSchema } from "./tickets";

describe("ticketSubmissionSchema", () => {
  test("accepts bounded anonymous submissions", () => {
    expect(ticketSubmissionSchema.safeParse({
      type:"report", category:"water", subject:"Low water pressure",
      description:"Pressure is consistently low in the second-floor showers.",
      location:"Block C", priority:"high",
    }).success).toBe(true);
  });
  test("rejects invalid categories and short content", () => {
    expect(ticketSubmissionSchema.safeParse({
      type:"report", category:"finance", subject:"Help",
      description:"Too short", location:"", priority:"normal",
    }).success).toBe(false);
  });
});
