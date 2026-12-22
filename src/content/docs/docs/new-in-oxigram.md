---
title: New in oxigram
description: Features past Pyrogram 2.0.106, available when you import oxigram.
---

These go past Pyrogram 2.0.106, up to Telegram's schema layer 237. They're available to clients
created from `oxigram`. The `pyrogram` and `hydrogram` compatibility packages keep Pyrogram's
behavior: their clients don't see the new kinds of messages, entities and updates, and calls written
for Pyrogram send what they did (see
[Coming from Pyrogram](/docs/coming-from-pyrogram/#the-compatibility-packages-are-frozen)). Updates
those clients don't handle still reach their raw handlers.

Every method below has a page under [Client](/docs/client/), and every type one under
[Types](/docs/types/).

## Messages and formatting

**Forum topics.** `create_forum_topic`, `edit_forum_topic`, `close_forum_topic` /
`reopen_forum_topic`, `delete_forum_topic`, `hide_general_forum_topic` /
`unhide_general_forum_topic`, `get_forum_topics` and `get_forum_topics_by_id`.
`get_forum_topic_icon_stickers` lists the custom emoji any topic can have as its icon, and
`unpin_all_chat_messages` can unpin in a single topic. `Chat.is_forum`,
`Message.message_thread_id` and `is_topic_message` describe where a message is, and the topic
service messages (`forum_topic_created`, …) have filters.

**Replies.** Every send method takes `message_thread_id`, to post in a forum topic, and
`reply_parameters` (`ReplyParameters`), to reply to a message in another chat or quote part of
it. `forward_messages` and `copy_message` take the topic too. `Message.reply_*` on a topic message
stays in the topic, and received replies carry their `Message.quote`. A reply to a message in
another chat carries `Message.external_reply` (`ExternalReplyInfo`, with the message's origin,
chat and media), and a reply to a story `Message.reply_to_story`.

**Forwards.** `Message.forward_origin` says where a forwarded message came from, as a
`MessageOrigin`: a user, a user who hides their account, a group's anonymous admin or a channel
post. Pyrogram's `forward_*` attributes stay as they were. `copy_messages` copies several messages
in one request.

**Message effects.** Every send method takes `message_effect_id`, the animation played over the
message in private chats, and so do `forward_messages` and `copy_message`. Received messages carry
`Message.effect_id`.

**Formatting.** Quotes in Markdown (lines that start with `> `), expandable quotes (`**> `, or
`<blockquote expandable>`) and dates (`![text](tg://time?unix=…&format=…)`, or
`<tg-time unix=… format=…>`). HTML also takes the Bot API's `<tg-spoiler>`,
`<span class="tg-spoiler">`, `<ins>`, `<tg-emoji emoji-id=…>` and
`<pre><code class="language-…">`. All of them read back through `.html`, and `.html` of a received
message always gives the same text back. TON addresses arrive as `TON_ADDRESS` entities. See
[Text formatting](/docs/formatting/).

**Link previews.** `link_preview_options` (`LinkPreviewOptions`: no preview, another URL, small or
large media, above the text) on `send_message` and the text edits, and
`Message.link_preview_options`.

**Captions above media.** `show_caption_above_media` on `send_photo`, `send_video`,
`send_animation`, `send_cached_media`, the `InputMedia` descriptors and the caption edits.

**Media.** Live photos: `send_live_photo` sends a still photo with its short video, and
`InputMediaLivePhoto` puts one in an album or a media edit. `send_video` and `InputMediaVideo` take
a `cover` and a `start_timestamp`, and a received `Video` lists its other `qualities`.
`send_location` takes `live_period` to share a live location, which `edit_message_live_location`
moves and `stop_message_live_location` stops.

**Reading and searching.** `get_message_read_date` says when the other user read a message in a
private chat, and `get_message_reactors` who reacted with what. `translate_text` and
`translate_message_text` use Telegram's translator, and `transcribe_audio` turns a voice message or
video note into text. Channel posts carry their `Message.fact_check` (`get_fact_checks` fetches
them again), and `search_posts` searches the posts of every public channel.

**Message details.** `Message` gains `sender_boost_count`, `sender_tag`, `sender_business_bot`,
`is_from_offline`, `paid_star_count` and `is_paid_post`.

## Received message kinds and service messages

New media kinds, each with its attribute and a filter: giveaways and their winners (`giveaway`,
`giveaway_winners`), invoices (`invoice`), paid media (`paid_media`, a preview until bought),
checklists (`checklist`), live photos (`live_photo`) and HTML widgets (`widget`). A live location is
a `Location` with `live_period`, `heading` and `proximity_alert_radius`. Rich messages carry
`Message.rich_message` (see [Rich messages](#rich-messages-and-drafts)).

New service messages, each with its type and a filter:

- giveaways and boosts: `giveaway_created`, `giveaway_completed`, `boost_added`;
- payments: `successful_payment`, `refunded_payment`;
- gifts: `gift`, `unique_gift`, `gift_upgrade_sent`;
- checklists and polls: `checklist_tasks_done`, `checklist_tasks_added`, `poll_option_added`,
  `poll_option_deleted`;
- suggested posts: `suggested_post_approved`, `suggested_post_approval_failed`,
  `suggested_post_declined`, `suggested_post_paid`, `suggested_post_refunded`;
- chats: `chat_background_set`, `write_access_allowed`, `proximity_alert_triggered`,
  `message_auto_delete_timer_changed`, `chat_owner_left`, `chat_owner_changed`,
  `paid_message_price_changed`, `direct_message_price_changed`, `paid_messages_waived`;
- communities, managed bots and TON: `community_chat_added`, `community_chat_removed`,
  `community_chat_joined`, `managed_bot_created`, `ton_wallet_transfer`.

## Keyboards

**Inline buttons.** `copy_text` (`CopyTextButton`), `switch_inline_query_chosen_chat`
(`SwitchInlineQueryChosenChat`) and `pay`, an invoice's Pay button, on `InlineKeyboardButton`, sent
and received. Inline buttons can be disabled (`DisabledButton`).

**Styles and icons.** `InlineKeyboardButton` and `KeyboardButton` take a `style` (`"primary"`,
`"danger"` or `"success"`) and an `icon_custom_emoji_id`. `InlineKeyboardMarkup` and
`ReplyKeyboardMarkup` take `force_reply`.

**Requesting users, chats and bots.** `KeyboardButton` takes `request_users`
(`KeyboardButtonRequestUsers`), `request_chat` (`KeyboardButtonRequestChat`) and
`request_managed_bot` (`KeyboardButtonRequestManagedBot`), which asks the user to create a bot for
yours to manage. The choice arrives as `Message.users_shared` or `Message.chat_shared`, with the
filters `filters.users_shared` and `filters.chat_shared`.

## Sending options

Besides the options above, the senders take:

- `business_connection_id`, to send on behalf of a connected business account. The message edits,
  pins, `send_chat_action` and `delete_messages` take it too, and the bound methods of a business
  message use its connection by themselves.
- `allow_paid_broadcast`, to pay Telegram Stars to send past the broadcast limit, and
  `paid_message_star_count`, the Stars to pay for messaging a chat that charges for messages.
- `direct_messages_topic_id`, to send to a topic of a channel's direct messages chat. Most
  senders also take `suggested_post_parameters` (`SuggestedPostParameters`), to suggest the message
  as a post to the channel. `approve_suggested_post` and `decline_suggested_post` answer a suggestion.
- `ephemeral_message_parameters`, on `send_message` and the media senders (see
  [Ephemeral messages](#ephemeral-messages)).

## Chats and members

**Rights.** `ChatPermissions` grants media kinds one by one (`can_send_photos`,
`can_send_videos`, `can_send_documents`, …) and adds `can_manage_topics`, `can_react_to_messages`
and `can_edit_tag`. A media kind left out follows `can_send_media_messages`. `ChatPrivileges` adds
`can_manage_topics`, the story rights, `can_manage_direct_messages`, `can_manage_tags` and
`can_send_welcome_messages`. A new right is only sent when it's granted, so calls written for
Pyrogram send what they did.

**Members.** `set_chat_member_tag` sets the tag shown next to a regular member's name, and
`ChatMember.tag` reads it. A subscriber's `until_date` is when their subscription ends.
`ChatMemberUpdated` says whether the member joined through a join request or a folder link.

**Chat details.** Chats and users carry their name and profile colors and `active_usernames`, and
chats their emoji status. `get_chat` also fills the Bot API's newer `ChatFullInfo` fields: business
intro, location and opening hours, birthdate, personal channel, accepted gift types, rating and
profile audio for users; `max_reaction_count`, `unrestrict_boost_count`, `has_visible_history`,
`can_send_paid_media`, `parent_chat` and more for groups and channels; and `community`,
`ton_wallet_card`, `share_theme` and a bot's `profile_widget`. `get_chat_share_theme_backdrops`
lists the backdrops a share theme may use. A bot's `User` says what it can do (`can_join_groups`,
`supports_inline_queries`, `can_connect_to_business`, …).

**Colors and usernames.** `update_chat_color` changes a channel's or supergroup's name and profile
colors, and `set_chat_emoji_status` a channel's emoji status. `toggle_username` and
`reorder_usernames` work on channels and supergroups as on your own account.

**Sticker sets.** `set_chat_sticker_set` and `delete_chat_sticker_set` choose the sticker set of a
supergroup.

**Reactions.** `send_reaction` and `Message.react` take a custom emoji id or a list of reactions,
and `add_to_recent`. `get_available_reactions` lists the emoji reactions Telegram offers.
`delete_message_reaction` and `delete_all_message_reactions` remove other members' reactions in
groups.

**Invite links and join requests.** `create_chat_subscription_invite_link` makes a channel link
that members pay Telegram Stars for every period, and `edit_chat_subscription_invite_link` renames
one. A bot assigned to process a chat's join requests answers with
`answer_chat_join_request_query`, or shows the user a Mini App first with
`send_chat_join_request_web_app`.

**Boosts.** `get_boosts_status`, `get_boosts` and `get_user_chat_boosts` read a chat's boosts.
User accounts list their boost slots with `get_my_boosts` and boost a chat with `apply_boost`.
`get_giveaway_info` says whether you take part in a giveaway or won it. `get_similar_channels`
lists the channels Telegram recommends.

## Updates and handlers

New decorators, each with its handler class in `oxigram.handlers`:

- `@app.on_business_connection`, `@app.on_business_message`, `@app.on_edited_business_message`
  and `@app.on_deleted_business_messages`, for bots connected to business accounts. Business
  messages reach only these, never `on_message`; presses of their buttons reach
  `on_callback_query`.
- `@app.on_guest_message`, for [guest mode](#guest-mode).
- `@app.on_pre_checkout_query`, `@app.on_shipping_query`, `@app.on_purchased_paid_media` and
  `@app.on_subscription`, for [payments](#payments-and-telegram-stars).
- `@app.on_chat_boost` and `@app.on_removed_chat_boost`, for bots administering a chat.
- `@app.on_poll_answer`, for votes in non-anonymous polls the bot sent. `on_poll` keeps getting the
  poll's totals.
- `@app.on_managed_bot`, when a user creates a bot for yours to manage or a managed bot's token or
  owner changes.
- `@app.on_stopped_message_generation`, when a user stops a streamed draft.
- `@app.on_widget_query`, `@app.on_shared_widget_query` and `@app.on_profile_widget_query`, for
  [HTML widgets](#html-widgets).
- `@app.on_message_reaction` and `@app.on_message_reaction_count`, for bots administering the chat:
  who changed which reactions on a message, and a channel post's anonymous counts.

## Payments and Telegram Stars

**Invoices.** `send_invoice` (and `Message.reply_invoice`) sends an invoice and
`create_invoice_link` makes a link to one, subscriptions included. Telegram Stars invoices have the
currency `"XTR"` and no provider token. `InputInvoiceMessageContent` sends an invoice from an inline
result.

**Checkout.** `PreCheckoutQuery.answer` or `answer_pre_checkout_query`, and `ShippingQuery.answer`
or `answer_shipping_query` (with `ShippingOption` and `LabeledPrice`). Payments arrive as the
`successful_payment` and `refunded_payment` service messages.

**Paid media.** `send_paid_media` sends photos, videos and live photos that users pay Stars to see,
with a payload each purchase carries back to `on_purchased_paid_media`.

**Stars.** `get_my_star_balance`, `get_star_transactions`, `refund_star_payment` and
`edit_user_star_subscription`, which cancels a user's subscription to the bot. User accounts send
paid reactions to channel posts with `send_paid_reaction`, and list and cancel their own
subscriptions with `get_star_subscriptions` and `edit_star_subscription`.

## Gifts

**Sending.** `get_available_gifts` lists the gifts that can be sent, `send_gift` sends one to a
user or channel (and can pay its upgrade), and `gift_premium_subscription` gifts Telegram Premium,
all paid in Stars.

**Owned gifts.** `get_user_gifts` and `get_chat_gifts` page through the gifts a user or channel
owns, and `get_unique_gift` finds a unique gift by name. `convert_gift_to_stars`, `upgrade_gift`
and `transfer_gift` act on a business account's gifts or, for user accounts, on your own and your
channels'. `show_gift` and `hide_gift` choose what your profile shows.

**Resale.** `set_gift_resale_price` puts a unique gift up for sale, `search_gifts_for_resale` lists
the ones for sale, and `send_resold_gift` buys one.

**Verification and emoji statuses.** Bots of organizations verify users and chats with
`verify_user` and `verify_chat`, and take it back with `remove_user_verification` and
`remove_chat_verification`. `set_user_emoji_status` sets the emoji status of a user who allowed it.

## Business accounts

**As a bot.** `get_business_connection` fetches a connection. A connected bot acts for the account:
`read_business_message`, `delete_business_messages`, its name, username, bio and profile photo
(`set_business_account_*`, `remove_business_account_profile_photo`), which gifts it accepts
(`set_business_account_gift_settings`), its Stars (`get_business_account_star_balance`,
`transfer_business_account_stars`), its gifts (`get_business_account_gifts`,
`delete_business_account_gift`) and its stories (`post_story`, `delete_story`; `edit_story` and
`repost_story` take `business_connection_id`).

**As the account.** `set_business_opening_hours`, `set_business_location` and `set_business_intro`
set the business profile, and `set_business_greeting_message` and `set_business_away_message` its
automatic messages. `get_quick_replies`, `get_quick_reply_messages`, `rename_quick_reply` and
`delete_quick_reply` manage quick replies, and `get_connected_bots`, `connect_bot` and
`disconnect_bot` the bots that manage its chats.

## Bot settings and profile

**Profile.** `set_my_name`, `set_my_description` and `set_my_short_description`, for every user or
one language, with their `get_my_*` counterparts. `set_my_profile_photo` and
`remove_my_profile_photo` change the bot's photo.

**Settings.** `set_my_settings` changes what @BotFather sets: inline mode and its placeholder,
joining groups, privacy mode, business connections, managed bots, guest and join request queries,
topics in private chats, and more. Only the settings passed change.

**Managed bots.** `get_managed_bot_token`, `replace_managed_bot_token`,
`get_managed_bot_access_settings` and `set_managed_bot_access_settings` manage the bots a bot
manages.

**Mini Apps and inline mode.** `save_prepared_inline_message` and `save_prepared_keyboard_button`
prepare a message or a button for a Mini App user. `answer_inline_query` and `InlineQuery.answer`
take `button` (`InlineQueryResultsButton`), which opens a Web App or a private chat with the bot
above the results.

**Inline results.** `InlineQueryResultGame` sends a game, and any result can send a location, venue
or contact in place of its own content, with `InputLocationMessageContent`,
`InputVenueMessageContent` and `InputContactMessageContent`.

**Telegram Passport.** The documents a user shares with the bot arrive, encrypted, as
`Message.passport_data` (`filters.passport_data`). `set_passport_data_errors` tells the user what is
wrong with them.

**Inviting users.** `invite_users_to_bot` lets a bot's owner invite users to the private chat with
the bot, which then gets a `write_access_allowed` service message naming the inviter.

## Stickers

`get_sticker_set` reads a sticker set. Bots upload files with `upload_sticker_file`, make sets with
`create_new_sticker_set` (`InputSticker`), change their stickers with `add_sticker_to_set`,
`replace_sticker_in_set`, `set_sticker_position_in_set`, `delete_sticker_from_set`,
`set_sticker_emoji_list`, `set_sticker_keywords` and `set_sticker_mask_position`, and change or
delete the set with `set_sticker_set_title`, `set_sticker_set_thumbnail`,
`set_custom_emoji_sticker_set_thumbnail` and `delete_sticker_set`.

## Polls and checklists

**Polls.** `send_poll` and `Message.reply_poll` take formatted questions and options
(`InputPollOption`), every correct answer of a quiz (`correct_option_ids`), `allows_revoting`,
`shuffle_options`, `allow_adding_options`, `hide_results_until_closes`, `members_only`,
`country_codes` and a description. They also take `media` and `explanation_media`, and an option
its own `media` (`InputMediaSticker`, `InputMediaLocation`, `InputMediaVenue` and `InputMediaLink`
describe the kinds only polls take). Received `Poll`s carry their formatting, settings and media
back.

**Checklists.** `send_checklist` sends an `InputChecklist` (bots through a business connection),
and `edit_message_checklist` replaces one. User accounts mark tasks with
`mark_checklist_tasks_as_done` and add them with `add_checklist_tasks`.

## Rich messages and drafts

**Rich messages** are built from blocks: paragraphs, headings, lists, quotations, tables, maps,
collages, media, formulas and more. Received ones carry `Message.rich_message` (a `RichMessage`
of `RichBlock*` blocks with `RichText*` text), and `Message.text` stays the plain text. Send one with
`send_rich_message`, from Markdown or HTML in Telegram's rich dialects or from `InputRichBlock*`
blocks. `edit_message_text`, `edit_inline_text` and `edit_ephemeral_message_text` take
`rich_message` in place of the text, `ReplyParameters.quote_rich_texts` quotes part of one, and
`InputRichMessageContent` sends one from an inline, guest or Web App query result.

**Drafts.** `send_message_draft` and `send_rich_message_draft` stream a partial reply to a private
chat while it's being generated. `can_stop` shows the user a stop button, which sends
`on_stopped_message_generation`.

## HTML widgets

`send_widget` sends a message with an HTML widget, which runs in the message bubble, and
`send_shared_widget` sends a shared one again. `edit_message_widget_data` and
`edit_shared_widget_data` change their data. Received ones carry `Message.widget`.

Widgets query the bot through `on_widget_query`, `on_shared_widget_query` and
`on_profile_widget_query`, answered with each query's `answer` or `answer_widget_query`. A bot's
profile widget gets its data from `set_profile_widget_data` and `set_profile_widget_chat_data`.

## Ephemeral messages

An ephemeral message is seen only by its receiver and the bot. `send_message` and the media
senders take `ephemeral_message_parameters` (`EphemeralMessageParameters`: the receiver, and the
callback query it answers). Received ones carry `Message.ephemeral_message_id` and `receiver_user`,
and reach `on_message`, `on_edited_message` and, for button presses, `on_callback_query`.
`edit_ephemeral_message_text`, `edit_ephemeral_message_caption`, `edit_ephemeral_message_media`,
`edit_ephemeral_message_reply_markup` and `delete_ephemeral_message` change them.
`BotCommand.is_ephemeral` marks commands sent as ephemeral messages.

## Guest mode

Bots with guest mode can be summoned in chats they aren't members of. The summoning message reaches
`@app.on_guest_message`, never `on_message`, with `Message.guest_query_id` set, and
`answer_guest_query` replies there with an inline result. Messages a guest bot sends carry
`guest_bot_caller_user` or `guest_bot_caller_chat`.

## User accounts

**Folders.** `get_folders` returns the account's chat folders as `Folder` objects, and
`create_folder`, `edit_folder`, `delete_folder` and `reorder_folders` change them. `Folder` has
bound methods (`edit`, `include_chat`, `exclude_chat`, `pin_chat`, …). Folder links:
`create_folder_invite_link`, `get_folder_invite_links`, `edit_folder_invite_link`,
`delete_folder_invite_link`, `check_folder_invite_link`, `join_folder` and `leave_folder`.

**Saved Messages.** `get_saved_dialogs` lists the chats your saved messages came from, and
`get_saved_history` and `delete_saved_history` the messages saved from one of them.
`get_saved_reaction_tags` and `set_saved_reaction_tag_title` manage reaction tags.

**Privacy.** `get_privacy` and `set_privacy` read and replace the rules of a privacy setting
(`enums.PrivacyKey`, `PrivacyRule`). `get_global_privacy_settings` and
`set_global_privacy_settings` cover the account-wide ones: archiving new chats, read marks, who may
message you and at what price, and which gifts you accept.

**Profile.** `update_color` changes the color of your name and profile page. `toggle_username` and
`reorder_usernames` manage collectible usernames. `set_birthdate` sets your birthday,
`get_birthdays` lists contacts with one coming up, and `set_personal_chat` shows a channel on your
profile. `get_user_profile_audios` and `get_user_personal_chat_messages` read the audios and the
channel on someone else's.

## Stories

**Posting and managing.** `send_story` (photo or video, with `StoryPrivacy`, period and pinning),
`edit_story`, `delete_stories`, `pin_stories` / `unpin_stories`, `pin_stories_to_top`, `get_stories`,
`get_chat_stories`, `get_pinned_stories`, `get_stories_archive`, `get_stories_max_ids`,
`read_stories` and `export_story_link`. `get_chats_to_send_stories` lists the chats you can post in,
and `can_send_story` says how many more you may post. `Story` has bound methods (`delete`, `edit`, `pin`, `download`, …).

**Content.** Clickable areas (locations, venues, suggested reactions, channel posts, links, weather
and gifts), music, `repost_story` and `forward_story`.

**Interactions.** `send_story_reaction`, `get_story_viewers`, `get_story_reactions`,
`get_stories_views`, `increment_story_views` and `report_stories`.

**The story list.** `get_all_stories`, `hide_chat_stories` / `show_chat_stories` for one chat,
`hide_all_stories` / `show_all_stories` for the whole list, `activate_stealth_mode`, and
`search_stories` by hashtag or cashtag.

**Albums.** `get_story_albums`, `get_album_stories`, `create_story_album`, `edit_story_album`,
`delete_story_album` and `reorder_story_albums`.

**Updates**, for user accounts: `@app.on_story`, `@app.on_stories_read`,
`@app.on_story_reaction` and `@app.on_stealth_mode`.
