// ---------------------------------------------------------------------------
// One picture — the featured image, and only that (cinatra#3034 acceptance 4).
//
// The agent this package re-purposes wrote image PROMPTS: a count, a list of
// placements, and an array of prompt objects nobody could turn into a picture.
// This agent settles ONE image instead: the featured one, carrying the post it
// belongs to, its placement, the prompt it is made from and its alt text. The
// picture BYTES stay outside the record: every write road an agent can take is
// v1-scoped to the text-authorable types and the picture type accepts only image
// ones, so these assertions pin the record's shape and pin that refusal where a
// picture cannot be pinned. They read the SHIPPED files of this package, never a
// fixture.
// ---------------------------------------------------------------------------
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const oas = JSON.parse(readFileSync(join(ROOT, "cinatra", "oas.json"), "utf8"));
const readme = readFileSync(join(ROOT, "README.md"), "utf8");
const refs = oas["$referenced_components"];
const inputTitles = oas.inputs.map((i) => i.title);
const outputTitles = oas.outputs.map((o) => o.title);
const imageSchemas = [
  oas.outputs.find((o) => o.title === "image").json_schema,
  refs.generate.outputs.find((o) => o.title === "image").json_schema,
  refs.end.outputs.find((o) => o.title === "image").json_schema,
];
const artifactEdges = (pkg.cinatra.dependencies ?? [])
  .filter((d) => d.kind === "artifact")
  .map((d) => d.packageName)
  .sort();

test("the package is the image agent, not the prompt-list writer", () => {
  assert.equal(pkg.name, "@cinatra-ai/blog-image-generator-agent");
  assert.equal(pkg.cinatra.kind, "agent");
  assert.equal(pkg.cinatra.displayName, "Blog Image Generator Agent");
  assert.equal(oas.id, "blog-image-generator-agent-flow");
  assert.equal(
    oas.metadata.cinatra.packageName,
    "@cinatra-ai/blog-image-generator-agent",
  );
});

test("it declares an edge to the post it reads and the brand voice it reads, and none to a picture type", () => {
  // The brand voice's text is read through the host's content read, which admits
  // only the artifact types this package declares (cinatra-ai/cinatra#4314).
  assert.deepEqual(artifactEdges, ["@cinatra-ai/blog-post-artifact", "@cinatra-ai/brand-voice-artifact"]);
});

test("it takes the post, and nothing that asks for more than one picture", () => {
  assert.ok(inputTitles.includes("post"), "the draft post is the input");
  for (const retired of ["draft", "count", "placements", "style", "brandKeywords"]) {
    assert.ok(
      !inputTitles.includes(retired),
      `the retired input \"${retired}\" is gone`,
    );
  }
  assert.deepEqual(refs.start.metadata.cinatra.required, ["post"]);
});

test("the placement is the featured image, fixed and hidden", () => {
  const placement = oas.inputs.find((i) => i.title === "placement");
  assert.ok(placement, "the flow carries a placement");
  assert.equal(placement.type, "string");
  assert.equal(placement.default, "featured");
  assert.ok(refs.start.metadata.cinatra.hidden.includes("placement"));
  // A default a caller can override is not a fixed placement. Every schema the
  // record travels through admits the featured placement and nothing else, so
  // a body placement cannot leave the run whatever the caller passes.
  for (const schema of imageSchemas) {
    assert.deepEqual(schema.properties.placement.enum, ["featured"]);
  }
});

test("exactly one image record leaves the run, with its post and placement", () => {
  assert.ok(!outputTitles.includes("prompts"), "the prompt array is retired");
  assert.deepEqual(outputTitles, ["image", "notes"]);
  const image = oas.outputs.find((o) => o.title === "image");
  assert.equal(image.type, "object", "one picture is an object, never a list");
  const props = image.json_schema.properties;
  assert.deepEqual(Object.keys(props).sort(), ["altText", "placement", "post", "prompt"]);
  // The alt text is promised to a reader who cannot see the picture, so it is
  // required rather than offered - in EVERY schema the record travels through,
  // not only the one the flow advertises.
  assert.equal(imageSchemas.length, 3, "top level, bridge node and end node");
  for (const schema of imageSchemas) {
    assert.deepEqual([...schema.required].sort(), [
      "altText",
      "placement",
      "post",
      "prompt",
    ]);
  }
});

