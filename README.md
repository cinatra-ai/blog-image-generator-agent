# Blog Image Generator Agent

Settle the featured image of a blog post. Give the agent the draft post and it returns one image record for the top of that post: the placement, the post the picture belongs to, the prompt the picture is made from, and alternative text. One post, one picture: nothing is settled for the body of the post.

The agent does not file the picture bytes. The blog pipeline that embeds it files the picture as an image artifact, `@cinatra-ai/image-artifact:image`, with the record's post and placement on its data.

Install from the Cinatra marketplace. A person fills in only `post`, the draft post as plain text. Everything else is hidden plumbing: the placement (always `featured`), the post reference, the run, the context slots, the optional `prompt` a caller may hand in, and the optional `websiteStyleCues` read from the company's website. No external credentials are needed; the agent uses the platform LLM bridge.

The agent returns `{ image, notes }`: `image` carries `{ placement, post, prompt, altText }`, one object, never a list. The `brandVoice` slot takes ONE stored brand-voice artifact and `imagePromptContext` takes blog-post artifacts; a PDF brand voice stops the run. This package replaces the retired `@cinatra-ai/blog-image-prompt-agent`.

Every picture is one original landscape 16:9 hero image in a clean, modern, editorial website style, with no text, letters, logos, interface screenshots, watermarks or split-panel layouts, and no named people, podcast guests, speakers or recognizable brands from the post. It should match the company website's visual tone, color direction and level of sophistication as far as the website cues allow; with no cues the prompt asks for a tasteful modern website hero style. The prompt ends with sentences that state these rules.

For local development, run `npm test`; no build step.

## Works with

- Cinatra blog-post artifacts
- Cinatra image artifacts
- Cinatra brand-voice artifacts

## Capabilities

- Read a draft blog post and decide what its featured image should show
- Write the prompt the picture is made from, in the look of the company's website
- Return exactly one image record, the featured image, and never a body one
- Carry the post the picture belongs to and its placement with the record
- Offer alternative text for a reader who cannot see the picture
