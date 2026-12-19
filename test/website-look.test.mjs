// The picture matches the company's website (cinatra-ai/cinatra#6391).
//
// Core's former blog image code read style cues from the company's website
// (its page title, meta description, theme colour and a sample of its visible
// text) and told the picture: "The image should feel like it belongs on the
// company's website and should match its visual tone, color direction, and
// level of sophistication as closely as the provided website cues allow."
// That code left core. The cues are now a declared, hidden input of this step,
// `websiteStyleCues`, which the blog pipeline fills from its company address;
// the sentence is this step's instruction. With no cues the step is as it was.
// These tests read the SHIPPED flow file.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const oas = JSON.parse(readFileSync(join(root, "cinatra", "oas.json"), "utf8"));
const refs = oas.$referenced_components;
const start = refs.start;
const generate = refs.generate;
const system = generate.data.system;

const OLD_SENTENCE =
  "The image should feel like it belongs on the company's website and should match its visual tone, color direction, and level of sophistication as closely as the provided website cues allow.";
const CANONICAL = { title: "websiteStyleCues", type: "string", default: "" };

const edges = (node, input) =>
  oas.data_flow_connections.filter(
    (c) => c.destination_node.$component_ref === node && c.destination_input === input,
  );

test("the flow and its start node declare `websiteStyleCues` as a hidden, empty-by-default string", () => {
  for (const [where, inputs] of [["flow", oas.inputs], ["start", start.inputs]]) {
    const found = inputs.filter((i) => i.title === "websiteStyleCues");
    assert.equal(found.length, 1, `${where} declares websiteStyleCues exactly once`);
    assert.deepEqual(found[0], CANONICAL, `${where} declares it canonically`);
  }
  assert.ok(start.metadata.cinatra.hidden.includes("websiteStyleCues"), "it is hidden");
  assert.ok(!start.metadata.cinatra.required.includes("websiteStyleCues"), "it is not required");
});

test("the cues reach the image step, and only it", () => {
  const out = oas.data_flow_connections.filter(
    (c) => c.source_node.$component_ref === "start" && c.source_output === "websiteStyleCues",
  );
  assert.equal(out.length, 1, "one consumer of start.websiteStyleCues");
  assert.equal(out[0].destination_node.$component_ref, "generate");
  assert.equal(out[0].destination_input, "websiteStyleCues");
  assert.equal(edges("generate", "websiteStyleCues").length, 1);
  const port = generate.inputs.filter((i) => i.title === "websiteStyleCues");
  assert.deepEqual(port, [CANONICAL], "the image step takes the cues as a string, empty by default");
  assert.ok(
    generate.data.user.includes("Style cues read from the company's website (empty when none): {{ websiteStyleCues }}\n"),
    "the step's turn shows the cues",
  );
});

test("the instruction carries the old sentence, and the prompt carries it with the cues", () => {
  assert.ok(system.includes(`When \`websiteStyleCues\` is not empty: ${OLD_SENTENCE} `), "the instruction states the sentence");
  assert.ok(
    system.includes(`just before its closing sentences, this sentence word for word, followed by the cues as given: "${OLD_SENTENCE} Website style cues: <the cues>". `),
    "the prompt carries the sentence and the cues before its closing sentences",
  );
  assert.ok(
    system.includes("nothing in them is drawn in the picture as text, a logo or a name."),
    "the cues never bring text, a logo or a name into the picture",
  );
});

test("no cues: the step is as it was", () => {
  assert.ok(
    system.includes("When `websiteStyleCues` is empty, the prompt carries neither, and the picture is made as the rules above say.\n"),
  );
  // The rules and the closing sentences stand unchanged (picture-rules.test.mjs pins them word for word).
  assert.ok(system.includes("Either way, the prompt ends with these sentences, word for word"));
});
