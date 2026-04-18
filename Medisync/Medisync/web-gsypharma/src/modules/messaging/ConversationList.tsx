import React, { useCallback } from 'react';
import {
  Box,
  Typography,
  Avatar,
  TextField,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Badge,
  InputAdornment,
  Select,
  MenuItem,
  Tab,
  Tabs,
  CircularProgress,
  Chip
} from '@mui/material';
import {
  Search as SearchIcon,
  Chat as ChatIcon
} from '@mui/icons-material';
import type { Conversation, FilterTab, UserRole, Staff } from './types';

interface Props {
  conversations: Conversation[];
  activeId: string;
  onSelect: (convo: Conversation) => void;
  search: string;
  onSearchChange: (val: string) => void;
  filterTab: FilterTab;
  onFilterChange: (tab: FilterTab) => void;
  loading: boolean;
  totalUnread: number;
  userRole: UserRole;
  staffList?: Staff[];
  selectedStaff?: Staff | null;
  onStaffSelect?: (staff: Staff | null) => void;
}

function getFilterTabs(role: UserRole): { key: FilterTab; label: string }[] {
  switch (role) {
    case 'PATIENT':
      return [
        { key: 'all' as FilterTab, label: 'All' },
        { key: 'staff' as FilterTab, label: 'Staff' },
        { key: 'doctors' as FilterTab, label: 'Doctors' },
      ];
    case 'STAFF':
    case 'DOCTOR':
    default:
      return [{ key: 'all' as FilterTab, label: 'All' }];
  }
}

function formatTime(dateStr: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  if (diffHr < 24) return `${diffHr}h`;
  if (diffDay < 7) return `${diffDay}d`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .filter(Boolean)
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

export const ConversationList: React.FC<Props> = React.memo(({
  conversations,
  activeId,
  onSelect,
  search,
  onSearchChange,
  filterTab,
  onFilterChange,
  loading,
  totalUnread,
  userRole,
  staffList,
  selectedStaff,
  onStaffSelect,
}) => {
  const filterTabs = getFilterTabs(userRole);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onSearchChange(e.target.value);
  }, [onSearchChange]);

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <Box sx={{ p: 2.5, pb: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <ChatIcon sx={{ color: 'primary.main', fontSize: 28 }} />
        <Typography variant="h6" sx={{ fontWeight: 800, fontFamily: 'Outfit', flex: 1 }}>
          Messages
        </Typography>
        {totalUnread > 0 && (
          <Chip
            label={totalUnread > 99 ? '99+' : totalUnread}
            size="small"
            color="error"
            sx={{
              fontWeight: 800,
              fontSize: '0.65rem',
              height: 20,
              animation: 'pulse 2s infinite'
            }}
          />
        )}
      </Box>

      {/* Doctor -> Staff Selector */}
      {userRole === 'DOCTOR' && onStaffSelect && staffList && (
        <Box sx={{ px: 2, pb: 1.5 }}>
          <Select
            fullWidth
            size="small"
            value={staffList.some(s => s.id === selectedStaff?.id) ? selectedStaff?.id : ''}
            onChange={(e) => {
              const st = staffList.find(s => s.id === e.target.value);
              onStaffSelect(st || null);
            }}
            displayEmpty
            sx={{
              borderRadius: 2,
              fontSize: '0.85rem',
              bgcolor: 'rgba(255,255,255,0.04)',
              '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.1)' }
            }}
          >
            <MenuItem value=""><em>-- Select Staff Team --</em></MenuItem>
            {staffList.map(st => (
              <MenuItem key={st.id} value={st.id}>
                {st.first_name} {st.last_name} ({st.email})
              </MenuItem>
            ))}
          </Select>
        </Box>
      )}

      {/* Search */}
      <Box sx={{ px: 2, mb: 1.5 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search conversations..."
          value={search}
          onChange={handleSearchChange}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2.5,
              bgcolor: 'rgba(255,255,255,0.04)',
              '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
            }
          }}
        />
      </Box>

      {/* Filter Tabs */}
      {filterTabs.length > 1 && (
        <Box sx={{ px: 2, mb: 1 }}>
          <Tabs
            value={filterTab}
            onChange={(_, val) => onFilterChange(val)}
            variant="fullWidth"
            sx={{
              minHeight: 36,
              '& .MuiTab-root': {
                minHeight: 36,
                fontSize: '0.7rem',
                fontWeight: 700,
                color: 'text.secondary',
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                borderRadius: 1.5,
              },
              '& .Mui-selected': { color: 'primary.main' },
              '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0' }
            }}
          >
            {filterTabs.map(tab => (
              <Tab key={tab.key} label={tab.label} value={tab.key} />
            ))}
          </Tabs>
        </Box>
      )}

      {/* Conversation List */}
      <Box sx={{
        flex: 1,
        overflowY: 'auto',
        px: 1,
        '&::-webkit-scrollbar': { width: 4 },
        '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.08)', borderRadius: 10 }
      }}>
        {loading && conversations.length === 0 ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : conversations.length === 0 ? (
          <Box sx={{
            p: 4,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1.5
          }}>
            <Box sx={{
              p: 2,
              bgcolor: 'rgba(59, 130, 246, 0.08)',
              borderRadius: 4,
              color: 'primary.main'
            }}>
              <ChatIcon sx={{ fontSize: 24 }} />
            </Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>No conversations</Typography>
            <Typography variant="caption" color="text.secondary">
              {search ? 'No matches found' : 'Start a conversation to see it here'}
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {conversations.map(convo => (
              <ConversationItem
                key={convo.id}
                convo={convo}
                isActive={activeId === convo.id}
                onSelect={onSelect}
              />
            ))}
          </List>
        )}
      </Box>
    </Box>
  );
});

