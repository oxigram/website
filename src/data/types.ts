// The categories of oxigram's types on /docs/types/ and in the sidebar, in the
// order they are shown, each named by the modules of oxigram.types it holds.
// Each type gets a page at /docs/types/<Name>/
// (src/pages/docs/types/[type].astro), rendered from its docstring.
//
// A type is a class oxigram.types exports. Keep this in step with oxigram: a
// module the API dump has but this list lacks still gets its types documented,
// under "Other", and the build warns; a module here that the dump lacks is
// skipped.

export interface TypeCategory {
	label: string;
	description: string;
	modules: string[];
}

export const typeCategories: TypeCategory[] = [
	{
		label: 'Users and chats',
		description: 'Users, chats and their members, profiles, folders and admin logs.',
		modules: [
			'user',
			'chat',
			'chat_member',
			'chat_preview',
			'chat_info',
			'profile',
			'profile_audios',
			'dialog',
			'saved',
			'folders',
			'forum_topic',
			'invite_link',
			'chat_event',
			'chat_events',
			'privacy',
			'share_themes',
		],
	},
	{
		label: 'Messages',
		description: 'Messages and what they carry: entities, replies, reactions and service events.',
		modules: [
			'message',
			'message_entity',
			'message_origin',
			'message_reaction',
			'reply',
			'external_reply',
			'link_preview',
			'web_page',
			'reading',
			'service',
			'ephemeral',
			'suggested_posts',
		],
	},
	{
		label: 'Media',
		description: 'Photos, videos, files, stickers, locations and the other content of a message.',
		modules: [
			'media',
			'photo',
			'live_photo',
			'stickers',
			'location',
			'venue',
			'contact',
			'dice',
			'game',
			'poll',
			'poll_media',
			'checklist',
		],
	},
	{
		label: 'Input media',
		description: 'What you pass in to send or edit media and profile photos.',
		modules: ['input_media', 'input_profile_photo'],
	},
	{
		label: 'Rich messages',
		description: 'Rich messages, their blocks and their text, received and sent.',
		modules: ['rich_message', 'rich_text', 'input_rich_message'],
	},
	{
		label: 'Keyboards and bots',
		description: 'Reply markups, callback queries, bot commands and bot settings.',
		modules: ['inline_keyboard', 'reply_keyboard', 'callback', 'bots', 'bot_services', 'bot_updates', 'widgets'],
	},
	{
		label: 'Inline mode',
		description: 'Inline queries and the results a bot answers them with.',
		modules: ['inline', 'inline_results'],
	},
	{
		label: 'Business',
		description: 'Business connections and a business account’s settings.',
		modules: ['business', 'business_settings'],
	},
	{
		label: 'Payments and Stars',
		description: 'Invoices, paid media, Telegram Stars and gifts.',
		modules: ['payments', 'payment_queries', 'stars', 'gifts'],
	},
	{
		label: 'Stories',
		description: 'Stories, their areas, and who viewed them.',
		modules: ['story', 'story_area'],
	},
	{
		label: 'Boosts and giveaways',
		description: 'Chat boosts and giveaways.',
		modules: ['boosts', 'giveaway'],
	},
	{
		label: 'Telegram Passport',
		description: 'The identity documents a user shares with a bot, and the errors to report in them.',
		modules: ['passport'],
	},
	{
		label: 'Authorization',
		description: 'What the login flow returns.',
		modules: ['sent_code'],
	},
	{
		label: 'Updates',
		description: 'The base of every update a handler receives.',
		modules: ['update'],
	},
];
