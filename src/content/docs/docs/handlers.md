---
title: Handlers and filters
description: How updates reach your code, and how to choose which ones do.
---

oxigram's dispatcher follows Pyrogram's: handlers are registered on a client, grouped, and each
one has a filter that decides which updates it receives.

## Registering handlers

The decorators on `Client` are the usual way:

```python
from oxigram import Client, filters

app = Client("my_bot", api_id=..., api_hash=..., bot_token=...)


@app.on_message(filters.command("start"))
async def start(client, message):
    await message.reply_text("Hi!")


@app.on_callback_query()
async def on_button(client, callback_query):
    await callback_query.answer("Pressed")
```

[`add_handler`](/docs/client/add_handler/) does the same with a handler object, which is useful when the function is defined
elsewhere:

```python
from oxigram.handlers import MessageHandler

app.add_handler(MessageHandler(start, filters.command("start")))
```

Handlers can be plain `def` functions too.

## Groups and propagation

Every handler belongs to a group, `0` by default. Groups run in ascending order, and inside a
group the first handler whose filter matches handles the update. Then the next group gets its
turn.

```python
@app.on_message(group=-1)
async def log_everything(client, message):
    print(message.text)  # sees every message first


@app.on_message(filters.command("save"), group=0)
async def save(client, message): ...
```

Two exceptions change that flow:

- `message.stop_propagation()` (or raising `StopPropagation`) ends dispatching: no later group
  sees the update.
- `message.continue_propagation()` (or raising `ContinuePropagation`) lets the next handler of the
  same group try the update too.

## Filters

Filters combine with `&`, `|` and `~`:

```python
@app.on_message(filters.text & filters.private & ~filters.me)
async def echo(client, message):
    await message.reply_text(message.text)
```

`filters.command` sets `message.command` to the command and its arguments, quoted arguments
included:

```python
@app.on_message(filters.command("save"))
async def save(client, message):
    # /save greeting "hello there" -> ["save", "greeting", "hello there"]
    name, *words = message.command[1:]
```

Write your own with `filters.create`:

```python
def is_admin(_, client, message):
    return message.from_user and message.from_user.id in ADMINS

admin = filters.create(is_admin)
```

The [`filters` reference](/docs/api/oxigram/filters/) lists every built-in filter.

## Raw updates

`on_raw_update` receives updates as raw TL objects, with the users and chats they mention:

```python
@app.on_raw_update(group=2)
async def raw(client, update, users, chats):
    print(type(update).__name__)
```

## Plugins

Pass `plugins` to load handlers from a package, as in Pyrogram. Inside the plugin modules, use the
class-level decorators (`@Client.on_message(...)`), which register on every client that loads
them:

```python
app = Client("my_bot", ..., plugins={"root": "plugins", "exclude": ["admin"]})
```

[Updates](/docs/updates/) lists every `on_*` decorator and its handler class, with the update each one handles.
