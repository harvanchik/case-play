/**
 * Presentation metadata shared by every sport's tool palette.
 * Shared tool policy consumes this metadata; sport adapters retain placement
 * geometry and validation rules.
 */
export type PlayBuilderToolDefinition<TTool extends string, TIcon extends string = never> = {
	id: TTool;
	label: string;
	symbol: string;
	shortcut: string;
	shortcutKeys: readonly string[];
	caption?: string;
	image?: string;
	icon?: TIcon;
};

export type PlayBuilderToolGroup<TTool extends string, TIcon extends string = never> = readonly PlayBuilderToolDefinition<TTool, TIcon>[];

/**
 * Sport-specific palette metadata. Pair this with the shared scene, animation,
 * interaction, renderer, persistence and shell contracts rather than copying a builder.
 */
export type PlayBuilderSportDefinition<TSport extends string, TTool extends string, TIcon extends string = never> = {
	id: TSport;
	label: string;
	toolGroups: readonly PlayBuilderToolGroup<TTool, TIcon>[];
};