test("the end node files nothing by a terminal binding", () => {
  // No picture is written at all - not mid-run and not at the end - so no
  // EndNode output carries a binding. Which form of binding could even be
  // written, and where each form is refused, is pinned further down.
  for (const output of refs.end.outputs) {
    assert.equal(
      output.cinatra?.artifact,
      undefined,
      `the end node output \"${output.title}\" binds no artifact`,
    );
  }
});

test("the one field a person fills in is the draft post", () => {
  const visible = oas.inputs
    .map((i) => i.title)
    .filter((t) => !refs.start.metadata.cinatra.hidden.includes(t));
  assert.deepEqual(visible, ["post"]);
  for (const title of visible) {
    assert.ok(!/prompt/i.test(title), `no visible field names a prompt (${title})`);
  }
  // The prompt is RETURNED with the record - it is how the picture gets made -
  // so this package never claims a person cannot see one. It claims only that
  // nobody is asked to write one.
  assert.ok(!/nobody is (ever )?shown/i.test(refs.generate.data.system));
  assert.ok(!/nobody is (ever )?shown/i.test(pkg.description));
});

test("the bridge node attaches no toolbox and answers as this agent", () => {
  assert.equal(refs.generate.data.agent_id, "blog-image-generator-agent");
  assert.deepEqual(refs.generate.data.toolbox_ids, []);
});

test("the instructions ask for one picture and forbid a body picture", () => {
  const system = refs.generate.data.system;
  assert.match(system, /exactly one/i);
  assert.match(system, /featured/i);
  assert.match(system, /body/i);
});

test("it declares no edge and no production for the picture: the pipeline that embeds it files the picture", () => {
  // This agent files nothing: no end node binding, no materialize node, no
  // authoring claim - and each of those roads is scoped to text-authorable
  // types anyway. The blog pipeline that embeds this agent files the picture
  // as an image artifact through the host's image tool, so this package
  // declares neither a production nor an edge onto a picture type.
  assert.ok(
    !artifactEdges.includes("@cinatra-ai/blog-image-artifact"),
    "no edge onto the retired blog image extension",
  );
  assert.ok(
    !artifactEdges.includes("@cinatra-ai/image-artifact"),
    "no edge onto the image extension: the pipeline files the picture",
  );
  assert.deepEqual(pkg.cinatra.produces ?? [], []);
});

// ---------------------------------------------------------------------------
// The picture's write road, and where the prompt comes from.
//
// The record has always carried its post and its placement; what a completed
// run never left behind is the PICTURE. These pin why, so the reason is
// executable instead of prose: the day a road opens for a picture's bytes, the
// first of them goes red and this package is told to take it.
// ---------------------------------------------------------------------------

test("no binding that would file the picture is written", () => {
  // A declarative EndNode binding admits a text-authorable MIME and nothing
  // else, and the picture type accepts only image MIMEs; a binding written by
  // `mimeFrom` is refused only when the run resolves it. So the only honest
  // declaration is none, in either form.
  for (const output of refs.end.outputs) {
    assert.equal(
      output.cinatra?.artifact,
      undefined,
      `no binding of either form is written (${output.title})`,
    );
  }
  // And the manifest says THAT where a reader meets the package, rather than
  // naming a tool as the thing being waited on.
  assert.match(pkg.description, /text-authorable/i);
  assert.doesNotMatch(pkg.description, /not built yet/i);
  assert.doesNotMatch(refs.generate.metadata.cinatra.description, /not built yet/i);
});

