import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectLocale, matchLocale, migrateLocale } from "./locale.ts";

const ids = ["en", "pt-BR", "pt-PT"] as const;

describe("locale matching", () => {
  it("prefers an exact tag, including underscores", () => {
    assert.equal(matchLocale(["pt_BR"], ids), "pt-BR");
    assert.equal(matchLocale(["pt-PT", "en"], ids), "pt-PT");
    assert.equal(detectLocale(["en-US"]), "en");
  });

  it("keeps the first preferred language ahead of a later exact English tag", () => {
    assert.equal(detectLocale(["pt", "en"]), "pt-BR");
    assert.equal(detectLocale(["pt-PT", "en"]), "pt-BR");
    assert.equal(detectLocale(["pt"]), "pt-BR");
    assert.equal(detectLocale(["pt-BR"]), "pt-BR");
  });

  it("checks a later exact tag before falling back when several variants exist", () => {
    assert.equal(matchLocale(["pt", "pt-PT"], ids), "pt-PT");
    assert.equal(matchLocale(["pt"], ids), "pt-BR");
  });

  it("ignores empty and non-string entries and falls back to English", () => {
    assert.equal(matchLocale(["", "  ", 12, null, undefined], ids), null);
    assert.equal(detectLocale([]), "en");
    assert.equal(detectLocale([undefined, "fr"]), "en");
  });

  it("migrates a stored pt id", () => {
    assert.equal(migrateLocale("pt"), "pt-BR");
    assert.equal(migrateLocale("pt-BR"), "pt-BR");
    assert.equal(migrateLocale("es"), null);
  });
});
