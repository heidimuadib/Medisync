import React from 'react';
import { View, Text } from 'react-native';
import { LucideIcon } from 'lucide-react-native';

interface TabIconProps {
  icon: LucideIcon;
  focused: boolean;
  color?: string;
  inactiveColor?: string;
  size?: number;
  badgeCount?: number;
}

export const TabIcon: React.FC<TabIconProps> = ({ 
  icon: Icon, 
  focused, 
  color = '#3b82f6', 
  inactiveColor = '#64748b',
  size = 22,
  badgeCount,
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
    {badgeCount != null && badgeCount > 0 && (
      <View
        style={{
          position: 'absolute',
          top: -2,
          right: -10,
          minWidth: 16,
          height: 16,
          borderRadius: 8,
          backgroundColor: '#EF4444',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 3,
        }}
     >
        <Text
          style={{
            color: '#FFFFFF',
            fontSize: 10,
            fontWeight: '700',
          }}
          numberOfLines={1}
        >
          {badgeCount > 99 ? '99+' : String(badgeCount)}
        </Text>
      </View>
    )}
  </View>
);

export default TabIcon;
