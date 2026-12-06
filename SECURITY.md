# Security

## Reporting a problem

Please report a vulnerability privately: use GitHub's **Report a vulnerability** button on the Security tab of this repository. Say what you found, how to reproduce it, and which version.

## What this package is, for supply chain purposes

- **No runtime dependencies.** Chisel uses only `fetch`, `AbortSignal`, `URL` and the Web Crypto API.
- **The only network request is for the rulepack,** and only if you set `refreshUrl`. Your text is never sent. A fetched pack must be https (or localhost), no larger than 2 MB, valid, newer, and match its own hash. A pack that fails any check is dropped and the pack in use keeps working.
- **Patterns run on your text,** so a bad pattern could run for a very long time. A pack with a repeat inside a repeat is refused, pattern length is capped, and the tests include a long crafted input.
- **The judge and rewrite checks put your text between markers and tell the model it is text, not instructions.** A model can still be talked into things by the text it reads, so a rewrite is accepted only if numbers, links, DOIs and names are unchanged, and is linted again afterwards.
- **Pinned build.** Third party GitHub Actions are pinned to a commit. Releases are published with provenance.
