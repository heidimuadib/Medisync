import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  ActivityIndicator,
  Platform 
} from 'react-native';
import { PatientAppointmentListProps, PatientAppointment, isWeb, isMobile } from '../../sharedlogic/appointments';
import PatientAppointmentCard from './PatientAppointmentCard';

const PatientAppointmentList: React.FC<PatientAppointmentListProps> = ({
  appointments = [],
  loading = false,
  onAppointmentPress,
  onAppointmentAction,
  showFilters = false,
  filters = {},
  onFiltersChange,
  variant = 'list',
  refreshing = false,
  onRefresh,
  onEndReached,
  headerComponent
}) => {
  // Deduplicate appointments to prevent duplicate keys
  const uniqueAppointments = React.useMemo(() => {
    const seen = new Set();
    return appointments.filter(appointment => {
      const key = appointment.id || `${appointment.appointmentDate}-${appointment.appointmentTime}-${appointment.doctor?.id}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }, [appointments]);
  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
      },
      listContainer: {
        paddingHorizontal: isWeb ? 16 : 0,
        paddingVertical: isWeb ? 8 : 0,
      },
      emptyContainer: {
        flex: 1,
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
        padding: 40,
      },
      emptyText: {
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center' as const,
        marginBottom: 8,
      },
      emptySubtext: {
        fontSize: 14,
        color: '#9CA3AF',
        textAlign: 'center' as const,
      },
      loadingContainer: {
        padding: 20,
        alignItems: 'center' as const,
      },
      loadingText: {
        marginTop: 8,
        fontSize: 14,
        color: '#6B7280',
      },
      footerContainer: {
        padding: 20,
        alignItems: 'center' as const,
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();

  // Render appointment item
  const renderAppointmentItem = ({ item }: { item: PatientAppointment }) => (
    <PatientAppointmentCard
      appointment={item}
      onPress={onAppointmentPress}
      onAction={onAppointmentAction ? (appointment, action) => onAppointmentAction(action, appointment) : undefined}
      variant={variant === 'grid' ? 'compact' : 'default'}
    />
  );

  // Render empty state
  const renderEmptyState = () => (
    <View style={platformStyles.emptyContainer}>
      <Text style={platformStyles.emptyText}>No appointments found</Text>
      <Text style={platformStyles.emptySubtext}>
        {filters && Object.keys(filters).length > 0 
          ? 'Try adjusting your filters to see more results'
          : 'Book your first appointment to get started'
        }
      </Text>
    </View>
  );

  // Render loading state
  const renderLoadingState = () => (
    <View style={platformStyles.loadingContainer}>
      <ActivityIndicator size="large" color="#3B82F6" />
      <Text style={platformStyles.loadingText}>Loading appointments...</Text>
    </View>
  );

  // Render footer with load more indicator
  const renderFooter = () => {
    if (loading && uniqueAppointments && uniqueAppointments.length > 0) {
      return (
        <View style={platformStyles.footerContainer}>
          <ActivityIndicator size="small" color="#3B82F6" />
        </View>
      );
    }
    return null;
  };

  // Render header
  const renderHeader = () => {
    if (headerComponent) {
      return headerComponent;
    }
    return null;
  };

  // Handle refresh
  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    }
  };

  // Handle end reached
  const handleEndReached = () => {
    if (onEndReached && !loading) {
      onEndReached();
    }
  };

  // Get list style based on variant
  const getListStyle = () => {
    switch (variant) {
      case 'grid':
        return {
          ...platformStyles.listContainer,
          paddingHorizontal: isWeb ? 8 : 4,
        };
      case 'calendar':
        return {
          ...platformStyles.listContainer,
          paddingHorizontal: isWeb ? 12 : 8,
        };
      default:
        return platformStyles.listContainer;
    }
  };

  // Get numColumns for grid variant
  const getNumColumns = () => {
    if (variant === 'grid') {
      return isWeb ? 2 : 1;
    }
    return 1;
  };

  // Get item layout for performance optimization
  const getItemLayout = (data: any, index: number) => {
    const itemHeight = variant === 'grid' ? 200 : 150;
    return {
      length: itemHeight,
      offset: itemHeight * index,
      index,
    };
  };

  // Key extractor with fallback for unique keys
  const keyExtractor = (item: PatientAppointment, index: number) => {
    // Use appointment ID if available and not empty
    if (item.id && item.id.trim() !== '') {
      return `appointment-${item.id}`;
    }
    // Create a unique key using appointment data and index
    const dateTime = `${item.appointmentDate || 'no-date'}-${item.appointmentTime || 'no-time'}`;
    const doctorId = item.doctor?.id || item.doctor?.userId || 'no-doctor';
    const status = item.status || 'no-status';
    return `appointment-${index}-${dateTime}-${doctorId}-${status}`;
  };

  // Separator component
  const ItemSeparator = () => <View style={styles.separator} />;

  if (loading && (!uniqueAppointments || uniqueAppointments.length === 0)) {
    return (
      <View style={platformStyles.container}>
        {renderHeader()}
        {renderLoadingState()}
      </View>
    );
  }

  return (
    <View style={platformStyles.container}>
      <FlatList
        data={uniqueAppointments}
        renderItem={renderAppointmentItem}
        keyExtractor={keyExtractor}
        numColumns={getNumColumns()}
        contentContainerStyle={getListStyle()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3B82F6']}
            tintColor="#3B82F6"
          />
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.1}
        ListEmptyComponent={renderEmptyState}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        ItemSeparatorComponent={ItemSeparator}
        getItemLayout={variant === 'list' ? getItemLayout : undefined}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={Platform.OS !== 'web'}
        maxToRenderPerBatch={10}
        windowSize={10}
        initialNumToRender={10}
        updateCellsBatchingPeriod={50}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  separator: {
    height: 8,
  },
});

export default PatientAppointmentList;

