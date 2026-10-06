import tw, { styled } from 'twin.macro';
import { Lens } from '../types';
import JsonView from '@uiw/react-json-view';
import { isCategorical, isSequence } from '../datatypes';
import { useMemo } from 'react';
import { cssColor } from '../styles/colors';

const THEME = { backgroundColor: 'transparent' };

const Container = styled.div`
    ${tw`w-full h-full overflow-y-auto`}

    /* the default colors of the json view are for a light background */
    [data-theme='dark'] & {
        --w-rjv-color: ${cssColor('midnight.600')};
        --w-rjv-key-string: ${cssColor('midnight.600')};
        --w-rjv-line-color: ${cssColor('gray.400')};
        --w-rjv-info-color: ${cssColor('gray.700')};
        --w-rjv-curlybraces-color: ${cssColor('navy.600')};
        --w-rjv-brackets-color: ${cssColor('navy.600')};
        --w-rjv-type-string-color: ${cssColor('orange.600')};
        --w-rjv-type-int-color: ${cssColor('blue.600')};
        --w-rjv-type-bigint-color: ${cssColor('blue.600')};
        --w-rjv-type-float-color: ${cssColor('green.600')};
        --w-rjv-type-nan-color: ${cssColor('green.600')};
        --w-rjv-type-boolean-color: ${cssColor('teal.600')};
        --w-rjv-type-date-color: ${cssColor('gray.800')};
        --w-rjv-type-undefined-color: ${cssColor('gray.800')};
        --w-rjv-type-url-color: ${cssColor('blue.600')};
        --w-rjv-type-null-color: ${cssColor('purple.600')};
    }
`;

const ArrayLens: Lens = ({ value, column }) => {
    const array = useMemo(() => {
        const columnType = column.type;
        if (!isSequence(columnType)) return value;

        const innerType = columnType.dtype;
        if (!isCategorical(innerType)) return value;

        return (value as number[]).map((x) => innerType.invertedCategories[x]);
    }, [value, column]);

    return (
        <Container>
            <JsonView
                value={array as object}
                style={THEME}
                displayObjectSize={false}
                displayDataTypes={false}
                highlightUpdates={false}
                enableClipboard={false}
            />
        </Container>
    );
};

ArrayLens.key = 'ArrayLens';
ArrayLens.dataTypes = ['array', 'Embedding', 'Window', 'BoundingBox', 'Sequence'];
ArrayLens.defaultHeight = 128;
ArrayLens.minHeight = 22;
ArrayLens.maxHeight = 512;
ArrayLens.displayName = 'Array';

export default ArrayLens;
