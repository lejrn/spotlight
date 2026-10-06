import type { Theme } from 'react-select';
import { cssColor } from '../../../styles/colors';

/**
 * The colors of react-select are made for a light background, replace them with the
 * colors of the theme.
 */
export function selectTheme(theme: Theme): Theme {
    return {
        ...theme,
        colors: {
            ...theme.colors,
            primary: cssColor('blue.600'),
            primary75: cssColor('blue.500'),
            primary50: cssColor('blue.300'),
            primary25: cssColor('gray.100'),
            neutral0: cssColor('white'),
            neutral5: cssColor('gray.100'),
            neutral10: cssColor('gray.200'),
            neutral20: cssColor('gray.400'),
            neutral30: cssColor('gray.500'),
            neutral40: cssColor('gray.600'),
            neutral50: cssColor('gray.700'),
            neutral60: cssColor('gray.800'),
            neutral70: cssColor('gray.900'),
            neutral80: cssColor('midnight.600'),
            neutral90: cssColor('black'),
        },
    };
}