ConversationList.displayName = 'ConversationList';

/* ─── Individual Conversation Item ──────────────────────────── */

interface ItemProps {
  convo: Conversation;
  isActive: boolean;
  onSelect: (convo: Conversation) => void;
}

const ConversationItem: React.FC<ItemProps> = React.memo(({ convo, isActive, onSelect }) => {
  const handleClick = useCallback(() => onSelect(convo), [onSelect, convo]);
  const initials = getInitials(convo.name);

  const roleColors: Record<string, string> = {
    DOCTOR: '#a855f7',
    STAFF: '#3b82f6',
    PATIENT: '#22c55e'
  };

  const roleLabels: Record<string, string> = {
    DOCTOR: 'Dr',
    STAFF: 'Staff',
    PATIENT: 'Patient'
  };

  return (
    <ListItemButton
      onClick={handleClick}
      selected={isActive}
      sx={{
        borderRadius: 2,
        mb: 0.5,
        transition: 'all 0.2s',
        '&.Mui-selected': {
          bgcolor: 'rgba(59, 130, 246, 0.08)',
          '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.12)' },
        },
        '&:hover': { bgcolor: 'rgba(255,255,255,0.04)' }
      }}
    >
      <ListItemAvatar>
        <Avatar
          src={convo.profile_picture_url}
          variant="rounded"
          sx={{
            width: 44,
            height: 44,
            borderRadius: 1.5,
            bgcolor: isActive ? 'primary.main' : 'rgba(59, 130, 246, 0.15)',
            color: isActive ? '#fff' : 'primary.main',
            fontWeight: 800,
            fontSize: '0.85rem',
            fontFamily: 'Outfit'
          }}
        >
          {initials}
        </Avatar>
      </ListItemAvatar>
      <ListItemText
        primary={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {convo.name}
            </Typography>
            {convo.role && (
              <Typography
                variant="caption"
                sx={{
                  fontSize: '0.55rem',
                  fontWeight: 800,
                  px: 0.8,
                  py: 0.1,
                  borderRadius: 0.5,
                  bgcolor: `${roleColors[convo.role]}20`,
                  color: roleColors[convo.role],
                  textTransform: 'uppercase'
                }}
              >
                {roleLabels[convo.role]}
              </Typography>
            )}
          </Box>
        }
        secondary={
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {convo.lastMessage || 'No messages yet'}
          </Typography>
        }
      />
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.8, ml: 1 }}>
        <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'text.disabled', fontWeight: 600 }}>
          {formatTime(convo.lastMessageTime)}
        </Typography>
        {convo.unreadCount > 0 && (
          <Badge
            badgeContent={convo.unreadCount > 99 ? '99+' : convo.unreadCount}
            color="error"
            sx={{
              '& .MuiBadge-badge': {
                fontSize: '0.6rem',
                height: 18,
                minWidth: 18,
                fontWeight: 800,
                boxShadow: '0 2px 8px rgba(239, 68, 68, 0.4)'
              }
            }}
          />
        )}
      </Box>
    </ListItemButton>
  );
});

ConversationItem.displayName = 'ConversationItem';
