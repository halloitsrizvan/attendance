import { Playfair_Display, Permanent_Marker, Caveat_Brush } from 'next/font/google';

export const display = Playfair_Display({ subsets: ['latin'], weight: ['700', '900'], variable: '--lp-display', display: 'swap' });
export const hand = Permanent_Marker({ subsets: ['latin'], weight: '400', variable: '--lp-hand', display: 'swap' });
export const brush = Caveat_Brush({ subsets: ['latin'], weight: '400', variable: '--lp-brush', display: 'swap' });

export const fontVars = `${display.variable} ${hand.variable} ${brush.variable}`;
