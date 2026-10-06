import chroma, { Color } from 'chroma-js';
import { fixedColor } from '../../styles/colors';
import { resolveColor, useColorScheme } from '../../systems/theme';

interface Props {
    tag: string;
    color?: Color;
    className?: string;
}

const PAPER = chroma(fixedColor('paper'));
const INK = chroma(fixedColor('ink'));

const Tag = ({ tag, color, className }: Props): JSX.Element => {
    // the default color depends on the color scheme
    useColorScheme();
    color = color ?? chroma(resolveColor('gray.200'));

    // the text is drawn on the color, so it does not follow the color scheme
    const textColor =
        chroma.contrast(color, PAPER) > chroma.contrast(color, INK) ? PAPER : INK;

    return (
        <div
            className={className}
            tw="m-0.5 px-1 rounded text-xs text-midnight-600/80 overflow-ellipsis truncate w-auto"
            style={{ backgroundColor: color?.css(), color: textColor.css() }}
        >
            {tag}
        </div>
    );
};

export default Tag;
