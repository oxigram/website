---
title: Text formatting
description: Bold, links, quotes, code and more in messages, with Markdown, HTML or entities.
---

Every method that takes text or a caption parses it for formatting. By default you can write
Markdown and HTML, even in the same message:

```python
await app.send_message("me", "**bold**, <i>italic</i> and `code`")
```

## Parse modes

| [`ParseMode`](/docs/enums/ParseMode/) | What it reads |
|---|---|
| `DEFAULT` | Markdown and HTML together |
| `MARKDOWN` | Markdown only; HTML tags are sent as typed |
| `HTML` | HTML only; Markdown is sent as typed |
| `DISABLED` | Nothing: the text is sent as is |

Choose one for a call with `parse_mode`, or for every call on the client:

```python
from oxigram import Client, enums

app = Client("my_bot", ..., parse_mode=enums.ParseMode.HTML)

await app.send_message("me", "2 ** 3 = 8", parse_mode=enums.ParseMode.DISABLED)
```

[`set_parse_mode`](/docs/client/set_parse_mode/) changes the client's mode later.

## Syntax

| Format | Markdown | HTML |
|---|---|---|
| Bold | `**text**` | `<b>`, `<strong>` |
| Italic | `__text__` | `<i>`, `<em>` |
| Underline | `--text--` | `<u>`, `<ins>` |
| Strikethrough | `~~text~~` | `<s>`, `<del>`, `<strike>` |
| Spoiler | `\|\|text\|\|` | `<spoiler>`, `<tg-spoiler>`, `<span class="tg-spoiler">` |
| Code | `` `text` `` | `<code>` |
| Link | `[text](https://example.com)` | `<a href="https://example.com">` |
| Mention by id | `[text](tg://user?id=123456)` | `<a href="tg://user?id=123456">` |
| Date and time | `![text](tg://time?unix=1647531900&format=wDT)` | `<tg-time unix="1647531900" format="wDT">` |
| Custom emoji | (none) | `<emoji id="123">`, `<tg-emoji emoji-id="123">` |

This is Pyrogram's Markdown, not Telegram's MarkdownV2: `__` is italic, `--` is underline, and
single `*` and `_` mean nothing.

A date is shown in each reader's time zone. Its `format` is `r` for relative time, or any of `w`
(day of the week), `d` or `D` (short or long date) and `t` or `T` (short or long time), in that
order.

A mention by id only works for users the client has already met. For others the text is sent
without the link. `user.mention` writes the mention for you.

### Code blocks

In Markdown the rest of the first line is the language:

````python
await app.send_message("me", "```python\nprint('hi')\n```")
````

In HTML, use `<pre language="python">` or `<pre><code class="language-python">`. A Markdown block
that opens and closes on one line has no language.

### Quotes

In Markdown, start each line with `>` and a space. `**>` on the first line makes the quote
expandable: long ones are shown collapsed.

```python
await app.send_message("me", "> a quote\n> on two lines\nand a reply to it")
await app.send_message("me", "**> a long quote\n> that starts collapsed")
```

In HTML, use `<blockquote>` and `<blockquote expandable>`.

## Text you didn't write

Names, titles and other people's messages can contain markup. In HTML, escape them:

```python
import html

name = html.escape(message.from_user.first_name)
await message.reply_text(f"<b>{name}</b> joined", parse_mode=enums.ParseMode.HTML)
```

Markdown has no escape character, so prefer HTML for messages built from text you don't control.

## Reading formatting back

`message.text` and `message.caption` are strings that remember their formatting. `.html` and
`.markdown` write it back as markup:

```python
@app.on_message(filters.text)
async def echo(client, message):
    await message.reply_text(message.text.html, parse_mode=enums.ParseMode.HTML)
```

Send `.html` with `ParseMode.HTML`. Everything that isn't formatting is escaped in it, so the text
comes back the same. `.markdown` can't escape anything and leaves custom emoji out.

The spans themselves are in `message.entities` and `message.caption_entities`. Their offsets count
UTF-16 code units, and so do the indices of `message.text`:

```python
for entity in message.entities or []:
    print(entity.type, message.text[entity.offset : entity.offset + entity.length])
```

## Entities instead of markup

Pass `entities` (`caption_entities` for captions) to place the formatting yourself. The text is
then sent as is:

```python
from oxigram.types import MessageEntity

await app.send_message(
    "me",
    "Hello world",
    entities=[MessageEntity(type=enums.MessageEntityType.BOLD, offset=6, length=5)],
)
```

## In the compatibility packages

Clients from `pyrogram` and `hydrogram` read and write exactly what Pyrogram 2.0.106 did. They
don't know Markdown quotes, dates, expandable quotes, or the tags `<ins>`, `<tg-spoiler>`,
`<span class="tg-spoiler">` and `<tg-emoji>`. See
[Known divergences](/docs/divergences/#formatting).
