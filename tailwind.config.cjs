// The colors are defined in src/styles/colors.json, once for the light and once for
// the dark color scheme. Here they become CSS variables (see src/styles/GlobalStyles.tsx),
// so a class like `bg-gray-100` follows the color scheme of the page.
const { light } = require('./src/styles/colors.json');

// The opacity placeholder keeps modifiers like `bg-gray-100/50` working
const variable = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

const colors = Object.fromEntries(
    Object.entries(light).map(([name, value]) => [
        name,
        typeof value === 'string'
            ? variable(name)
            : Object.fromEntries(
                  Object.keys(value).map((shade) => [
                      shade,
                      variable(`${name}-${shade}`),
                  ])
              ),
    ])
);

module.exports = {
    theme: {
        colors: {
            current: 'currentColor',
            transparent: 'transparent',
            ...colors,
        },
        extend: {
            fontSize: {
                xxs: '.5rem',
            },
        },
    },
    plugins: [require('@tailwindcss/typography')],
};
