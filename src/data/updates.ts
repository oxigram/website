// The kinds of update a client receives, in the order /docs/updates/ and the
// sidebar show them: each one's `on_*` decorator on Client and the handler
// class it builds. Both are documented together, from the decorator's
// docstring, on /docs/updates/ (src/pages/docs/updates/index.astro).
//
// Keep this in step with oxigram: a decorator the API dump has but this list
// lacks is still documented, under "Other", and the build warns about it; an
// entry the dump lacks (e.g. building an older release) is skipped.

export interface UpdateKind {
	/** The decorator on Client, e.g. `on_message`. */
	decorator: string;
	/** The handler class in oxigram.handlers, e.g. `MessageHandler`. */
	handler: string;
}

export interface UpdateCategory {
	label: string;
	description: string;
	updates: UpdateKind[];
}

const kind = (decorator: string, handler: string): UpdateKind => ({ decorator, handler });

export const updateCategories: UpdateCategory[] = [
	{
		label: 'Messages',
		description: 'Messages arriving, changing or going away, and what users do to them.',
		updates: [
			kind('on_message', 'MessageHandler'),
			kind('on_edited_message', 'EditedMessageHandler'),
			kind('on_deleted_messages', 'DeletedMessagesHandler'),
			kind('on_guest_message', 'GuestMessageHandler'),
			kind('on_message_reaction', 'MessageReactionUpdatedHandler'),
			kind('on_message_reaction_count', 'MessageReactionCountUpdatedHandler'),
			kind('on_poll', 'PollHandler'),
			kind('on_poll_answer', 'PollAnswerHandler'),
			kind('on_stopped_message_generation', 'StoppedMessageGenerationHandler'),
		],
	},
	{
		label: 'Business',
		description: 'Messages in the chats of a Telegram Business account connected to the bot.',
		updates: [
			kind('on_business_message', 'BusinessMessageHandler'),
			kind('on_edited_business_message', 'EditedBusinessMessageHandler'),
			kind('on_deleted_business_messages', 'DeletedBusinessMessagesHandler'),
			kind('on_business_connection', 'BusinessConnectionHandler'),
		],
	},
	{
		label: 'Buttons, inline mode and widgets',
		description: 'Queries users send a bot by pressing buttons, typing its name, or using its widgets.',
		updates: [
			kind('on_callback_query', 'CallbackQueryHandler'),
			kind('on_inline_query', 'InlineQueryHandler'),
			kind('on_chosen_inline_result', 'ChosenInlineResultHandler'),
			kind('on_widget_query', 'WidgetQueryHandler'),
			kind('on_shared_widget_query', 'SharedWidgetQueryHandler'),
			kind('on_profile_widget_query', 'ProfileWidgetQueryHandler'),
		],
	},
	{
		label: 'Payments',
		description: 'Checkout, shipping, paid media and subscriptions.',
		updates: [
			kind('on_pre_checkout_query', 'PreCheckoutQueryHandler'),
			kind('on_shipping_query', 'ShippingQueryHandler'),
			kind('on_purchased_paid_media', 'PurchasedPaidMediaHandler'),
			kind('on_subscription', 'SubscriptionHandler'),
		],
	},
	{
		label: 'Chats, users and bots',
		description: 'Members joining and leaving, boosts, users coming online, and managed bots.',
		updates: [
			kind('on_chat_member_updated', 'ChatMemberUpdatedHandler'),
			kind('on_chat_join_request', 'ChatJoinRequestHandler'),
			kind('on_chat_boost', 'ChatBoostHandler'),
			kind('on_removed_chat_boost', 'RemovedChatBoostHandler'),
			kind('on_user_status', 'UserStatusHandler'),
			kind('on_managed_bot', 'ManagedBotHandler'),
		],
	},
	{
		label: 'Stories',
		description: 'Stories being posted, seen and reacted to.',
		updates: [
			kind('on_story', 'StoryHandler'),
			kind('on_stories_read', 'StoriesReadHandler'),
			kind('on_story_reaction', 'StoryReactionHandler'),
			kind('on_stealth_mode', 'StealthModeHandler'),
		],
	},
	{
		label: 'Connection and raw updates',
		description: 'The connection dropping, and every update as Telegram sends it.',
		updates: [kind('on_disconnect', 'DisconnectHandler'), kind('on_raw_update', 'RawUpdateHandler')],
	},
];
