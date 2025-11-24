import React from 'react';
import { View } from 'react-native';
import { LucideIcon } from 'lucide-react-native';

interface TabIconProps {
  icon: LucideIcon;
  focused: boolean;
  color?: string;
  inactiveColor?: string;
  size?: number;
}

export const TabIcon: React.FC<TabIconProps> = ({ 
  icon: Icon, 
  focused, 
  color = '#3b82f6', 
  inactiveColor = '#64748b',
  size = 22
}) => (
  <View style={{ 
    alignItems: 'center', 
    justifyContent: 'center',
    paddingVertical: 2
  }}>
    <Icon 
      size={size} 
      {...({ color: focused ? color : inactiveColor } as any)}
    />
  </View>
);

export default TabIcon;
