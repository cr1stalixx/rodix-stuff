import { describe, expect, it } from "vitest";
import { filterUsers, rankUsers, sortUsers } from "@/hooks/use-leaderboard";

const users = [
  { id: 5, name: "bob", limiteds: 3, copies: 9, rap: 100 },
  { id: 12, name: "Alice", limiteds: 8, copies: 8, rap: 500 },
  { id: 7, name: "carl", limiteds: 1, copies: 1, rap: 300 },
];

describe("leaderboard", () => {
  it("ranks by rap descending", () => {
    expect(rankUsers(users).map((u) => [u.name, u.rank])).toEqual([["Alice", 1], ["carl", 2], ["bob", 3]]);
  });
  it("keeps global rank when filtering and sorting", () => {
    const r = rankUsers(users);
    expect(filterUsers(r, "BOB")[0]?.rank).toBe(3);
    expect(filterUsers(r, "12")[0]?.name).toBe("Alice");
    expect(sortUsers(r, "copies", "desc")[0]).toMatchObject({ name: "bob", rank: 3 });
  });
});
