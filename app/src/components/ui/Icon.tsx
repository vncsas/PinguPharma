import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { colors } from "../theme";

type Props = { name: IconName; size?: number; color?: string };
export type IconName =
  | "search"
  | "user"
  | "lock"
  | "mail"
  | "phone"
  | "arrow-right"
  | "chevron-right"
  | "chevron-left"
  | "pin"
  | "pill"
  | "clipboard"
  | "bell"
  | "bell-off"
  | "qr"
  | "trash"
  | "logout"
  | "check"
  | "x"
  | "plus"
  | "minus"
  | "clock"
  | "calendar"
  | "wifi-off"
  | "home"
  | "map"
  | "star";

export function Icon({ name, size = 20, color = colors.textSoft }: Props) {
  const s = size;
  switch (name) {
    case "search":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth={2} />
          <Path d="m20 20-3.5-3.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "user":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={2} />
          <Path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "lock":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Rect x="4" y="10" width="16" height="11" rx="2" stroke={color} strokeWidth={2} />
          <Path d="M8 10V7a4 4 0 1 1 8 0v3" stroke={color} strokeWidth={2} />
        </Svg>
      );
    case "mail":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="5" width="18" height="14" rx="2" stroke={color} strokeWidth={2} />
          <Path d="m3 7 9 7 9-7" stroke={color} strokeWidth={2} />
        </Svg>
      );
    case "phone":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path
            d="M5 4h3l2 5-2 1a11 11 0 0 0 6 6l1-2 5 2v3a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2Z"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case "arrow-right":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M5 12h14m-5-6 6 6-6 6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "chevron-right":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="m9 6 6 6-6 6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "chevron-left":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="m15 6-6 6 6 6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "pin":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M12 22s-7-6.5-7-12a7 7 0 1 1 14 0c0 5.5-7 12-7 12Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          <Circle cx="12" cy="10" r="2.5" stroke={color} strokeWidth={2} />
        </Svg>
      );
    case "pill":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Rect x="2" y="9" width="20" height="6" rx="3" stroke={color} strokeWidth={2} transform="rotate(-45 12 12)" />
          <Path d="M8.5 8.5 15.5 15.5" stroke={color} strokeWidth={2} />
        </Svg>
      );
    case "clipboard":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Rect x="5" y="4" width="14" height="18" rx="2" stroke={color} strokeWidth={2} />
          <Rect x="9" y="2" width="6" height="4" rx="1" stroke={color} strokeWidth={2} />
          <Path d="M9 12h6M9 16h4" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "bell":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M6 18V11a6 6 0 1 1 12 0v7l2 2H4l2-2Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M10 22a2 2 0 0 0 4 0" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "bell-off":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M8 8V7a4 4 0 0 1 7-2.7M6 18V11a6 6 0 0 1 .5-2.4M18 11v7l2 2H6" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          <Path d="m3 3 18 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "qr":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth={2} />
          <Rect x="14" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth={2} />
          <Rect x="3" y="14" width="7" height="7" rx="1" stroke={color} strokeWidth={2} />
          <Path d="M14 14h3v3M20 14v3M14 20h3M20 20v1" stroke={color} strokeWidth={2} />
        </Svg>
      );
    case "trash":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "logout":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "check":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M5 12.5 10 17 20 7" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "x":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="m6 6 12 12M18 6 6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "plus":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "minus":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M5 12h14" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "clock":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
          <Path d="M12 7v5l3 2" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "calendar":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="5" width="18" height="16" rx="2" stroke={color} strokeWidth={2} />
          <Path d="M3 10h18M8 3v4M16 3v4" stroke={color} strokeWidth={2} />
        </Svg>
      );
    case "wifi-off":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12a10 10 0 0 1 4-2.6M19 12a10 10 0 0 0-5-2.8M12 20h.01" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "home":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-8.5Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      );
    case "map":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M9 4 3 7v13l6-3 6 3 6-3V4l-6 3-6-3Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M9 4v13M15 7v13" stroke={color} strokeWidth={2} />
        </Svg>
      );
    case "star":
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.8 6.2 20.8l1.1-6.4L2.6 9.8l6.5-.9L12 3Z" stroke={color} strokeWidth={2} strokeLinejoin="round" fill={color === "#fff" || color === "#FFFFFF" ? color : "none"} />
        </Svg>
      );
    default:
      return <View style={{ width: s, height: s }} />;
  }
}
