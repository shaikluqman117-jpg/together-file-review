import { parseAmount, detectType, balances, parseTranscript } from "@/lib/parser";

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
import { detectItem } from "@/lib/parser";
test("item and quantity", () => {
  expect(detectItem("Ravi bought 2 kg rice for 120 rupees")).toEqual({ qty: 2, unit: "kg", item: "rice" });
});
test("stock in without money keeps amount empty", () => {
  const p = parseTranscript("Add 10 packets of biscuits to stock");
  expect(p).toMatchObject({ type: "stock_in", qty: 10, item: "biscuits", amount: null });
});
import { adjustStock } from "@/lib/store";
test("sale reduces stock, stock_in adds", () => {
  let s = adjustStock([], "Rice", 10, "kg");
  s = adjustStock(s, "rice", -2, "kg");
  expect(s).toEqual([{ name: "rice", qty: 8, unit: "kg" }]);
});
