---
tags: []
id: theme
sidebar_position: 20
slug: /docs/custom-visualizations/ui-components/theme
---

# Theme

Spotlight has a light and a dark theme.
By default it follows the system: if your operating system or browser asks for a dark color scheme, Spotlight is dark, and it changes when the system does.

## Choosing a Theme

Open the theme menu in the app bar, next to the menus for the colors and the numbers, and choose **System**, **Light** or **Dark**.

The theme is a setting of the app, like the selection tool.
It is remembered when you reload Spotlight and applies to all datasets.
The browser also keeps the theme itself, so that Spotlight starts in it at once, without waiting for the settings to be loaded.

## Colors of the Data

The theme changes the interface, not the colors of your data.
The color palettes of the [Similarity Map](similarity_map.md), the [Histogram](histogram.md) and the other views stay the same in both themes.
Points without a value are drawn in a faint color of the theme, so they stay in the background in both.

## Plugins

Plugins that use the colors of Spotlight, for example for a canvas, can follow the theme.
The colors of the interface are the CSS variables `--color-white`, `--color-gray-100` and so on, which hold the red, green and blue channels of the color of the current theme.
The `data-theme` attribute of the `html` element is `light` or `dark`.
