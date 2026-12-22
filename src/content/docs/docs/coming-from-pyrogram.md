---
title: Coming from Pyrogram
description: Run an existing Pyrogram or Hydrogram bot on oxigram.
---

oxigram implements the API of Pyrogram 2.0.106, Pyrogram's last release. Bots written for it, or
for Hydrogram, run on oxigram without changes.

## Your imports keep working

oxigram installs `pyrogram` and `hydrogram` packages next to its own. A bot that imports
`pyrogram` gets oxigram's implementation:

```python
from pyrogram import Client, filters  # runs on oxigram
```

The `hydrogram` package includes Hydrogram's `helpers` (`ikb`, `kb`, …) and `raw.all.layer`.

Uninstall the real Pyrogram and Hydrogram before installing oxigram. Packages with the same names
can't coexist, and only one of them wins the import.

## Moving a bot over

New code should import `oxigram`, which is where new features live. Moving a bot over means
replacing the package name in its imports:

```diff lang="python"
- from pyrogram import Client, filters
- from pyrogram.types import Message
+ from oxigram import Client, filters
+ from oxigram.types import Message
```

The class names, method signatures and handler decorators are the same. Two things change:

- The client starts seeing what's [new in oxigram](/docs/new-in-oxigram/), such as new kinds of
  messages.
- Text formatting goes past Pyrogram's. Lines that start with `> ` become quotes in Markdown, and
  `message.text.html` escapes all of the text, so send it with `ParseMode.HTML`. See
  [Known divergences](/docs/divergences/#formatting) for the full list.

## The compatibility packages are frozen

The `pyrogram` and `hydrogram` packages keep the behavior those libraries had, so an old bot never
sees something it doesn't expect:

- Anything new that a bot could observe (new kinds of media, service messages or entities, new
  update types) only reaches clients created from `oxigram`. A `pyrogram.Client` keeps seeing
  messages the way Pyrogram did.
- Signatures only gain optional keyword arguments. Nothing that works under Pyrogram changes
  meaning.
- The raw API is the exception: `pyrogram.raw` exposes the schema layer oxigram is built on
  (layer 237), not Pyrogram's layer 158.

## Session files

oxigram reads and writes Pyrogram's session files: `{name}.session` in `workdir`, in Pyrogram
2.0.106's sqlite layout. An existing bot or user session works as is, and Pyrogram can still open
the file afterwards.

## What's different

A few behaviors differ from Pyrogram on purpose, or because of how grammers works. They're listed
in [Known divergences](/docs/divergences/).
