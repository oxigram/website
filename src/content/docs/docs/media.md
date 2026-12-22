---
title: Files and media
description: Send photos, videos and files, follow uploads, and download what you receive.
---

## Sending

Each kind of media has its method: [`send_photo`](/docs/client/send_photo/),
[`send_video`](/docs/client/send_video/), [`send_audio`](/docs/client/send_audio/),
[`send_document`](/docs/client/send_document/) and more, with `message.reply_photo` and the like as
shortcuts. They all take the file in any of these forms:

```python
import io

await app.send_photo("me", "photos/cat.jpg")  # a local path
await app.send_photo("me", "https://example.com/cat.jpg")  # a URL Telegram downloads
await app.send_photo("me", message.photo.file_id)  # a file already on Telegram

image = io.BytesIO(data)  # bytes, or a binary file object
image.name = "cat.jpg"
await app.send_photo("me", image, caption="A **cat**")
```

Telegram compresses photos. To keep the original file, use `send_document`.

Sending by `file_id` uploads nothing, so keep the `file_id` of files you send often. A `file_id`
belongs to the account that got it: another bot can't use it.

### Albums

[`send_media_group`](/docs/client/send_media_group/) sends 2 to 10 items as one album. Photos and
videos can be mixed; audios and documents only go with their own kind.

```python
from oxigram.types import InputMediaPhoto, InputMediaVideo

await app.send_media_group(
    "me",
    [
        InputMediaPhoto("one.jpg", caption="Our trip"),
        InputMediaVideo("two.mp4"),
    ],
)
```

## Downloading

`message.download()` saves a message's media and returns the file's path:

```python
@app.on_message(filters.document)
async def save(client, message):
    path = await message.download(f"downloads/{message.id}")
    await message.reply_text(f"Saved as {path}")
```

The argument is the file's path, or a directory to save it in if it ends in `/`. Without one, the
file goes into `downloads/`. In both of those cases it keeps the name its sender gave it and
replaces a file of the same name, so choose the whole path yourself when strangers can send you
files.

[`download_media`](/docs/client/download_media/) does the same from the client, and also takes a
`file_id` or a media object.

To skip the disk, download into memory:

```python
file = await message.download(in_memory=True)  # an io.BytesIO
data = file.getvalue()
```

For large files, [`stream_media`](/docs/client/stream_media/) gives 1 MiB at a time:

```python
async for chunk in app.stream_media(message):
    process(chunk)
```

## Progress

Uploads and downloads take a `progress` callback, called with the bytes done and the total.
`progress_args` are passed after them:

```python
async def progress(current, total, label):
    if total:
        print(f"{label}: {current * 100 / total:.0f}%")


await app.send_video("me", "movie.mp4", progress=progress, progress_args=("movie",))
```

The total of a download is `0` when it isn't known, as with a bare `file_id`. Calling
[`app.stop_transmission()`](/docs/client/stop_transmission/) in the callback cancels the transfer,
and the method returns `None`.
