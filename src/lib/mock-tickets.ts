import type { Ticket } from "./tickets";

const samples = [
["residence","Broken corridor light","Corridor lighting outside several rooms has been off for three nights.","Alice residence","normal","assigned"],
["water","Low shower pressure","Morning water pressure is too low for the second-floor showers.","New Res","high","in_review"],
["academics","Longer library hours","Please consider extending library closing time during assessment periods.","Howard Pim Library","normal","new"],
["facilities","Loose handrail","The east entrance stair handrail moves when students use it.","Lecture Hall B","high","assigned"],
["safety","Dark evening walkway","The path between the library and student centre needs better lighting.","Library walkway","high","in_review"],
["housing","Allocation communication","Students need a clearer weekly update on outstanding residence allocation queries.",null,"normal","new"],
["general","More shaded seating","Covered outdoor seating would help students between lectures.","Student Centre","low","new"],
["water","Leaking outside tap","A tap near the dining hall keeps running when fully closed.","Dining Hall","normal","resolved"],
["facilities","Damaged classroom desk","Two desks have broken writing surfaces and are difficult to use.","Room A12","low","assigned"],
["academics","Tutorial clashes","Several first-year tutorials overlap with compulsory lecture blocks.","Faculty block","normal","in_review"],
["residence","Laundry machine fault","The left washing machine has shown an error for several days.","Noluthando residence","normal","assigned"],
["safety","Crossing visibility","The painted crossing near the main gate is faded.","Main gate","high","new"],
["general","SRC suggestion box","A physical suggestion box could complement digital submissions.","Student Centre","low","resolved"],
["housing","Maintenance follow-up","Could maintenance requests display acknowledgement and progress states?",null,"normal","new"],
["facilities","Projector flicker","The projector repeatedly loses signal during lectures.","Room C04","normal","resolved"],
["water","Fountain not cooling","The drinking fountain dispenses water but no longer cools it.","Sports Centre","low","assigned"],
["academics","Quiet zone signage","Clearer signage would help keep the silent study floor quiet.","Howard Pim Library","low","resolved"],
["residence","Loose plug points","Several common-room wall sockets are loose and need inspection.","Block D common room","high","in_review"],
["safety","Emergency number signs","Campus security numbers should be displayed at residence entrances.","Residence precinct","normal","assigned"],
["general","Noticeboard refresh","Old posters should be removed weekly so current notices are easier to find.","Student Centre","low","new"],
["housing","Residence FAQ","A concise FAQ could reduce repeated questions about applications and allocations.",null,"low","resolved"],
["facilities","Bench repair","An outdoor bench has a cracked seat slat with a sharp edge.","Admin lawn","normal","assigned"],
["academics","Exam venue directions","Exam notices should include clear building and room references.",null,"normal","new"],
["water","Slow bathroom tap","One basin tap has much weaker flow than the others.","Block B","normal","in_review"],
["general","Monthly feedback sessions","Open sessions with SRC portfolio holders would improve follow-through.","SRC office","normal","new"],
] as const;

export const mockTickets: Ticket[] = samples.map((s, i) => ({
  reference_number: `DEMO-${String(i + 1).padStart(3, "0")}`,
  category: s[0], subject: s[1], description: s[2], location: s[3],
  priority: s[4], status: s[5], type: i % 5 === 2 ? "suggestion" : "report",
  created_at: new Date(Date.UTC(2026, 8, 30 - (i % 12), 8 + (i % 7))).toISOString(),
}));
