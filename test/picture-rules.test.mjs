// The picture's rules (cinatra-ai/cinatra#6391).
//
// Core's former blog image code asked for one original landscape 16:9 hero
// image in a clean, modern, editorial website style, with no text, letters,
// logos, UI screenshots, watermarks or split-panel layouts, and with no named
// people, podcast guests, speakers or recognizable brands from the source
// material. A caller's own direction came first and those rules still followed
// it. That code left core; its rules are this step's instruction now. The
// host's image tool takes a prompt and no size or format input, so the format
// too travels in the prompt text. These
// tests pin the sentences, and pin the instruction itself by a hash that the
// blog pipeline's test of its embedded copy of this step pins too, so the two
// cannot drift apart unseen. They read the SHIPPED flow file.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const oas = JSON.parse(readFileSync(join(root, "cinatra", "oas.json"), "utf8"));
const generate = oas.$referenced_components.generate;
const system = generate.data.system;

const RULES = [
  "- It is one original landscape 16:9 hero image for a company blog post.",
  "- It shows the main point of the post in a clean, modern, editorial website style. Prefer a polished marketing-editorial illustration or an art-directed scene that makes the main business idea clear.",
  "- It shows no text, no letters, no logos, no interface screenshots, no watermarks and no split-panel layout.",
  "- It shows no named people, podcast guests, speakers or recognizable brands from the post. The brand voice given for the run may shape the look, but it is never drawn in the picture as a logo or a name.",
];
const CLOSING =
  '"One original landscape 16:9 hero image for a company blog post, in a clean, modern, editorial website style, as a polished marketing-editorial illustration or art-directed scene that makes the main business idea clear. No text, letters, logos, interface screenshots, watermarks or split-panel layouts. No named people, podcast guests, speakers or recognizable brands from the post."';

// The sha-256 of the step's `data` (instruction, turn, model choice), keys in
// sorted order. The blog pipeline's test pins the same value for its copy.
const INSTRUCTION_SHA256 = "d5f2f3cd40270c8bdb22f6269b2a1bdfbde3982b845bab156c78f3bf2a3d07f9";

/** A JSON value with every object's keys in sorted order, as one string. */
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

test("the instruction states each rule of the picture, word for word", () => {
  assert.ok(system.includes("## The picture's rules\nThese rules hold for the picture whichever way its prompt comes:\n"));
  for (const rule of RULES) assert.ok(system.includes(`${rule}\n`), `the instruction states: ${rule}`);
});

test("every prompt ends with the sentences that carry every rule, a given prompt too", () => {
  assert.ok(
    system.includes(
      `Either way, the prompt ends with these sentences, word for word, so that every rule goes with it to the picture: ${CLOSING}\n`,
    ),
  );
  assert.ok(
    system.includes(
      "When `prompt` is not empty (it carries more than whitespace), it IS the direction the picture follows: use it as given, word for word, and write no other.",
    ),
  );
  assert.ok(
    system.includes(
      "- image.prompt: the `prompt` you were given, exactly, when it is not empty, otherwise the prompt you wrote; either way followed by the website sentence with its cues line and then by the closing sentences of the rules, as one paragraph of plain text.\n",
    ),
  );
});

test("the rules the instruction already had stay", () => {
  assert.ok(
    system.includes(
      "one clear subject, room for a headline, no text drawn inside the picture, no logos, no collage of scenes and no second panel.",
    ),
  );
});

test("the step's instruction is the one the blog pipeline embeds", () => {
  const digest = createHash("sha256").update(canonical(generate.data)).digest("hex");
  assert.equal(digest, INSTRUCTION_SHA256, "a change here needs the same change in the blog pipeline's copy and both pins");
});
