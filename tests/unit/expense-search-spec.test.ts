import { describe, expect, it } from "vitest";
import { buildSearchFilter } from "@/lib/pagination/search-filter";
import { searchSpecs } from "@/lib/pagination/search-specs";

describe("expenses search covers the unit name (feature 032)", () => {
  it("looks up units by body number and by name for the same unit_id", () => {
    const related = searchSpecs.expenses.related;
    expect(related.map((link) => [link.table, link.column, link.foreignKey])).toEqual([["units", "body_number", "unit_id"], ["units", "name", "unit_id"]]);
  });

  it("ORs the matched unit ids into the filter", () => {
    expect(buildSearchFilter(searchSpecs.expenses, "rolnet-1", { unit_id: ["u1", "u2"] })).toContain("unit_id.in.(u1,u2)");
  });
});
