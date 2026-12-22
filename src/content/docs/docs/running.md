---
title: Signing in and running
description: Sign in as a bot or a user, keep the session, and run one client or several.
---

## Bots and user accounts

With a `bot_token`, the client signs in as that bot. Without one, it signs in as a user: the first
start asks on the console for the phone number, the code Telegram sends, and the two-step
verification password if the account has one.

```python
bot = Client("my_bot", api_id=..., api_hash=..., bot_token="123456:AA...")
user = Client("my_account", api_id=..., api_hash=...)
```

Both keep their session in a file, `my_bot.session` and `my_account.session`, so later starts don't
ask again. Some methods only work for bots and others only for users; each method's page says so.

:::caution
A session file or string gives full access to the account. Keep it out of version control, and
don't share it.
:::

## Session strings

Where there's no disk to keep a file on, or no console to sign in from, use a session string. Make
one on your own machine:

```python
with Client("my_account", api_id=..., api_hash=...) as app:
    print(app.export_session_string())
```

Then pass it as `session_string`. The session stays in memory:

```python
app = Client("my_account", api_id=..., api_hash=..., session_string=os.environ["SESSION"])
```

## Running

[`app.run()`](/docs/client/run/) starts the client and handles updates until Ctrl+C or a stop
signal. That's all most bots need.

To do something and exit, use the client as a context manager:

```python
import asyncio


async def main():
    async with Client("my_account", api_id=..., api_hash=...) as app:
        await app.send_message("me", "Done!")


asyncio.run(main())
```

To run next to other async code, start and stop it yourself. `idle` waits for the stop signal:

```python
from oxigram import idle


async def main():
    await app.start()
    await app.send_message("me", "I'm up")
    await idle()
    await app.stop()


asyncio.run(main())
```

Several clients run together with `compose`:

```python
from oxigram import compose

compose([bot, user])
```

## Updates missed while offline

A client only sees the updates that arrive while it runs. With `catch_up=True`, it first receives
those that came since it last stopped:

```python
app = Client("my_bot", ..., catch_up=True)
```

With `no_updates=True` it receives none, which suits scripts that only make calls.

[Client](/docs/client/) lists the constructor's other options, such as `proxy`, `workers` and
`workdir`.