test("the prompt is this agent's own - no prompt agent feeds it", () => {
  const deps = (pkg.cinatra.dependencies ?? []).map((d) => d.packageName);
  assert.ok(
    !deps.includes("@cinatra-ai/blog-image-prompt-agent"),
    "the retired prompt-list agent is not a dependency",
  );
  assert.ok(
    !JSON.stringify(oas).includes("blog-image-prompt-agent"),
    "and the flow names it nowhere",
  );
  // No second agent hands the bridge node a prompt: the prompt is an OUTPUT this
  // agent writes from the post and the brand material, so there is no output
  // shape to agree on. The one prompt it can be given is the caller's own words,
  // the optional hidden `prompt` input (cinatra-ai/cinatra#4264, pinned in
  // prompt-input.test.mjs): empty by default, never required.
  const bridgeInputs = refs.generate.inputs.map((i) => i.title);
  // Name the ports that MUST be there first, so an empty input list can never
  // let the refusal below pass by having nothing to refuse.
  for (const required of ["post", "postArtifactId"]) {
    assert.ok(bridgeInputs.includes(required), `the bridge node takes ${required}`);
  }
  for (const input of refs.generate.inputs) {
    if (!/^prompt$/i.test(input.title)) continue;
    assert.equal(input.default, "", "the bridge node's only prompt is the optional, empty-by-default input");
  }
  for (const schema of imageSchemas) {
    assert.ok("prompt" in schema.properties, "the record carries the prompt it wrote");
  }
  assert.match(pkg.description, /writes its own prompt/i);
});

test("the record names its post, and says so when it was given none", () => {
  const wired = oas.data_flow_connections.find(
    (c) =>
      c.source_output === "postArtifactId" && c.destination_input === "postArtifactId",
  );
  assert.ok(wired, "the post reference reaches the bridge node from the run's inputs");
  // Both ENDPOINTS, not only the two port names: an edge that carried the post
  // reference out of the wrong node would name the same pair and say nothing.
  assert.equal(wired.source_node.$component_ref, "start");
  assert.equal(wired.destination_node.$component_ref, "generate");
  assert.match(refs.generate.data.user, /\{\{ postArtifactId \}\}/);
  for (const schema of imageSchemas) {
    assert.ok("post" in schema.properties, "the record carries the post it belongs to");
    // The empty answer must SATISFY the schema. A minLength or a pattern added
    // here would turn the instruction below into an order to break the record's
    // own contract on every run started from pasted text.
    for (const narrowing of ["minLength", "pattern", "format", "enum"]) {
      assert.ok(
        !(narrowing in schema.properties.post),
        `post admits the empty answer (no ${narrowing})`,
      );
    }
  }
  // An empty post reference is the truthful answer on a run started from pasted
  // text, where there is no post object to name - but it must be a DECLARED
  // answer, never an echo that reads like one. The instructions say which it is.
  assert.match(refs.generate.data.system, /image\.post/);
  assert.match(refs.generate.data.system, /empty string/i);
});

// ---------------------------------------------------------------------------
// The type the picture is filed as, and the data the record keeps for it.
//
// The blog pipeline that embeds this agent files the picture as an image
// artifact of the type the constant below names. The image type admits the
// record's post and placement as data of its own, and the record's schemas keep
// both fields required, the placement admitting the featured value alone.
// ---------------------------------------------------------------------------
const IMAGE_TYPE = "@cinatra-ai/image-artifact:image";

test("the record carries the post and placement the picture's data keeps", () => {
  for (const schema of imageSchemas) {
    for (const field of ["post", "placement"]) {
      assert.ok(schema.required.includes(field), `the record requires ${field}`);
      assert.equal(schema.properties[field].type, "string");
    }
    assert.deepEqual(schema.properties.placement.enum, ["featured"]);
  }
  // Naming the type is what turns "a picture" into a checkable claim: it is the
  // id a day-one road resolves, and the id whose schema those two fields answer.
  assert.ok(pkg.description.includes(IMAGE_TYPE), "the manifest names the image type");
  assert.ok(readme.includes(IMAGE_TYPE), "and the readme names it too");
});

// The application's issue 3033 files the featured image as an image artifact
// whose data names its post and its placement. This arm pins only that the
// shipped manifest, flow and readme name the retired blog image extension, or
// its type, nowhere.
test("the manifest, the flow and the readme name the retired blog image extension nowhere", () => {
  for (const file of ["package.json", join("cinatra", "oas.json"), "README.md"]) {
    const text = readFileSync(join(ROOT, file), "utf8");
    assert.doesNotMatch(
      text,
      /blog-image-artifact|blog-image (type|artifact)/i,
      `${file} names the blog image extension`,
    );
  }
});

