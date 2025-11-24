import React, { useState } from 'react';
import { View, Text, Image } from 'react-native';
import { User } from 'lucide-react-native';
import { getApiUrl } from '../../../../utils/networkConfig';

interface Props {
  name: string;
  src?: string;
  size?: number;
}

export default function MessageAvatar({ name, src, size = 32 }: Props) {
  const [imageError, setImageError] = useState(false);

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

  // Facebook-style default colors
  const fbBgColor = '#D1D5DB'; // Gray-300
  const fbIconColor = '#FFFFFF';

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
            backgroundColor: fbBgColor,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <View style={{ marginTop: size * 0.15 }}>
            <User
              size={size * 0.85}
              {...({ color: fbIconColor, fill: fbIconColor, strokeWidth: 0 } as any)}
            />
          </View>
        </View>
      )}
    </View>
  );
}