import { THEME_COLOR, THEME_COLOR_ORDER } from '../../src/constantes';
import en from '../../src/i18n/locales/en.json';

const LIGHT_SHADES: Record<string, string> = { '--list-gold': '#8F6A14', '--list-yellow': '#857000' };

function luminance(hex: string) {
	const [r, g, b] = [1, 3, 5]
		.map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
		.map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
	const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (high + 0.05) / (low + 0.05);
}

function shades(color: string) {
	const themed = color.match(/^var\((--[\w-]+), (#\w{6})\)$/);
	return themed ? { dark: themed[2], light: LIGHT_SHADES[themed[1]] } : { dark: color, light: color };
}

test('the ids of saved configs keep their colour', () => {
	expect(THEME_COLOR.slice(0, 13).map(c => [c.id, c.color])).toEqual([
		[1, '#9147FF'], [2, '#009E42'], [3, '#F05800'], [4, '#FF3F38'], [5, '#C27B00'], [6, '#009980'], [7, '#0093B8'],
		[8, '#058AFF'], [9, '#6B7FFF'], [10, '#A666FF'], [11, '#E32EFF'], [12, '#FF3388'], [13, '#7E7E92']
	]);
});

test('the picker offers every colour once, each with a name', () => {
	expect([...THEME_COLOR_ORDER].sort((a, b) => a - b)).toEqual(THEME_COLOR.map(c => c.id));
	for (const { name } of THEME_COLOR) {
		expect((en.bar as Record<string, string>)[name.replace('bar.', '')]).toBeTruthy();
	}
});

test('every colour stays legible on both themes', () => {
	for (const { color } of THEME_COLOR) {
		const { dark, light } = shades(color);
		expect(contrast(dark, '#18181b')).toBeGreaterThanOrEqual(3.2);
		expect(contrast(light, '#f7f7f8')).toBeGreaterThanOrEqual(3.2);
	}
});
