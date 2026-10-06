import { createGlobalStyle } from 'styled-components';
import tw, { GlobalStyles as BaseStyles } from 'twin.macro';
import { colorVariables, cssColor } from './colors';

// The colors of the tailwind config (see colors.json). The color scheme of the page
// is the data-theme attribute of the html element, see systems/theme.
const ColorStyles = createGlobalStyle`
  :root {
    color-scheme: light;
    ${colorVariables('light')}
  }

  :root[data-theme='dark'] {
    color-scheme: dark;
    ${colorVariables('dark')}
  }
`;

const CustomStyles = createGlobalStyle`
  body {
    ${tw`antialiased overflow-hidden`}
  }

  /* The base styles of twin.macro keep the opacity placeholder of the colors, which is
     invalid CSS. These are the colors tailwind uses for them. */
  *, ::before, ::after {
    border-color: ${cssColor('gray.200')};
  }

  input::placeholder, textarea::placeholder {
    color: ${cssColor('gray.400')};
  }

  :root[data-theme='dark'] {
    --toastify-color-dark: ${cssColor('gray.100')};
    --toastify-text-color-dark: ${cssColor('midnight.600')};
  }

  .Toastify__toast-container {
      width: auto !important;
      max-width: 500px;
  }

  input {
      user-select: text;
      -webkit-user-select: text; /* Chrome all / Safari all */
      -moz-user-select: text; /* Firefox all */
      -ms-user-select: text; /* IE 10+ */
  }
`;

const GlobalStyles = (): JSX.Element => (
    <>
        <ColorStyles />
        <BaseStyles />
        <CustomStyles />
    </>
);

export default GlobalStyles;
