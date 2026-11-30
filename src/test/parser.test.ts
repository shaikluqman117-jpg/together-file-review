import { parseItem, parseAmount, detectType, balances, parseTranscript } from "@/lib/parser";

test("currency amount wins over quantity", () => {
  expect(parseAmount("Ravi bought 2 kg rice for 120 rupees")).toBe(120);
});
test("indian formats", () => {
  expect(parseAmount("1,25,000")).toBe(125000);
  expect(parseAmount("1.5 lakh")).toBe(150000);
});
test("ambiguous has no type", () => {
  expect(detectType("Ravi 200 rupees")).toBeNull();
});
test("parses customer and sale", () => {
  const p = parseTranscript("Ravi bought 2 kg rice for 120 rupees");
  expect(p).toMatchObject({ type: "sale", amount: 120, customer: "Ravi" });
});
test("balance is credit minus repayment", () => {
  const b = balances([
    { type: "credit_given", amount: 500, customer: "Raghul" },
    { type: "repayment", amount: 200, customer: "Raghul" },
  ]);
  expect(b.get("Raghul")).toBe(300);
});
test("reads item and quantity for stock", () => {
  expect(parseItem("Ravi bought 2 kg rice for 120 rupees")).toEqual({ item: "rice", qty: 2 });
  expect(parseItem("Ravi 200 rupees")).toEqual({ item: "", qty: null });
});
