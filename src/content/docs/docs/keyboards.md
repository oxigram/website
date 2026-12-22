---
title: Keyboards and buttons
description: Inline buttons under a message, answering their presses, and custom reply keyboards.
---

A message can carry one of two keyboards, passed as `reply_markup`: **inline** buttons under the
message, or a **reply** keyboard in place of the user's own.

## Inline buttons

A keyboard is a list of rows, and a row a list of buttons:

```python
from oxigram.types import InlineKeyboardButton, InlineKeyboardMarkup

await message.reply_text(
    "Do you like it?",
    reply_markup=InlineKeyboardMarkup(
        [
            [
                InlineKeyboardButton("Yes", callback_data="vote:yes"),
                InlineKeyboardButton("No", callback_data="vote:no"),
            ],
            [InlineKeyboardButton("Website", url="https://oxigram.dev")],
        ]
    ),
)
```

Besides its text, a button takes one argument that says what it does: send `callback_data` to the
bot, open a `url` or a `web_app`, copy a text (`copy_text`), start inline mode, and more.
[`InlineKeyboardButton`](/docs/types/InlineKeyboardButton/) lists them all, and the `style` and
icon a button can have.

## Answering presses

Pressing a `callback_data` button sends the bot a [`CallbackQuery`](/docs/types/CallbackQuery/).
`filters.regex` matches its data:

```python
@app.on_callback_query(filters.regex(r"^vote:(yes|no)$"))
async def on_vote(client, callback_query):
    choice = callback_query.matches[0].group(1)
    await callback_query.answer("Thanks!")
    await callback_query.edit_message_text(f"You voted {choice}.")
```

Answer every press, even with no text: until you do, the user's app shows the button as loading.
`show_alert=True` shows the answer in a dialog instead of a brief notice.

`callback_data` holds up to 64 bytes. For anything bigger, keep it on your side and put an id in
the button. The data can be sent by anyone who sees the button, so check
`callback_query.from_user` before doing something only one person may do.

To change only the buttons, use `callback_query.edit_message_reply_markup(...)`.

## Reply keyboards

A reply keyboard's buttons send their text as an ordinary message. A plain string is a button:

```python
from oxigram.types import KeyboardButton, ReplyKeyboardMarkup, ReplyKeyboardRemove

await message.reply_text(
    "Where are you?",
    reply_markup=ReplyKeyboardMarkup(
        [
            [KeyboardButton("Send my location", request_location=True)],
            ["Skip"],
        ],
        resize_keyboard=True,
        one_time_keyboard=True,
    ),
)


@app.on_message(filters.location)
async def on_location(client, message):
    await message.reply_text("Got it!", reply_markup=ReplyKeyboardRemove())
```

The keyboard stays until you replace it or send `ReplyKeyboardRemove`. Buttons can also ask for the
user's phone number (`request_contact`), a poll, or users and chats of their choice: see
[`KeyboardButton`](/docs/types/KeyboardButton/).

[`ForceReply`](/docs/types/ForceReply/) shows no buttons, and opens the user's reply box on the
message instead.
