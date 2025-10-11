import React from 'react';
import { Text, View } from 'react-native';

interface TabIconProps {
  name: string;
  focused: boolean;
  color?: string;
  inactiveColor?: string;
}

export const TabIcon: React.FC<TabIconProps> = ({ 
  name, 
  focused, 
  color = '#3b82f6', 
  inactiveColor = '#64748b' 
}) => (
  <View style={{ 
    alignItems: 'center', 
    justifyContent: 'center',
    paddingVertical: 2
  }}>
    <Text style={{ 
      fontSize: 20, 
      color: focused ? color : inactiveColor,
      marginBottom: 2
    }}>
      {name}
    </Text>
  </View>
);

export default TabIcon;
