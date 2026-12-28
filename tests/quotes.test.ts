import assert from "node:assert/strict";
import test from "node:test";
import { createQuoteSchema, updateQuoteSchema } from "../src/lib/crmValidation";
import { calculateQuoteTotal, isQuoteExpired } from "../src/lib/quotes";

test("expiry respects the last valid millisecond and saved quote status", () => {
  const validUntil = new Date("2027-01-05T23:59:59.999+05:30");
  const end = validUntil.getTime();
  assert.equal(isQuoteExpired({ status: "DRAFT", validUntil }, end - 1), false);
  assert.equal(isQuoteExpired({ status: "SENT", validUntil }, end), false);
  assert.equal(isQuoteExpired({ status: "SENT", validUntil }, end + 1), true);
  assert.equal(isQuoteExpired({ status: "ACCEPTED", validUntil }, end + 1), false);
  assert.equal(isQuoteExpired({ status: "EXPIRED", validUntil }, end - 1), true);
});

const quote = {
  leadId: "lead-1", title: " Meghalaya trip ", destination: "Meghalaya",
  pricePerPerson: 15000, validUntil: "2099-01-05", inclusions: "Hotel", exclusions: "Flights",
};

test("create defaults to one traveler and no discount, valid through the last day in India", () => {
  const saved = createQuoteSchema.parse(quote);
  assert.equal(saved.title, "Meghalaya trip");
  assert.equal(saved.travelersCount, 1);
  assert.equal(saved.discount, 0);
  assert.equal(saved.totalAmount, 15000);
  assert.equal(saved.validUntil.toISOString(), "2099-01-05T18:29:59.999Z");
});

test("preview and create calculate the same total, including a full discount", () => {
  assert.equal(calculateQuoteTotal(15000, 4, 5000), 55000);
  assert.equal(createQuoteSchema.parse({ ...quote, travelersCount: 4, discount: 5000 }).totalAmount, 55000);
  assert.equal(calculateQuoteTotal(100, 2, 200), 0);
});

test("reject invalid dates, quantities, prices, overflow and client-supplied totals", () => {
  for (const patch of [
    { title: " " }, { destination: "" }, { validUntil: "2000-01-01" },
    { travelDate: "2027-02-29" }, { validUntil: "" }, { travelersCount: 0 },
    { travelersCount: 1.5 }, { pricePerPerson: -1 }, { discount: -1 },
    { discount: 15001 }, { totalAmount: 1 }, { travelersCount: 200000 },
  ]) {
    assert.equal(createQuoteSchema.safeParse({ ...quote, ...patch }).success, false, JSON.stringify(patch));
  }
});

test("partial edits retain saved pricing and reject an excessive existing discount", () => {
  const update = updateQuoteSchema({ travelersCount: 4, pricePerPerson: 15000, discount: 20000 });
  assert.deepEqual(update.parse({ travelersCount: 6 }), { travelersCount: 6, totalAmount: 70000 });
  assert.deepEqual(update.parse({ status: "SENT" }), { status: "SENT", totalAmount: 40000 });
  assert.equal(update.parse({ travelDate: "" }).travelDate, null);
  for (const patch of [{ travelersCount: 1 }, { leadId: "other" }, { status: "UNKNOWN" }, {}, { totalAmount: 1 }]) {
    assert.equal(update.safeParse(patch).success, false);
  }
});
