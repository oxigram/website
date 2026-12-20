// The types with bound methods, in the order /docs/bound-methods/ and the
// sidebar show them, and each one's bound methods in source order. Each method
// gets a page at /docs/bound-methods/<Type>.<method>/
// (src/pages/docs/bound-methods/[method].astro), rendered from its docstring.
//
// A bound method is a public method of a type that calls the client: async, or
// returning an async iterator. Keep this in step with oxigram's types: one the
// API dump has but this list lacks still gets its page (after the listed ones,
// with no sidebar entry) and the build warns; a name the dump lacks is skipped.

export interface BoundMethodType {
	name: string;
	methods: string[];
}

export const boundMethodTypes: BoundMethodType[] = [
	{
		name: 'Message',
		methods: [
			'reply_text',
			'reply_photo',
			'reply_document',
			'reply_video',
			'reply_audio',
			'reply_voice',
			'reply_animation',
			'reply_poll',
			'reply_sticker',
			'reply_video_note',
			'reply_location',
			'reply_venue',
			'reply_contact',
			'reply_media_group',
			'reply_cached_media',
			'reply_chat_action',
			'reply_game',
			'reply_invoice',
			'download',
			'edit_text',
			'edit_caption',
			'edit_media',
			'edit_reply_markup',
			'pin',
			'unpin',
			'delete',
			'forward',
			'copy',
			'click',
			'reply_inline_bot_result',
			'get_media_group',
			'vote',
			'retract_vote',
			'react',
		],
	},
	{
		name: 'Chat',
		methods: [
			'get_member',
			'get_members',
			'get_members_count',
			'ban_member',
			'unban_member',
			'restrict_member',
			'promote_member',
			'add_members',
			'join',
			'leave',
			'archive',
			'unarchive',
			'mark_unread',
			'set_title',
			'set_description',
			'set_photo',
			'set_protected_content',
			'export_invite_link',
			'unpin_all_messages',
		],
	},
	{
		name: 'User',
		methods: [
			'archive',
			'unarchive',
			'block',
			'unblock',
			'get_common_chats',
		],
	},
	{
		name: 'CallbackQuery',
		methods: [
			'answer',
			'edit_message_text',
			'edit_message_caption',
			'edit_message_media',
			'edit_message_reply_markup',
		],
	},
	{
		name: 'InlineQuery',
		methods: [
			'answer',
		],
	},
	{
		name: 'PreCheckoutQuery',
		methods: [
			'answer',
		],
	},
	{
		name: 'ShippingQuery',
		methods: [
			'answer',
		],
	},
	{
		name: 'WidgetQuery',
		methods: [
			'answer',
		],
	},
	{
		name: 'SharedWidgetQuery',
		methods: [
			'answer',
		],
	},
	{
		name: 'ProfileWidgetQuery',
		methods: [
			'answer',
		],
	},
	{
		name: 'ChatJoinRequest',
		methods: [
			'approve',
			'decline',
		],
	},
	{
		name: 'Story',
		methods: [
			'delete',
			'edit',
			'edit_caption',
			'react',
			'pin',
			'unpin',
			'export_link',
			'forward',
			'read',
			'download',
		],
	},
	{
		name: 'Folder',
		methods: [
			'delete',
			'edit',
			'include_chat',
			'exclude_chat',
			'pin_chat',
			'remove_chat',
			'create_invite_link',
		],
	},
];
