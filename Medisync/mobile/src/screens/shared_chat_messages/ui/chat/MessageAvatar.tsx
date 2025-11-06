import React, { useState } from 'react';
import { View, Text, Image } from 'react-native';
import { getApiUrl } from '../../../../utils/networkConfig';

interface Props {
  name: string;
  src?: string;
  size?: number;
}

export default function MessageAvatar({ name, src, size = 32 }: Props) {
  const [imageError, setImageError] = useState(false);
  
  // Extract initials from name - handle edge cases
  const getInitials = (fullName: string): string => {
    if (!fullName || typeof fullName !== 'string') {
      return '?';
    }
    
    // Trim and split by spaces
    const parts = fullName.trim().split(/\s+/).filter(part => part.length > 0);
    
    if (parts.length === 0) {
      return '?';
    }
    
    // If only one part, take first 2 characters
    if (parts.length === 1) {
      const firstPart = parts[0];
      if (firstPart.length >= 2) {
        return firstPart.substring(0, 2).toUpperCase();
      }
      return firstPart.toUpperCase();
    }
    
    // If multiple parts, take first letter of first and last name
    const firstInitial = parts[0][0] || '';
    const lastInitial = parts[parts.length - 1][0] || '';
    
    return (firstInitial + lastInitial).toUpperCase().slice(0, 2);
  };
  
  const initials = getInitials(name);
  
  // Process the image URL - handle both full URLs and relative paths
  const getImageUri = () => {
    if (!src) return null;
    
    // If it's already a full URL (http/https), use it as is
    if (src.startsWith('http://') || src.startsWith('https://')) {
      return src;
    }
    
    // If it starts with /, it's a relative path from the API
    if (src.startsWith('/')) {
      return getApiUrl(src);
    }
    
    // Otherwise, assume it's a relative path and prepend the API URL
    return getApiUrl(`/${src}`);
  };
  
  const imageUri = getImageUri();
  const shouldShowImage = imageUri && !imageError;
  
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        marginRight: 8,
        overflow: 'hidden',
      }}
    >
      {shouldShowImage ? (
        <Image 
          source={{ uri: imageUri }} 
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
          }}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: '#3b82f6',
            alignItems: 'center',
            justifyContent: 'center',
      }}
    >
      <Text style={{ color: 'white', fontWeight: 'bold', fontSize: size * 0.4 }}>{initials}</Text>
        </View>
      )}
    </View>
  );
}