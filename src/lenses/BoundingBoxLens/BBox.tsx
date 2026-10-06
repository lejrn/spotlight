import chroma from 'chroma-js';
import { fixedColor } from '../../styles/colors';

interface BBoxProps {
    x: number;
    y: number;
    width: number;
    height: number;
    color: chroma.Color;
    label: string;
}

// the labels are drawn on the colors of the data, they do not follow the color scheme
const PAPER = chroma(fixedColor('paper'));
const INK = chroma(fixedColor('ink'));

const BBox = ({ x, y, width, height, color, label }: BBoxProps) => {
    const textColor =
        chroma.contrast(color, PAPER) > chroma.contrast(color, INK) ? PAPER : INK;

    const colorCss = color.css();
    const textColorCss = textColor.css();

    return (
        <g>
            <rect
                x={x}
                y={y}
                width={width}
                height={height}
                fill="none"
                stroke={colorCss}
                strokeWidth={2}
            ></rect>
            {label && (
                <>
                    <rect
                        x={x}
                        y={y - 11}
                        width={width}
                        height={12}
                        fill={colorCss}
                        stroke={colorCss}
                        strokeWidth={2}
                    ></rect>
                    <text
                        x={x}
                        y={y}
                        fontSize={12}
                        fontWeight="bold"
                        fill={textColorCss}
                    >
                        {label}
                    </text>
                </>
            )}
        </g>
    );
};

export default BBox;
