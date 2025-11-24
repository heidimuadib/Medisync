import React, { useState, useMemo } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { getProfilePictureUrl } from '../../../../services/userService';
import { User } from 'lucide-react-native';

interface ProfileImageProps {
  user: any; // Can be Doctor, Patient, or any user object
  size?: number;
  backgroundColor?: string;
  textColor?: string;
  showBorder?: boolean;
  borderColor?: string;
  style?: any;
}

/**
 * Shared Profile Image Component
 * 
 * Handles profile pictures consistently across the app:
 * - Shows actual image if available
 * - Falls back to initials in colored circle
 * - Handles multiple field name variations
 * - Uses shared getProfilePictureUrl helper
 * - Consistent styling and error handling
 */
export const ProfileImage: React.FC<ProfileImageProps> = ({
  user,
  size = 48,
  backgroundColor = '#3B82F6',
  textColor = '#FFFFFF',
  showBorder = false,
  borderColor = '#E5E7EB',
  style,
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Get profile image URL using shared pattern
  const getProfileImageUrl = (userObj: any): string | undefined => {
    // Check multiple possible field names for profile picture
    const profileUrl = userObj?.profilePictureUrl ||
      userObj?.profile_picture_url ||
      userObj?.avatarUrl ||
      userObj?.profileImageUrl ||
      userObj?.avatar ||
      userObj?.profileImage;

    return getProfilePictureUrl(profileUrl);
  };

  const profileImageUrl = useMemo(() => getProfileImageUrl(user), [user]);

  // Generate initials following shared pattern
  const getInitials = useMemo(() => {
    // Handle both camelCase (from types) and snake_case (from backend)
    const firstName = user?.firstName || user?.first_name || '';
    const lastName = user?.lastName || user?.last_name || '';
    const chars = `${firstName.charAt(0)}${lastName.charAt(0)}`.trim();
    return chars.length > 0 ? chars.toUpperCase() : '?';
  }, [user?.firstName, user?.first_name, user?.lastName, user?.last_name]);

  const initials = getInitials;

  // Show image if available and no error
  if (profileImageUrl && !imageError) {
    return (
      <View style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#F3F4F6',
          overflow: 'hidden',
          ...(showBorder && {
            borderWidth: 2,
            borderColor: borderColor,
          }),
        },
        style,
      ]}>
        {/* Show placeholder while loading */}
        {!imageLoaded && (
          <View style={[
            styles.initialsContainer,
            {
              position: 'absolute',
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor,
            },
          ]}>
            <Text style={[
              styles.initialsText,
              {
                color: textColor,
                fontSize: size * 0.4,
              },
            ]}>
              {initials}
            </Text>
          </View>
        )}
        <Image
          source={{ uri: profileImageUrl }}
          style={[
            styles.image,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
          ]}
          resizeMode="cover"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
          // Performance optimizations
          fadeDuration={0}
          progressiveRenderingEnabled={true}
        />
      </View>
    );
  }

  // Fallback: Show Facebook-style silhouette (like social media default avatars)
  // Facebook-style default colors
  const fbBgColor = '#D1D5DB'; // Gray-300 (Classic placeholder gray)
  const fbIconColor = '#FFFFFF';

  return (
    <View style={[
      styles.initialsContainer,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: fbBgColor,
        overflow: 'hidden', // Clip the icon at the bottom
        ...(showBorder && {
          borderWidth: 2,
          borderColor: borderColor,
        }),
      },
      style,
    ]}>
      <View style={{ marginTop: size * 0.15 }}> {/* Push icon down slightly for head/shoulders look */}
        <User
          size={size * 0.85}
          {...({ color: fbIconColor, fill: fbIconColor, strokeWidth: 0 } as any)}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    // Base image styles
  },
  initialsContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  initialsText: {
    fontWeight: 'bold',
  },
});

export default ProfileImage;
