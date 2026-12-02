import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { apiService } from '@/api/apiService';

interface ChatMessage {
  id: number;
  message: string;
  sender: number | { id: number; first_name?: string; last_name?: string; email?: string };
  sender_id?: number;
  sender_name?: string;
  sender_role?: string;
  receiver: number;
  timestamp: string;
  is_read?: boolean;
  is_own?: boolean;
  is_group?: boolean;
  message_type?: string;
}

interface ChatPartner {
  id: number;
  name: string;
  email: string;
  role?: string;
  is_online?: boolean;
  is_group?: boolean;
  last_message?: string | null;
  last_message_time?: string | null;
  unread_count?: number;
}

export default function ChatScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isCompactLayout = width < 640;
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [chatPartners, setChatPartners] = useState<ChatPartner[]>([]);
  const [partnersLoading, setPartnersLoading] = useState(true);
  const [partnersError, setPartnersError] = useState<string | null>(null);
  const [selectedChat, setSelectedChat] = useState<ChatPartner | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [partnerFilter, setPartnerFilter] = useState<'all' | 'direct' | 'groups'>('all');
  const [partnerSearch, setPartnerSearch] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);

  const loadChatPartners = useCallback(async (autoSelect = false) => {
    try {
      setPartnersLoading(true);
      setPartnersError(null);
      const data = await apiService.getChatWith();
      const list = Array.isArray(data) ? data : (data?.results || []);
      setChatPartners(list);
      if (autoSelect && list.length > 0) {
        setSelectedChat((prev) => {
          if (prev && list.some((p: ChatPartner) => p.id === prev.id)) {
            return list.find((p: ChatPartner) => p.id === prev.id) || list[0];
          }
          return list[0];
        });
      } else if (list.length === 0) {
        setSelectedChat(null);
      }
    } catch (err: any) {
      setPartnersError(err?.response?.data?.detail || err?.message || 'Failed to load contacts');
    } finally {
      setPartnersLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (partner: ChatPartner | null, silent = false) => {
    if (!partner) {
      setMessages([]);
      return;
    }
    try {
      if (!silent) setMessagesLoading(true);
      setMessagesError(null);
      const res = await apiService.getChatMessages({
        partner_id: partner.id,
        ordering: 'timestamp',
      });
      setMessages(Array.isArray(res?.results) ? res.results : []);
    } catch (err: any) {
      setMessagesError(err?.response?.data?.detail || err?.message || 'Failed to load messages');
    } finally {
      if (!silent) setMessagesLoading(false);
    }
  }, []);

  // Reload contacts cleanly whenever persona / authenticated user changes
  useEffect(() => {
    setSelectedChat(null);
    setMessages([]);
    loadChatPartners(true);
  }, [user?.id, loadChatPartners]);

  useEffect(() => {
    if (selectedChat) {
      loadMessages(selectedChat);
    }
  }, [selectedChat?.id, loadMessages]);

  useEffect(() => {
    if (!selectedChat) return;
    const interval = setInterval(() => {
      loadMessages(selectedChat, true);
    }, 8000);
    return () => clearInterval(interval);
  }, [selectedChat, loadMessages]);

  const handleSelectPartner = async (partner: ChatPartner) => {
    setSendError(null);
    setSelectedChat(partner);
    if ((partner.unread_count || 0) > 0) {
      try {
        await apiService.markAsRead({ partner_id: partner.id });
        setChatPartners((prev) =>
          prev.map((p) => (p.id === partner.id ? { ...p, unread_count: 0 } : p))
        );
      } catch {
        // non-fatal
      }
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadChatPartners(false);
    if (selectedChat) {
      await loadMessages(selectedChat);
    }
    setRefreshing(false);
  };

  const sendMessage = async () => {
    const trimmed = message.trim();
    if (!trimmed || !selectedChat || sending) return;

    setSending(true);
    setSendError(null);
    try {
      await apiService.sendChatMessage({
        message: trimmed,
        receiver: selectedChat.id,
        message_type: 'text',
      });
      setMessage('');
      await Promise.all([loadMessages(selectedChat, true), loadChatPartners(false)]);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (err: any) {
      setSendError(err?.response?.data?.detail || err?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return '';
    }
  };

  const filteredPartners = useMemo(() => {
    return chatPartners.filter((partner) => {
      if (partnerFilter === 'groups' && !partner.is_group) return false;
      if (partnerFilter === 'direct' && partner.is_group) return false;
      if (partnerSearch.trim()) {
        const q = partnerSearch.toLowerCase();
        return (
          partner.name.toLowerCase().includes(q) ||
          (partner.role || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [chatPartners, partnerFilter, partnerSearch]);

  const totalUnread = useMemo(
    () => chatPartners.reduce((sum, p) => sum + (p.unread_count || 0), 0),
    [chatPartners]
  );

  const renderMessage = (msg: ChatMessage, index: number) => {
    const senderNumericId =
      msg.sender_id ?? (typeof msg.sender === 'number' ? msg.sender : msg.sender?.id);
    const isOwnMessage = Boolean(msg.is_own) || senderNumericId === user?.id;
    const senderLabel =
      msg.sender_name ||
      (typeof msg.sender === 'object' && msg.sender?.first_name
        ? `${msg.sender.first_name} ${msg.sender.last_name || ''}`.trim()
        : undefined);

    return (
      <View
        key={msg.id || index}
        style={[
          styles.messageContainer,
          isOwnMessage ? styles.ownMessageContainer : styles.otherMessageContainer,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            {
              backgroundColor: isOwnMessage ? colors.primary : colors.surface,
              borderWidth: isOwnMessage ? 0 : 1,
              borderColor: colors.border,
            },
          ]}
        >
          {!isOwnMessage && selectedChat?.is_group && senderLabel && (
            <Text style={[styles.groupSenderLabel, { color: colors.primary }]}>
              {senderLabel}
            </Text>
          )}
          <Text
            style={[
              styles.messageText,
              { color: isOwnMessage ? '#FFFFFF' : colors.textPrimary },
            ]}
          >
            {msg.message}
          </Text>
          <Text
            style={[
              styles.messageTime,
              { color: isOwnMessage ? 'rgba(255,255,255,0.75)' : colors.textSecondary },
            ]}
          >
            {formatTime(msg.timestamp)}
            {isOwnMessage && msg.is_read ? ' • Read' : ''}
          </Text>
        </View>
      </View>
    );
  };

  const renderChatPartner = (partner: ChatPartner) => (
    <TouchableOpacity
      key={partner.id}
      style={[
        styles.partnerItem,
        {
          backgroundColor:
            selectedChat?.id === partner.id ? colors.primary + '15' : 'transparent',
          borderBottomColor: colors.border,
        },
      ]}
      onPress={() => handleSelectPartner(partner)}
    >
      <View style={styles.partnerInfo}>
        <View style={styles.partnerHeader}>
          <Text
            numberOfLines={1}
            style={[
              styles.partnerName,
              {
                color: selectedChat?.id === partner.id ? colors.primary : colors.textPrimary,
              },
            ]}
          >
            {partner.is_group ? `# ${partner.name}` : partner.name}
          </Text>
          {(partner.unread_count || 0) > 0 && (
            <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.unreadBadgeText}>{partner.unread_count}</Text>
            </View>
          )}
          {partner.is_online && <View style={styles.onlineIndicator} />}
        </View>
        <Text numberOfLines={1} style={[styles.partnerRole, { color: colors.textSecondary }]}>
          {partner.role || 'Staff Member'}
        </Text>
        {partner.last_message ? (
          <Text numberOfLines={1} style={[styles.partnerPreview, { color: colors.textSecondary }]}>
            {partner.last_message}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title={totalUnread > 0 ? `Chat & Messages (${totalUnread})` : 'Chat & Messages'}
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <View style={styles.content}>
        <KeyboardAvoidingView
          style={styles.chatContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 84 : 0}
        >
          {/* Chat Partners Sidebar (always shown on wide screens; shown when no chat selected on narrow mobile) */}
          {(!isCompactLayout || !selectedChat) && (
            <View
              style={[
                styles.sidebar,
                isCompactLayout && { width: '100%', borderRightWidth: 0 },
                { backgroundColor: colors.surface, borderRightColor: colors.border },
              ]}
            >
              <View style={[styles.sidebarHeader, { borderBottomColor: colors.border }]}>
                <Text style={[styles.sidebarTitle, { color: colors.textPrimary }]}>
                  Conversations
                </Text>
                <TextInput
                  style={[
                    styles.partnerSearchInput,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  placeholder="Search contacts..."
                  placeholderTextColor={colors.textSecondary}
                  value={partnerSearch}
                  onChangeText={setPartnerSearch}
                />
                <View style={styles.filterRow}>
                  {(['all', 'direct', 'groups'] as const).map((tab) => (
                    <TouchableOpacity
                      key={tab}
                      onPress={() => setPartnerFilter(tab)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor:
                            partnerFilter === tab ? colors.primary : colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '600',
                          color: partnerFilter === tab ? '#FFFFFF' : colors.textSecondary,
                        }}
                      >
                        {tab === 'all' ? 'All' : tab === 'direct' ? 'People' : 'Groups'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <ScrollView
                style={styles.partnersList}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                    colors={[colors.primary]}
                    tintColor={colors.primary}
                  />
                }
              >
                {partnersLoading && chatPartners.length === 0 ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color={colors.primary} />
                  </View>
                ) : partnersError ? (
                  <View style={styles.errorContainer}>
                    <Text style={[styles.errorText, { color: colors.error }]}>
                      {partnersError}
                    </Text>
                  </View>
                ) : filteredPartners.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      No conversations available
                    </Text>
                  </View>
                ) : (
                  filteredPartners.map(renderChatPartner)
                )}
              </ScrollView>
            </View>
          )}

          {/* Chat Area */}
          {(!isCompactLayout || selectedChat) && (
            <View style={styles.chatArea}>
              {selectedChat ? (
                <>
                  <View
                    style={[
                      styles.chatHeader,
                      { backgroundColor: colors.surface, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 10 },
                    ]}
                  >
                    {isCompactLayout && (
                      <TouchableOpacity
                        onPress={() => setSelectedChat(null)}
                        style={{ paddingHorizontal: 8, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: colors.border }}
                        accessibilityRole="button"
                        accessibilityLabel="Back to contacts"
                      >
                        <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>← Contacts</Text>
                      </TouchableOpacity>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.chatHeaderTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                        {selectedChat.is_group ? `# ${selectedChat.name}` : selectedChat.name}
                      </Text>
                      <Text style={[styles.chatHeaderSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                        {selectedChat.role || selectedChat.email}
                        {selectedChat.is_online ? ' • Active now' : ''}
                      </Text>
                    </View>
                  </View>

                <ScrollView
                  ref={scrollViewRef}
                  style={styles.messagesContainer}
                  contentContainerStyle={styles.messagesContent}
                  refreshControl={
                    <RefreshControl
                      refreshing={refreshing}
                      onRefresh={handleRefresh}
                      colors={[colors.primary]}
                      tintColor={colors.primary}
                    />
                  }
                >
                  {messagesLoading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="large" color={colors.primary} />
                    </View>
                  ) : messagesError ? (
                    <View style={styles.errorContainer}>
                      <Text style={[styles.errorText, { color: '#C62828' }]}>
                        {messagesError}
                      </Text>
                      <TouchableOpacity
                        onPress={() => loadMessages(selectedChat)}
                        style={styles.retryButton}
                      >
                        <Text style={[styles.retryText, { color: colors.primary }]}>
                          Retry
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : messages.length === 0 ? (
                    <View style={styles.emptyContainer}>
                      <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                        No messages yet. Start the conversation!
                      </Text>
                    </View>
                  ) : (
                    messages.map(renderMessage)
                  )}
                </ScrollView>

                {sendError && (
                  <View style={styles.sendErrorBanner}>
                    <Text style={styles.sendErrorText}>{sendError}</Text>
                  </View>
                )}

                <View
                  style={[
                    styles.inputContainer,
                    { backgroundColor: colors.surface, borderTopColor: colors.border },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.messageInput,
                      {
                        backgroundColor: colors.background,
                        color: colors.textPrimary,
                        borderColor: colors.border,
                      },
                    ]}
                    placeholder="Type a message..."
                    placeholderTextColor={colors.textSecondary}
                    value={message}
                    onChangeText={setMessage}
                    multiline
                    maxLength={1000}
                  />
                  <TouchableOpacity
                    style={[
                      styles.sendButton,
                      {
                        backgroundColor: message.trim() ? colors.primary : colors.border,
                        opacity: sending ? 0.6 : 1,
                      },
                    ]}
                    onPress={sendMessage}
                    disabled={!message.trim() || sending}
                  >
                    {sending ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.sendButtonText}>Send</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.noChatSelected}>
                <Text style={[styles.noChatText, { color: colors.textSecondary }]}>
                  Select a contact or group to start chatting
                </Text>
              </View>
            )}
            </View>
          )}
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  chatContainer: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sidebar: {
    width: 230,
    borderRightWidth: 1,
  },
  sidebarHeader: {
    padding: 12,
    borderBottomWidth: 1,
  },
  sidebarTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  partnerSearchInput: {
    height: 34,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 12,
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  partnersList: {
    flex: 1,
  },
  partnerItem: {
    padding: 12,
    borderBottomWidth: 1,
  },
  partnerInfo: {
    flex: 1,
  },
  partnerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  partnerName: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  unreadBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  onlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
  },
  partnerRole: {
    fontSize: 11,
  },
  partnerPreview: {
    fontSize: 11,
    marginTop: 2,
    opacity: 0.85,
  },
  chatArea: {
    flex: 1,
  },
  chatHeader: {
    padding: 16,
    borderBottomWidth: 1,
  },
  chatHeaderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  chatHeaderSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
  },
  messageContainer: {
    marginBottom: 12,
  },
  ownMessageContainer: {
    alignItems: 'flex-end',
  },
  otherMessageContainer: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  groupSenderLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 10,
    marginTop: 4,
  },
  sendErrorBanner: {
    backgroundColor: '#FFEBEE',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sendErrorText: {
    color: '#C62828',
    fontSize: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    alignItems: 'flex-end',
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    maxHeight: 100,
    fontSize: 14,
  },
  sendButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 60,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorText: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  noChatSelected: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noChatText: {
    fontSize: 16,
  },
});