// ---------------------------------------------------------------------------
// The step's tool offer (cinatra-ai/cinatra#6431). A model step that declares no
// tool list is offered the whole toolbox at run time. The step here makes no tool
// call (its text says so, and the picture is not made by a tool), so it declares
// the empty list, which the run reads as "this step is offered no tool".
// Since cinatra-ai/blog-image-generator-agent#23 the list holds exactly the read tool of its context slot.
// ---------------------------------------------------------------------------
const TEMPLATE = /\{\{[\s\S]*?\}\}|\{#[\s\S]*?#\}/g;
const SNAKE_NAME = /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g;
const CALLED_NAME = /\b([A-Za-z_][A-Za-z0-9_]*)\(/g;
const stringsOf = (v, out = []) => {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) for (const x of v) stringsOf(x, out);
  else if (v && typeof v === "object") for (const x of Object.values(v)) stringsOf(x, out);
  return out;
};
// The tool-shaped names in a step's call data, template slots left out.
const namesIn = (step) => {
  const names = new Set();
  for (const raw of stringsOf(step.data ?? {})) {
    const text = raw.replace(TEMPLATE, " ");
    for (const m of text.matchAll(SNAKE_NAME)) names.add(m[0]);
    for (const m of text.matchAll(CALLED_NAME)) names.add(m[1]);
  }
  if (typeof step.data?.tool === "string") names.add(step.data.tool);
  return [...names].sort();
};

test("every model step declares the tools it may use, in the form the run reads, and the list is exactly the tools its call names: here none (red: a model step with no list, a list that holds a tool its text does not name, a duplicate, a blank, a name with a space or a capital)", () => {
  const modelSteps = Object.entries(refs).filter(
    ([, c]) => c.component_type === "ApiNode" && /\/api\/llm-bridge$/.test(c.url ?? ""),
  );
  assert.deepEqual(modelSteps.map(([id]) => id), ["generate"]);
  for (const [id, step] of modelSteps) {
    const cinatra = step.metadata?.cinatra ?? {};
    assert.ok(Object.hasOwn(cinatra, "tools"), `${id} declares metadata.cinatra.tools`);
    const list = cinatra.tools;
    assert.ok(Array.isArray(list), `${id}: the list is a list`);
    for (const name of list) {
      assert.equal(typeof name, "string", `${id}: an entry is text`);
      assert.notEqual(name.trim(), "", `${id}: an entry is not blank`);
      assert.ok(!/\s/.test(name), `${id}: ${name} holds no space`);
      assert.equal(name, name.toLowerCase(), `${id}: ${name} is lower case`);
    }
    assert.equal(new Set(list).size, list.length, `${id}: no name twice`);
    assert.deepEqual([...list].sort(), namesIn(step), `${id}: the list is exactly the tools its call names`);
  }
});

test("the generate step is offered one tool, the read tool of its context slot: a list of exactly artifact_representation_get, no toolbox, no other tool named in its text (cinatra-ai/blog-image-generator-agent#23)", () => {
  const generate = refs.generate;
  assert.deepEqual(generate.metadata.cinatra.tools, ["artifact_representation_get"]);
  assert.deepEqual(generate.data.toolbox_ids, []);
  assert.ok(!Object.hasOwn(generate.metadata.cinatra, "toolboxes"));
  assert.deepEqual(namesIn(generate), ["artifact_representation_get"]);
  assert.ok(
    Object.hasOwn(generate.data, "imagePromptContextContextSlotBindings") ||
      /imagePromptContextContextSlotBindings/.test(generate.data.user + generate.data.system),
    "the step consumes the imagePromptContext slot answer",
  );
  assert.deepEqual(pkg.cinatra.consumes, []);
  assert.deepEqual(pkg.cinatra.toolAccess, []);
  assert.match(generate.data.system, /Do NOT call any other MCP tool/);
  assert.match(generate.data.system, /read the content of a reference with `artifact_representation_get`/);
});
