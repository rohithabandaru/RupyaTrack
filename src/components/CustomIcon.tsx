// src/components/CustomIcon.tsx

import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

export type IconType = 
  | 'food' 
  | 'airplane' 
  | 'cart' 
  | 'file-document' 
  | 'cash' 
  | 'popcorn' 
  | 'home' 
  | 'chart-bar' 
  | 'plus' 
  | 'account' 
  | 'chevron-right' 
  | 'search' 
  | 'filter' 
  | 'trash' 
  | 'back' 
  | 'calendar' 
  | 'note'
  | 'alert-circle'
  | 'eye'
  | 'eye-off'
  | 'close'
  | 'info'
  | 'check'
  | 'pencil';

interface CustomIconProps {
  name: IconType;
  color: string;
  size?: number;
}

export const CustomIcon: React.FC<CustomIconProps> = ({ name, color, size = 24 }) => {
  const viewBox = "0 0 24 24";

  const renderPath = () => {
    switch (name) {
      case 'food':
        return (
          <>
            {/* Knife & Fork/Spoon style */}
            <Path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-8.03c2.09-.13 3.75-1.85 3.75-3.97V2H11v7zM16 6v8h3v8h2V2c-2.76 0-5 2.24-5 4z" fill={color} />
          </>
        );
      case 'airplane':
        return (
          <Path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L14 19v-5.5l8 2.5z" fill={color} />
        );
      case 'cart':
        return (
          <Path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" fill={color} />
        );
      case 'file-document':
        return (
          <Path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" fill={color} />
        );
      case 'cash':
        return (
          <>
            <Path d="M5 8h2v8H5zm12 0h2v8h-2z" fill={color} />
            <Path d="M2 4v16h20V4H2zm18 14H4V6h16v12z" fill={color} />
            <Circle cx="12" cy="12" r="3" fill={color} />
          </>
        );
      case 'popcorn':
        return (
          <Path d="M7 9h10V5H7v4zm11 11.5l-1.5-9h-9l-1.5 9c0 .83.67 1.5 1.5 1.5h9c.83 0 1.5-.67 1.5-1.5zM12 2C9.5 2 8 3.5 8 5h8c0-1.5-1.5-3-4-3z" fill={color} />
        );
      case 'home':
        return (
          <Path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" fill={color} />
        );
      case 'chart-bar':
        return (
          <Path d="M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z" fill={color} />
        );
      case 'plus':
        return (
          <Path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill={color} />
        );
      case 'account':
        return (
          <Path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill={color} />
        );
      case 'chevron-right':
        return (
          <Path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill={color} />
        );
      case 'search':
        return (
          <Path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" fill={color} />
        );
      case 'filter':
        return (
          <Path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z" fill={color} />
        );
      case 'trash':
        return (
          <Path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill={color} />
        );
      case 'pencil':
        return (
          <Path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" fill={color} />
        );
      case 'back':
        return (
          <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill={color} />
        );
      case 'calendar':
        return (
          <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7v-5z" fill={color} />
        );
      case 'note':
        return (
          <Path d="M14 17H4v2h10v-2zm6-8H4v2h16V9zm0 4H4v2h16v-2zM4 5v2h16V5H4z" fill={color} />
        );
      case 'alert-circle':
        return (
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" fill={color} />
        );
      case 'eye':
        return (
          <Path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" fill={color} />
        );
      case 'eye-off':
        return (
          <Path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.82l2.92 2.92C21.27 15.39 22.27 13.8 23 12c-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" fill={color} />
        );
      case 'close':
        return (
          <Path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill={color} />
        );
      case 'info':
        return (
          <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" fill={color} />
        );
      case 'check':
        return (
          <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill={color} />
        );
      default:
        return null;
    }
  };

  return (
    <Svg width={size} height={size} viewBox={viewBox}>
      {renderPath()}
    </Svg>
  );
};
export default CustomIcon;
