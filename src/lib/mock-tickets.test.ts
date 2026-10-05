import { describe, expect, test } from "bun:test";
import { mockTickets } from "./mock-tickets";
describe("demo ticket data", () => {
  test("contains 25 unique tickets", () => {
    expect(mockTickets).toHaveLength(25);
    expect(new Set(mockTickets.map((ticket) => ticket.reference_number)).size).toBe(25);
  });
});
