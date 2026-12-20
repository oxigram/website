---
title: New in oxigram
description: Features past Pyrogram 2.0.106, available when you import oxigram.
---

These go past Pyrogram 2.0.106. They're available to clients created from `oxigram`. The
`pyrogram` and `hydrogram` compatibility packages show what Pyrogram would (see
[Coming from Pyrogram](/docs/coming-from-pyrogram/#the-compatibility-packages-are-frozen)).

## Messages and formatting

**Forum topics.** `create_forum_topic`, `edit_forum_topic`, `close_forum_topic` /
`reopen_forum_topic`, `delete_forum_topic`, `hide_general_forum_topic` /
`unhide_general_forum_topic`, `get_forum_topics` and `get_forum_topics_by_id`. `Chat.is_forum`,
`Message.message_thread_id` and `is_topic_message` describe where a message is, and the topic
service messages (`forum_topic_created`, …) have filters.

**Replies.** Every send method takes `message_thread_id`, to post in a forum topic, and
`reply_parameters` (`ReplyParameters`), to reply to a message in another chat or quote part of
it. `forward_messages` and `copy_message` take the topic too. `Message.reply_*` on a topic message
stays in the topic, and received replies carry their `Message.quote`.

**Message effects.** Every send method takes `message_effect_id`, the animation played over the
message in private chats. Received messages carry `Message.effect_id`.

**Formatting.** Expandable blockquotes (`<blockquote expandable>`) and date entities
(`<tg-time unix=… format=…>`, or Markdown's `![text](tg://time?unix=…&format=…)`). Both read back
through `.html` and `.markdown`.

**Link previews.** `link_preview_options` (`LinkPreviewOptions`: no preview, another URL, small or
large media, above the text) on `send_message` and the text edits, and
`Message.link_preview_options`.

**Captions above media.** `show_caption_above_media` on `send_photo`, `send_video`,
`send_animation`, `send_cached_media`, the `InputMedia` descriptors and the caption edits.

## Keyboards

**Inline buttons.** `copy_text` (`CopyTextButton`) and `switch_inline_query_chosen_chat`
(`SwitchInlineQueryChosenChat`) on `InlineKeyboardButton`, sent and received.

**Requesting users and chats.** `KeyboardButton` takes `request_users`
(`KeyboardButtonRequestUsers`) and `request_chat` (`KeyboardButtonRequestChat`). The choice
arrives as `Message.users_shared` or `Message.chat_shared`, with the filters
`filters.users_shared` and `filters.chat_shared`.

## Chats and reactions

**Rights.** `ChatPermissions` grants media kinds one by one (`can_send_photos`,
`can_send_videos`, `can_send_documents`, …) and adds `can_manage_topics`. A kind left out follows
`can_send_media_messages`. `ChatPrivileges` adds `can_manage_topics` and the story rights.

**Reactions.** `send_reaction` and `Message.react` take a custom emoji id or a list of reactions,
and `add_to_recent`. `get_available_reactions` lists the emoji reactions Telegram offers.

**Reaction updates**, for bots administering the chat: `@app.on_message_reaction` gets who changed
which reactions on a message, and `@app.on_message_reaction_count` gets a channel post's anonymous
counts.

## Stories

**Posting and managing.** `send_story` (photo or video, with `StoryPrivacy`, period and pinning),
`edit_story`, `delete_stories`, `pin_stories` / `unpin_stories`, `get_stories`,
`get_chat_stories`, `get_pinned_stories`, `get_stories_archive`, `read_stories` and
`export_story_link`. `Story` has bound methods (`delete`, `edit`, `pin`, `download`, …).

**Content.** Clickable areas (locations, venues, suggested reactions, channel posts, links, weather
and gifts), music, `repost_story` and `forward_story`.

**Interactions.** `send_story_reaction`, `get_story_viewers`, `get_story_reactions`,
`get_stories_views`, `increment_story_views` and `report_stories`.

**The story list.** `get_all_stories`, hiding and showing stories per chat or for everyone,
`activate_stealth_mode`, `search_stories` by hashtag or cashtag, and story albums.

**Updates**, for user accounts: `@app.on_story`, `@app.on_stories_read`,
`@app.on_story_reaction` and `@app.on_stealth_mode`.
