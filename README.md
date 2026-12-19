# Blog Image Generator Agent

Settle the featured image of a blog post. Give the agent the draft post and it returns one image record for the top of that post: the placement, the post the picture belongs to, the prompt the picture is made from, and alternative text. One post, one picture: there is no picture count, and nothing is settled for the body of the post.

The picture bytes are not filed by this agent: every write road its own flow could declare is scoped in v1 to the text-authorable types, and a picture is none of them. The blog pipeline that embeds it files the picture as an image artifact, `@cinatra-ai/image-artifact:image`, with the record's post and placement on its data.

Install from the Cinatra marketplace. The only field a person fills in is `post` - the draft post as plain text, before its review. Everything else is the runtime's own plumbing and stays hidden: the placement (always `featured`), the post the picture belongs to, the run, the context slot and the project. No external credentials are needed; the agent uses the platform LLM bridge.

The agent returns `{ image, notes }`. The `image` object carries `{ placement, post, prompt, altText }`, all four required - one object, never a list. `notes` is one or two sentences on the choice.

Two context slots let you attach material before the image is settled: `brandVoice` takes ONE stored brand-voice artifact (the blog pipeline fills it with the pick it asks for once), and `imagePromptContext` takes blog-post artifacts. In interactive runs the platform shows a context-selection UI; in autonomous mode the slot resolves from previously attached artifacts. The agent reads the brand voice's text; a PDF stops the run.

This package replaces `@cinatra-ai/blog-image-prompt-agent`, which wrote lists of image prompts. That package is retired. The agent writes its own prompt, unless a caller hands one in the optional, hidden `prompt` input.

The picture follows the same rules on both roads: one original landscape 16:9 hero image for a company blog post, in a clean, modern, editorial website style, as a polished marketing-editorial illustration or art-directed scene that makes the main business idea clear; no text, letters, logos, interface screenshots, watermarks or split-panel layouts; no named people, podcast guests, speakers or recognizable brands from the post. The brand voice may shape the look but is never drawn in the picture as a logo or a name. The prompt ends with closing sentences that state these rules, so they go with it to the picture.

For local development, run `node extension-kind-gate.mjs --package-root .` and `npm test`; no build step.

## Works with

- Cinatra blog-post artifacts
- Cinatra image artifacts
- Cinatra brand-voice artifacts

## Capabilities

- Read a draft blog post and decide what its featured image should show
- Write the prompt the picture is made from
- Return exactly one image record, the featured image, and never a body one
- Carry the post the picture belongs to and its placement with the record
- Offer alternative text for a reader who cannot see the picture
