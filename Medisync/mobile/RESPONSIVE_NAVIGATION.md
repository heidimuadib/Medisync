# Responsive Navigation System

## Overview
The MediSync mobile web app now features a responsive navigation system that automatically adapts to different screen sizes:

- **Small screens (< 768px)**: Bottom navigation bar
- **Large screens (≥ 768px)**: Sidebar navigation

## Components

### 1. DoctorWebNavigator
- **Mobile**: Bottom navigation with 5 tabs (Dashboard, Schedule, Chat, Patients, Profile)
- **Desktop**: Left sidebar with the same navigation options
- **Color scheme**: Green accent (#27ae60)

### 2. PatientWebNavigator
- **Mobile**: Bottom navigation with 4 tabs (Home, Appointments, Messages, Profile)
- **Desktop**: Left sidebar with the same navigation options
- **Color scheme**: Blue accent (#3498db)

### 3. AdminWebNavigator
- **Mobile**: Bottom navigation with 2 tabs (Dashboard, Profile)
- **Desktop**: Left sidebar with the same navigation options
- **Color scheme**: Purple accent (#8e44ad)

## Technical Implementation

### Responsive Detection
- Uses `useWindowDimensions()` hook from React Native
- Breakpoint: 768px (standard tablet/desktop breakpoint)
- Automatically switches between navigation modes

### Navigation Features
- **Active state highlighting**: Current screen is visually indicated
- **Smooth transitions**: Navigation between screens is seamless
- **Consistent styling**: Maintains brand colors and design language
- **Touch-friendly**: Optimized for both touch and mouse interactions

### File Structure
```
mobile/src/navigation/
├── index.web.tsx          # Main web navigation router
├── DoctorWebNavigator.tsx # Doctor-specific navigation
├── PatientWebNavigator.tsx # Patient-specific navigation
└── AdminWebNavigator.tsx  # Admin-specific navigation
```

## Usage

The navigation automatically adapts based on screen size. No additional configuration is needed.

### Mobile View (< 768px)
- Bottom navigation bar appears
- Sidebar is hidden
- Main content area has bottom padding for navigation

### Desktop View (≥ 768px)
- Sidebar appears on the left
- Bottom navigation is hidden
- Main content area uses full width

## Styling

### Sidebar
- Fixed width: 250px
- Full height
- Brand-specific colors for each user role
- Smooth hover effects

### Bottom Navigation
- Fixed positioning at bottom
- Equal width distribution for tabs
- Shadow effects for depth
- Active state indicators

### Responsive Breakpoints
- **Mobile**: < 768px
- **Desktop**: ≥ 768px

## Future Enhancements

1. **Collapsible sidebar** for very wide screens
2. **Custom breakpoints** for different device types
3. **Animation transitions** between navigation modes
4. **Keyboard navigation** support
5. **Accessibility improvements** (ARIA labels, focus management)
