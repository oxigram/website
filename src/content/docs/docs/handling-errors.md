---
title: Errors and flood waits
description: Catch what Telegram refuses, wait out rate limits, and find errors raised in handlers.
---

When Telegram refuses a request, the method raises an exception named after the error. They're all
in `oxigram.errors`:

```python
from oxigram.errors import UserIsBlocked

try:
    await app.send_message(user_id, "Your order has shipped")
except UserIsBlocked:
    forget(user_id)
```

Each one belongs to a family by its code, such as `BadRequest` (400) or `Forbidden` (403), and
every family is an `RPCError`. Catch the most specific one you can handle:

```python
from oxigram.errors import Forbidden, RPCError

try:
    await app.send_message(user_id, "Hello")
except Forbidden:
    ...  # blocked, kicked, or no right to write there
except RPCError as e:
    print(e.CODE, e.ID, e)
```

An error oxigram has no name for is raised as its family. [Errors](/docs/errors/) lists them all.

## Flood waits

Telegram limits how fast you can make requests. Past the limit it answers with a number of seconds
to wait.

oxigram sleeps through waits of up to 10 seconds and sends the request again, so you don't see
them. Longer ones raise `FloodWait`, with the seconds in `value`:

```python
import asyncio

from oxigram.errors import FloodWait


async def send(chat_id, text):
    while True:
        try:
            return await app.send_message(chat_id, text)
        except FloodWait as e:
            await asyncio.sleep(e.value)
```

`sleep_threshold` changes the limit. A higher one suits scripts that can afford to wait, and `0`
raises every flood wait:

```python
app = Client("my_account", ..., sleep_threshold=60)
```

## Errors in handlers

An exception in a handler doesn't stop the client. It's logged with its traceback, and the next
updates are handled as usual. Turn on logging to see more of what the client does:

```python
import logging

logging.basicConfig(level=logging.INFO)
```

## Common errors

| Error | Usual cause |
|---|---|
| `PeerIdInvalid` | The client hasn't met this user or chat, so it can't address it by id. Use the username, or have the user write to the bot first |
| `MessageNotModified` | An edit that changes nothing. Usually safe to ignore |
| `ChatAdminRequired` | The account lacks an admin right the method needs |
| `UserIsBlocked` | The user blocked the bot |
