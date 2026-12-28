import Svg, { Path } from 'react-native-svg';

import colors from '@/components/colors.json';

const paths = {
  home: 'M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4Z',
  history: 'M4 6h16M4 12h16M4 18h10',
  payday: 'M3 6h18v12H3ZM3 10.5h18',
  add: 'M12 5v14M5 12h14',
  back: 'M14.5 6l-6 6 6 6',
  next: 'M9.5 6l6 6-6 6',
  close: 'M6 6l12 12M18 6 6 18',
  menu: 'M4 7h16M4 12h16M4 17h16',
  food: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 21V3c-3 2-3.5 6-3 10h3',
  fare: 'M5 16V6.5C5 4.5 7 4 12 4s7 .5 7 2.5V16ZM5 11h14M7.5 16v3M16.5 16v3',
  bills: 'M13 3 5 13.5h6L10.5 21 19 10h-6Z',
  other: 'M4 8.5 12 4l8 4.5v7L12 20l-8-4.5ZM4 8.5l8 4.5 8-4.5M12 13v7',
  transfer: 'M5 9h13l-3.5-3.5M19 15H6l3.5 3.5',
  income: 'M12 4v12M7 11.5l5 5 5-5M5 20.5h14',
  search: 'M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM16 16l4.5 4.5',
  filters: 'M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.7v4.6M8.5 14.7v4.6',
  calendar: 'M4 6h16v14H4ZM4 10.5h16M8.5 3.5v4M15.5 3.5v4',
  note: 'M5 4h14v16H5ZM8.5 9h7M8.5 13h7',
  edit: 'M4 20l1-4.5L16 4.5l3.5 3.5-11 11ZM14 6.5l3.5 3.5',
  remove: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13',
  cash: 'M4 7h15v12H4ZM4 7l11-3.5V7M15 13h4',
  bank: 'M4 9.5 12 4.5l8 5ZM6 10v7M10 10v7M14 10v7M18 10v7M4 19.5h16',
  ewallet: 'M7 3h10v18H7ZM11 18h2',
  credit_card: 'M3 6h18v12H3ZM3 10.5h18M6.5 15h4',
  backup: 'M12 15V4M8 8l4-4 4 4M4.5 14v6h15v-6',
  delete: 'M9 6h11v12H9l-6-6ZM12 9.5l5 5M17 9.5l-5 5',
  question: 'M4 5h16v12h-8l-4.5 3.5V17H4Z',
  untagged: 'M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .8-1 1.7M12 17v.1',
};
export type IconName = keyof typeof paths;

/** A line icon. Screen readers do not name it, so the button or row it is in needs a name. */
export function Icon({ name, color = colors.text.ink, size = 22 }: { name: IconName; color?: string; size?: number }) {
  return (
    <Svg testID={`icon-${name}`} width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={paths[name]} stroke={color} strokeWidth={1.9} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
