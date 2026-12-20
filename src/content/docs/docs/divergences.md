---
title: Known divergences
description: Where oxigram behaves differently from Pyrogram, and why.
---

oxigram aims to behave exactly like Pyrogram 2.0.106. These are the places where it doesn't.

| Divergence | Why |
|---|---|
| `CallbackQuery.message` falls back to a stub (chat and id) when the message can't be fetched | Pyrogram drops the update instead |
| Pyrogram's internal modules (`session`, `storage`, `crypto`, `file_id`, `parser`, `mime_types`) don't exist | MTProto, sessions and file ids live in the native core. The public modules (`Client`, `types`, `enums`, `filters`, `handlers`, `raw`, `errors`, `utils`, `emoji`, `sync`) are complete |
| `on_disconnect` fires once, when the client stops | grammers reconnects dropped connections itself, so there is no disconnect to report |
| `proxy` takes SOCKS5 proxies only; other schemes are ignored with a warning | grammers speaks SOCKS5 only |
| `takeout` is accepted and ignored, with a warning | Takeout sessions aren't wired up |
| Command names with regex metacharacters match literally | Pyrogram splices them into a regex, and raises on invalid ones |
| Upload MIME types are guessed by the `mime_guess` crate; `guess_mime_type` and `guess_extension` use Python's `mimetypes` without Pyrogram's extra table | Same results for common extensions; rare ones can differ |
| `.html` of crossing entities (`<b>ab<i>c</b>d</i>`) is written tag by tag | Pyrogram's output for them is mangled, and Telegram doesn't send crossing entities |
| `pyrogram.raw` is schema layer 233, not 158 | The raw API is the layer oxigram is built on |

Found another one? [Open an issue](https://github.com/oxigram/oxigram/issues).
