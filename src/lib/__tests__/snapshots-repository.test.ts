import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseCurrencyExchangeMarkets } from "../snapshots-repository";

describe("snapshots-repository: parseCurrencyExchangeMarkets", () => {
  it("calcula cotações reais em Exalted e Divine a partir de pares da GGG", () => {
    const parsed = parseCurrencyExchangeMarkets([
      {
        league: "Conquerors of Wraeclast",
        market_id: "divine|exalted",
        lowest_ratio: { divine: 1, exalted: 120 },
        volume_traded: { divine: 5400, exalted: 648000 },
      },
      {
        league: "Conquerors of Wraeclast",
        market_id: "chaos|exalted",
        lowest_ratio: { chaos: 1, exalted: 3 },
        volume_traded: { chaos: 15000, exalted: 45000 },
      },
      {
        league: "Conquerors of Wraeclast",
        market_id: "mirror|divine",
        lowest_ratio: { mirror: 1, divine: 500 },
        volume_traded: { mirror: 22, divine: 11000 },
      },
    ]);

    assert.ok(parsed);
    assert.equal(parsed.league, "Conquerors of Wraeclast");

    const divine = parsed.rates.find((r) => r.id === "divine");
    const chaos = parsed.rates.find((r) => r.id === "chaos");
    const mirror = parsed.rates.find((r) => r.id === "mirror");

    assert.equal(divine?.exaltedValue, 120);
    assert.equal(divine?.divineValue, 1);
    assert.equal(chaos?.exaltedValue, 3);
    assert.equal(chaos?.divineValue, 0.025);
    assert.equal(mirror?.divineValue, 500);
    assert.equal(mirror?.exaltedValue, 60000);
  });

  it("retorna null quando não há par divine|exalted válido", () => {
    assert.equal(parseCurrencyExchangeMarkets([]), null);
    assert.equal(
      parseCurrencyExchangeMarkets([
        { market_id: "chaos|exalted", lowest_ratio: { chaos: 1, exalted: 3 } },
      ]),
      null
    );
  });
});
