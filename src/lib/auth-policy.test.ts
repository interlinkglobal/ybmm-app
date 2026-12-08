import { expect, test } from "bun:test";
import { isUfhEmail } from "./auth-policy";

test("accepts exact UFH addresses regardless of letter case", () => {
  expect(isUfhEmail("student@ufh.ac.za")).toBe(true);
  expect(isUfhEmail("student@UFH.AC.ZA")).toBe(true);
});
test("rejects external and lookalike domains", () => {
  for (const value of ["student@gmail.com", "student@ufh.ac.za.example.org", "student@sub.ufh.ac.za", "student@@ufh.ac.za", "@ufh.ac.za", "a b@ufh.ac.za"]) {
    expect(isUfhEmail(value)).toBe(false);
  }
});
