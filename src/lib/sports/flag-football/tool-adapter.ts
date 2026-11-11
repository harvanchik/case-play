import type { PlayBuilderToolDefinition } from '../../play-builder-definition';
export const flagFootballToolLayout = (row: readonly PlayBuilderToolDefinition<string, string>[]) => {
	const wrap = row.some((item) => item.id === 'official-r');
	return {
		wrap,
		tutorial: wrap ? 'official-tools' : undefined,
		aspect: row.some((item) => item.id === 'laser') ? 2 : row.some((item) => item.id === 'line-of-scrimmage') || wrap ? 1 : row.length
	};
};
