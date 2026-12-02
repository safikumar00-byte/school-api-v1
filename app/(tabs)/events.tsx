import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useGlobalFilters } from "@/contexts/GlobalFiltersContext";
import { TopBar } from "@/components/TopBar";
import { SideDrawer } from "@/components/SideDrawer";
import { useEvents, useAnnouncements } from "@/hooks/useApi";
import { apiService } from "@/api/apiService";

interface FormattedEvent {
  id: string;
  rawId: number;
  title: string;
  description: string;
  date: string;
  isoDate: string;
  endDate: string;
  time: string;
  location: string;
  category: string;
  attendees: number;
  isRSVPed: boolean;
  tags: string[];
  status: "upcoming" | "past";
}

export default function EventsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { selectedBranch } = useGlobalFilters();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<"upcoming" | "past" | "notices" | "create">("upcoming");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [editingEventId, setEditingEventId] = useState<number | null>(null);

  const canManage = Boolean(user?.is_staff || user?.is_superuser);

  // Event form state
  const [eventTitle, setEventTitle] = useState("");
  const [eventStartDate, setEventStartDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [eventEndDate, setEventEndDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [eventTime, setEventTime] = useState("10:00");
  const [eventLocation, setEventLocation] = useState("");
  const [eventType, setEventType] = useState("Academic");
  const [eventDescription, setEventDescription] = useState("");
  const [eventFormError, setEventFormError] = useState<string | null>(null);

  // Announcement composer state
  const [showNoticeForm, setShowNoticeForm] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");
  const [noticeAudience, setNoticeAudience] = useState<"all" | "staff" | "teachers" | "students" | "parents">("all");
  const [noticePriority, setNoticePriority] = useState<"high" | "medium" | "low">("medium");
  const [noticeExpiry, setNoticeExpiry] = useState("");
  const [noticeFormError, setNoticeFormError] = useState<string | null>(null);

  const queryParams = useMemo(() => {
    const p: Record<string, any> = { limit: 50 };
    if (selectedBranch) p.branch = selectedBranch;
    return p;
  }, [selectedBranch]);

  const { data: apiEvents, loading, error, isCached: eventsCached, cachedAt: eventsCachedAt, refetch } = useEvents(queryParams);
  const {
    data: announcements,
    loading: noticesLoading,
    error: noticesError,
    isCached: noticesCached,
    refetch: refetchNotices,
  } = useAnnouncements(queryParams);

  const events: FormattedEvent[] = useMemo(() => {
    if (!Array.isArray(apiEvents)) return [];
    const now = new Date();
    return apiEvents.map((event) => {
      const start = event.start_date ? new Date(event.start_date) : new Date();
      const end = event.end_date ? new Date(event.end_date) : start;
      const isPast = end.getTime() < now.getTime();
      return {
        id: String(event.id),
        rawId: Number(event.id),
        title: event.title || event.name || "Untitled Event",
        description: event.description || "",
        date: start.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
        isoDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        time: start.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
        location: event.location || "Campus Auditorium",
        category: event.event_type || event.applies_to || "General",
        attendees: Number(event.attendees_count ?? (Array.isArray(event.rsvps) ? event.rsvps.length : 0)),
        isRSVPed: Boolean(event.is_rsvped),
        tags: [event.event_type || "Event", isPast ? "Completed" : "Open"].filter(Boolean),
        status: isPast ? "past" : "upcoming",
      };
    });
  }, [apiEvents]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (activeTab === "upcoming" || activeTab === "past") {
        if (event.status !== activeTab) return false;
      }
      if (viewMode === "calendar" && selectedCalendarDate && event.isoDate !== selectedCalendarDate) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          event.title.toLowerCase().includes(q) ||
          event.description.toLowerCase().includes(q) ||
          event.location.toLowerCase().includes(q) ||
          event.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [events, activeTab, searchQuery, viewMode, selectedCalendarDate]);

  const calendarDates = useMemo(() => {
    const map = new Map<string, number>();
    events
      .filter((e) => activeTab === "upcoming" ? e.status === "upcoming" : e.status === "past")
      .forEach((e) => {
        map.set(e.isoDate, (map.get(e.isoDate) || 0) + 1);
      });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [events, activeTab]);

  const filteredNotices = useMemo(() => {
    const list = Array.isArray(announcements) ? announcements : [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (n: any) =>
        (n.title || "").toLowerCase().includes(q) ||
        (n.message || "").toLowerCase().includes(q) ||
        (n.category || "").toLowerCase().includes(q)
    );
  }, [announcements, searchQuery]);

  const handleRSVP = async (eventId: number) => {
    try {
      setActionLoading(true);
      await apiService.rsvpEvent(eventId);
      await refetch();
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.detail || "Could not update RSVP");
    } finally {
      setActionLoading(false);
    }
  };

  const resetEventForm = () => {
    setEditingEventId(null);
    setEventTitle("");
    setEventStartDate(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
    setEventEndDate(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
    setEventTime("10:00");
    setEventLocation("");
    setEventType("Academic");
    setEventDescription("");
    setEventFormError(null);
  };

  const startEditEvent = (event: FormattedEvent) => {
    setEditingEventId(event.rawId);
    setEventTitle(event.title);
    setEventStartDate(event.isoDate);
    setEventEndDate(event.endDate);
    setEventTime("10:00");
    setEventLocation(event.location);
    setEventType(event.category);
    setEventDescription(event.description);
    setEventFormError(null);
    setActiveTab("create");
  };

  const handleSaveEvent = async () => {
    const title = eventTitle.trim();
    if (!title) {
      setEventFormError("Event title is required.");
      return;
    }
    const startIso = `${eventStartDate.trim()}T${eventTime.trim() || "10:00"}:00Z`;
    const endIso = `${(eventEndDate || eventStartDate).trim()}T18:00:00Z`;
    const sDate = new Date(startIso);
    const eDate = new Date(endIso);
    if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) {
      setEventFormError("Please enter valid YYYY-MM-DD dates.");
      return;
    }
    if (eDate.getTime() < sDate.getTime()) {
      setEventFormError("End date cannot be earlier than start date.");
      return;
    }

    setActionLoading(true);
    setEventFormError(null);
    try {
      const payload = {
        title,
        start_date: sDate.toISOString(),
        end_date: eDate.toISOString(),
        location: eventLocation.trim() || "Main Campus Auditorium",
        event_type: eventType.trim() || "General",
        description: eventDescription.trim(),
        branch: selectedBranch || user?.branch?.id || 1,
      };
      if (editingEventId) {
        await apiService.updateEvent(editingEventId, payload);
      } else {
        await apiService.createEvent(payload);
      }
      resetEventForm();
      setActiveTab("upcoming");
      await refetch();
    } catch (err: any) {
      setEventFormError(err?.response?.data?.detail || "Failed to save event");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId: number) => {
    try {
      setActionLoading(true);
      await apiService.deleteEvent(eventId);
      await refetch();
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.detail || "Failed to delete event");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateNotice = async () => {
    if (!noticeTitle.trim() || !noticeMessage.trim()) {
      setNoticeFormError("Title and message are required.");
      return;
    }
    setActionLoading(true);
    setNoticeFormError(null);
    try {
      await apiService.createAnnouncement({
        title: noticeTitle.trim(),
        message: noticeMessage.trim(),
        audience: noticeAudience,
        priority: noticePriority,
        expires_at: noticeExpiry.trim() ? `${noticeExpiry.trim()}T23:59:59Z` : undefined,
        branch: selectedBranch || user?.branch?.id || 1,
      });
      setNoticeTitle("");
      setNoticeMessage("");
      setNoticeExpiry("");
      setShowNoticeForm(false);
      await refetchNotices();
    } catch (err: any) {
      setNoticeFormError(err?.response?.data?.detail || "Failed to publish notice");
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkNoticeRead = async (id: number) => {
    try {
      await apiService.markAnnouncementRead(id);
      await refetchNotices();
    } catch {
      // non-fatal
    }
  };

  const handleDeleteNotice = async (id: number) => {
    try {
      await apiService.deleteAnnouncement(id);
      await refetchNotices();
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.detail || "Failed to delete notice");
    }
  };

  const renderCreateEventForm = () => (
    <ScrollView style={styles.createForm}>
      <Text style={[styles.formTitle, { color: colors.textPrimary }]}>
        {editingEventId ? "Edit Event" : "Create New Event"}
      </Text>

      {eventFormError && (
        <View style={[styles.inlineError, { borderColor: "#EF4444" }]}>
          <Text style={{ color: "#EF4444", fontSize: 13 }}>{eventFormError}</Text>
        </View>
      )}

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>Event Title *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
          placeholder="Enter event title"
          placeholderTextColor={colors.textSecondary}
          value={eventTitle}
          onChangeText={setEventTitle}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>Start Date, End Date & Time</Text>
        <View style={styles.dateTimeRow}>
          <TextInput
            style={[styles.input, styles.dateInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textSecondary}
            value={eventStartDate}
            onChangeText={setEventStartDate}
          />
          <TextInput
            style={[styles.input, styles.dateInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
            placeholder="End YYYY-MM-DD"
            placeholderTextColor={colors.textSecondary}
            value={eventEndDate}
            onChangeText={setEventEndDate}
          />
          <TextInput
            style={[styles.input, styles.timeInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
            placeholder="10:00"
            placeholderTextColor={colors.textSecondary}
            value={eventTime}
            onChangeText={setEventTime}
          />
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>Category & Location</Text>
        <View style={[styles.dateTimeRow, { marginBottom: 10 }]}>
          {["Academic", "Sports", "Cultural", "Meeting"].map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setEventType(cat)}
              style={[
                styles.chipButton,
                {
                  backgroundColor: eventType === cat ? colors.primary : colors.surface,
                  borderColor: eventType === cat ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: eventType === cat ? "#FFFFFF" : colors.textPrimary, fontSize: 12, fontWeight: "600" }}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
          placeholder="Enter location"
          placeholderTextColor={colors.textSecondary}
          value={eventLocation}
          onChangeText={setEventLocation}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>Description</Text>
        <TextInput
          style={[styles.textArea, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
          placeholder="Enter event description"
          placeholderTextColor={colors.textSecondary}
          multiline
          numberOfLines={4}
          value={eventDescription}
          onChangeText={setEventDescription}
        />
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <TouchableOpacity
          style={[styles.createButton, { flex: 1, backgroundColor: colors.primary, opacity: actionLoading ? 0.6 : 1 }]}
          disabled={actionLoading}
          onPress={handleSaveEvent}
        >
          <Text style={styles.createButtonText}>
            {actionLoading ? "Saving..." : editingEventId ? "Update Event" : "Create Event"}
          </Text>
        </TouchableOpacity>
        {editingEventId && (
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 18 }]}
            onPress={() => {
              resetEventForm();
              setActiveTab("upcoming");
            }}
          >
            <Text style={[styles.createButtonText, { color: colors.textPrimary }]}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );

  const renderNoticeBoard = () => (
    <ScrollView
      style={styles.content}
      refreshControl={
        <RefreshControl refreshing={noticesLoading} onRefresh={refetchNotices} colors={[colors.primary]} />
      }
    >
      <View style={styles.listContent}>
        {canManage && (
          <TouchableOpacity
            onPress={() => setShowNoticeForm((v) => !v)}
            style={[styles.rsvpButton, { backgroundColor: colors.primary, marginBottom: 16 }]}
          >
            <Text style={styles.rsvpButtonText}>
              {showNoticeForm ? "Close Notice Composer" : "+ Publish New Notice / Circular"}
            </Text>
          </TouchableOpacity>
        )}

        {showNoticeForm && canManage && (
          <View style={[styles.eventCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.eventTitle, { color: colors.textPrimary }]}>Publish Announcement</Text>
            {noticeFormError && (
              <Text style={{ color: "#EF4444", marginBottom: 8, fontSize: 13 }}>{noticeFormError}</Text>
            )}
            <TextInput
              style={[styles.input, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Notice title"
              placeholderTextColor={colors.textSecondary}
              value={noticeTitle}
              onChangeText={setNoticeTitle}
            />
            <TextInput
              style={[styles.textArea, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Notice message"
              placeholderTextColor={colors.textSecondary}
              multiline
              value={noticeMessage}
              onChangeText={setNoticeMessage}
            />
            <Text style={[styles.label, { color: colors.textPrimary, fontSize: 13 }]}>Target Audience</Text>
            <View style={[styles.tags, { marginBottom: 10 }]}>
              {(["all", "staff", "teachers", "students", "parents"] as const).map((aud) => (
                <TouchableOpacity
                  key={aud}
                  onPress={() => setNoticeAudience(aud)}
                  style={[
                    styles.chipButton,
                    {
                      backgroundColor: noticeAudience === aud ? colors.primary : colors.background,
                      borderColor: noticeAudience === aud ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: noticeAudience === aud ? "#FFFFFF" : colors.textPrimary, fontSize: 12 }}>
                    {aud.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={[styles.dateTimeRow, { marginBottom: 12 }]}>
              {(["high", "medium", "low"] as const).map((prio) => (
                <TouchableOpacity
                  key={prio}
                  onPress={() => setNoticePriority(prio)}
                  style={[
                    styles.chipButton,
                    {
                      backgroundColor: noticePriority === prio ? colors.primary : colors.background,
                      borderColor: noticePriority === prio ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: noticePriority === prio ? "#FFFFFF" : colors.textPrimary, fontSize: 12 }}>
                    {prio.toUpperCase()} PRIORITY
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[styles.input, { marginBottom: 12, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Optional expiry date (YYYY-MM-DD)"
              placeholderTextColor={colors.textSecondary}
              value={noticeExpiry}
              onChangeText={setNoticeExpiry}
            />
            <TouchableOpacity
              onPress={handleCreateNotice}
              disabled={actionLoading}
              style={[styles.rsvpButton, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.rsvpButtonText}>{actionLoading ? "Publishing..." : "Publish Notice"}</Text>
            </TouchableOpacity>
          </View>
        )}

        {noticesLoading && filteredNotices.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : noticesError ? (
          <View style={styles.errorContainer}>
            <Text style={[styles.errorText, { color: "#EF4444" }]}>{noticesError}</Text>
          </View>
        ) : filteredNotices.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No active notices found</Text>
          </View>
        ) : (
          filteredNotices.map((notice: any) => (
            <View
              key={notice.id}
              style={[styles.eventCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.eventHeader}>
                <Text style={[styles.eventTitle, { color: colors.textPrimary }]}>
                  {!notice.is_read ? "📢 " : ""}{notice.title}
                </Text>
                <View style={styles.tags}>
                  <View style={[styles.tag, { backgroundColor: colors.primary + "20" }]}>
                    <Text style={[styles.tagText, { color: colors.primary }]}>
                      {String(notice.audience || "all").toUpperCase()}
                    </Text>
                  </View>
                  <View style={[styles.tag, { backgroundColor: "#FF980020" }]}>
                    <Text style={[styles.tagText, { color: "#E65100" }]}>
                      {String(notice.priority || "medium").toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>
              <Text style={[styles.eventDescription, { color: colors.textSecondary }]}>
                {notice.message}
              </Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <Text style={[styles.eventLocation, { color: colors.textSecondary }]}>
                  By {notice.author || "Admin"} • {notice.created ? new Date(notice.created).toLocaleDateString() : ""}
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {!notice.is_read && (
                    <TouchableOpacity
                      onPress={() => handleMarkNoticeRead(notice.id)}
                      style={[styles.chipButton, { borderColor: colors.primary, backgroundColor: colors.primary + "15" }]}
                    >
                      <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "600" }}>Mark Read</Text>
                    </TouchableOpacity>
                  )}
                  {canManage && (
                    <TouchableOpacity
                      onPress={() => handleDeleteNotice(notice.id)}
                      style={[styles.chipButton, { borderColor: "#EF4444", backgroundColor: "#EF444415" }]}
                    >
                      <Text style={{ color: "#EF4444", fontSize: 12, fontWeight: "600" }}>Delete</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Events & Notices"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push("/(tabs)/notifications")}
        onSettingsPress={() => router.push("/(tabs)/settings")}
      />

      <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      {/* Cached Offline Snapshot Indicator */}
      {(eventsCached || noticesCached) && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.statusWarningBg, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Text style={{ color: colors.warning, fontSize: 12, fontWeight: '600' }}>
            Showing cached read-only data{eventsCachedAt ? ` (saved ${new Date(eventsCachedAt).toLocaleTimeString()})` : ''}. Pull to refresh when online.
          </Text>
        </View>
      )}

      {/* Search & Calendar Toggle */}
      {activeTab !== "create" && (
        <View style={[styles.searchContainer, { backgroundColor: colors.surface, flexDirection: "row", gap: 8, alignItems: "center" }]}>
          <TextInput
            style={[
              styles.searchInput,
              { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary },
            ]}
            placeholder={activeTab === "notices" ? "Search notices..." : "Search events..."}
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {activeTab !== "notices" && (
            <TouchableOpacity
              onPress={() => {
                setViewMode((m) => (m === "list" ? "calendar" : "list"));
                setSelectedCalendarDate(null);
              }}
              style={[
                styles.chipButton,
                {
                  height: 44,
                  justifyContent: "center",
                  backgroundColor: viewMode === "calendar" ? colors.primary : colors.background,
                  borderColor: viewMode === "calendar" ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: viewMode === "calendar" ? "#FFFFFF" : colors.textPrimary, fontSize: 13, fontWeight: "600" }}>
                {viewMode === "calendar" ? "📅 Calendar" : "📋 List"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Tabs */}
      <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {(["upcoming", "past", "notices"] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
            ]}
            onPress={() => {
              setSelectedCalendarDate(null);
              setActiveTab(tab);
            }}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === tab ? colors.primary : colors.textSecondary },
              ]}
            >
              {tab === "upcoming" ? "Upcoming" : tab === "past" ? "Past" : "Notices"}
            </Text>
          </TouchableOpacity>
        ))}
        {canManage && (
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === "create" && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
            ]}
            onPress={() => setActiveTab("create")}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === "create" ? colors.primary : colors.textSecondary },
              ]}
            >
              {editingEventId ? "Edit" : "+ Create"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      {activeTab === "create" ? (
        renderCreateEventForm()
      ) : activeTab === "notices" ? (
        renderNoticeBoard()
      ) : (
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} tintColor={colors.primary} />
          }
        >
          {viewMode === "calendar" && calendarDates.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ paddingHorizontal: 16, paddingTop: 12 }}
            >
              <TouchableOpacity
                onPress={() => setSelectedCalendarDate(null)}
                style={[
                  styles.calendarDayChip,
                  {
                    backgroundColor: !selectedCalendarDate ? colors.primary : colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={{ color: !selectedCalendarDate ? "#FFFFFF" : colors.textPrimary, fontWeight: "600", fontSize: 12 }}>
                  All Dates
                </Text>
              </TouchableOpacity>
              {calendarDates.map(([iso, count]) => (
                <TouchableOpacity
                  key={iso}
                  onPress={() => setSelectedCalendarDate(iso)}
                  style={[
                    styles.calendarDayChip,
                    {
                      backgroundColor: selectedCalendarDate === iso ? colors.primary : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: selectedCalendarDate === iso ? "#FFFFFF" : colors.textPrimary, fontWeight: "600", fontSize: 12 }}>
                    {iso} ({count})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <View style={styles.eventsList}>
            {loading && (!apiEvents || apiEvents.length === 0) ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading events...</Text>
              </View>
            ) : error ? (
              <View style={styles.errorContainer}>
                <Text style={[styles.errorText, { color: "#FF6B6B" }]}>
                  Failed to load events. Please check your connection and try again.
                </Text>
                <TouchableOpacity onPress={refetch} style={[styles.retryButton, { backgroundColor: colors.primary }]}>
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : filteredEvents.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  {searchQuery
                    ? "No events match your search"
                    : activeTab === "upcoming"
                      ? "No upcoming events"
                      : "No past events"}
                </Text>
              </View>
            ) : (
              <View style={styles.listContent}>
                {filteredEvents.map((event) => (
                  <View
                    key={event.id}
                    style={[styles.eventCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <View style={styles.eventHeader}>
                      <Text style={[styles.eventTitle, { color: colors.textPrimary }]}>{event.title}</Text>
                      <View style={styles.tags}>
                        {event.tags.map((tag, index) => (
                          <View key={index} style={[styles.tag, { backgroundColor: colors.primary + "20" }]}>
                            <Text style={[styles.tagText, { color: colors.primary }]}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    </View>

                    <View style={styles.eventDetails}>
                      <Text style={[styles.eventDate, { color: colors.textPrimary }]}>📅 {event.date}</Text>
                      <Text style={[styles.eventTime, { color: colors.textSecondary }]}>🕒 {event.time}</Text>
                      <Text style={[styles.eventLocation, { color: colors.textSecondary }]}>📍 {event.location}</Text>
                      <Text style={[styles.eventAttendees, { color: colors.textSecondary }]}>
                        👥 {event.attendees} RSVP&apos;d
                      </Text>
                    </View>

                    <Text style={[styles.eventDescription, { color: colors.textSecondary }]}>
                      {event.description}
                    </Text>

                    <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                      {activeTab === "upcoming" && (
                        <TouchableOpacity
                          style={[
                            styles.rsvpButton,
                            {
                              flex: 1,
                              backgroundColor: event.isRSVPed ? colors.surface : colors.primary,
                              borderColor: colors.primary,
                              borderWidth: event.isRSVPed ? 1 : 0,
                            },
                          ]}
                          disabled={actionLoading}
                          onPress={() => handleRSVP(event.rawId)}
                        >
                          <Text
                            style={[
                              styles.rsvpButtonText,
                              { color: event.isRSVPed ? colors.primary : "#FFFFFF" },
                            ]}
                          >
                            {event.isRSVPed ? "RSVP'd ✓" : "RSVP"}
                          </Text>
                        </TouchableOpacity>
                      )}
                      {canManage && (
                        <>
                          <TouchableOpacity
                            onPress={() => startEditEvent(event)}
                            style={[styles.chipButton, { borderColor: colors.border, paddingVertical: 12 }]}
                          >
                            <Text style={{ color: colors.textPrimary, fontWeight: "600" }}>Edit</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteEvent(event.rawId)}
                            style={[styles.chipButton, { borderColor: "#EF4444", paddingVertical: 12 }]}
                          >
                            <Text style={{ color: "#EF4444", fontWeight: "600" }}>Delete</Text>
                          </TouchableOpacity>
                        </>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchContainer: { padding: 16 },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  tabContainer: { flexDirection: "row", borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 14, alignItems: "center" },
  tabText: { fontSize: 15, fontWeight: "600" },
  content: { flex: 1 },
  eventsList: { flex: 1 },
  listContent: { padding: 16 },
  eventCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  eventHeader: { marginBottom: 12 },
  eventTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, marginRight: 6, marginBottom: 4 },
  tagText: { fontSize: 12, fontWeight: "600" },
  eventDetails: { marginBottom: 12 },
  eventDate: { fontSize: 14, fontWeight: "600", marginBottom: 4 },
  eventTime: { fontSize: 14, marginBottom: 4 },
  eventLocation: { fontSize: 14, marginBottom: 4 },
  eventAttendees: { fontSize: 14 },
  eventDescription: { fontSize: 14, lineHeight: 20, marginBottom: 16 },
  rsvpButton: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, alignItems: "center" },
  rsvpButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  chipButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  calendarDayChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  inlineError: { padding: 10, borderRadius: 8, borderWidth: 1, backgroundColor: "#FEF2F2", marginBottom: 16 },
  createForm: { flex: 1, padding: 16 },
  formTitle: { fontSize: 22, fontWeight: "bold", marginBottom: 16 },
  formGroup: { marginBottom: 16 },
  label: { fontSize: 15, fontWeight: "600", marginBottom: 8 },
  input: { height: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 15 },
  dateTimeRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  dateInput: { flex: 2, minWidth: 120 },
  timeInput: { flex: 1, minWidth: 80 },
  textArea: {
    height: 100,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    textAlignVertical: "top",
  },
  createButton: { paddingVertical: 14, borderRadius: 8, alignItems: "center", marginTop: 12 },
  createButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  loadingContainer: { alignItems: "center", justifyContent: "center", padding: 40 },
  loadingText: { marginTop: 10, fontSize: 16 },
  errorContainer: { alignItems: "center", justifyContent: "center", padding: 40 },
  errorText: { fontSize: 16, textAlign: "center", marginBottom: 20 },
  retryButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  emptyContainer: { alignItems: "center", justifyContent: "center", padding: 40 },
  emptyText: { fontSize: 16, textAlign: "center" },
});
