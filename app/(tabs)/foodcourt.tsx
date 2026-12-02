import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useFoodCourtMenu, useFoodCourtOrders } from '@/hooks/useApi';
import { apiService } from '@/api/apiService';

interface CartEntry {
  item: any;
  quantity: number;
}

export default function FoodCourtScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'menu' | 'orders'>('menu');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('Snacks');

  const canManage = Boolean(user?.is_staff || user?.is_superuser);

  const { data: menuData, loading: menuLoading, error: menuError, refetch: refetchMenu } = useFoodCourtMenu();
  const { data: orders, loading: ordersLoading, error: ordersError, refetch: refetchOrders } = useFoodCourtOrders();

  const categories = useMemo(() => {
    const base = Array.isArray(menuData.categories) ? menuData.categories : [];
    return base.includes('All') ? base : ['All', ...base];
  }, [menuData.categories]);

  const filteredMenu = useMemo(() => {
    return (menuData.menu || []).filter((item: any) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [menuData.menu, selectedCategory, searchQuery]);

  const cartTotal = useMemo(
    () => cart.reduce((sum, entry) => sum + Number(entry.item.price || 0) * entry.quantity, 0),
    [cart]
  );

  const addToCart = (item: any) => {
    if (item.available === false) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        return prev.map((c) => (c.item.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const updateCartQty = (itemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.item.id === itemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || placingOrder) return;
    setPlacingOrder(true);
    try {
      await apiService.createFoodCourtOrder({
        items: cart.map((c) => ({
          id: c.item.id,
          name: c.item.name,
          price: c.item.price,
          quantity: c.quantity,
        })),
        total: cartTotal,
        payment_method: 'wallet',
        branch: user?.branch?.id || 1,
      });
      setCart([]);
      setActiveTab('orders');
      await refetchOrders();
    } catch (err: any) {
      Alert.alert('Order Failed', err?.response?.data?.detail || 'Could not place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleAdvanceOrderStatus = async (order: any) => {
    const nextStatus = order.status === 'Preparing' ? 'Ready' : 'Delivered';
    try {
      await apiService.updateFoodCourtOrder(order.id, { status: nextStatus });
      await refetchOrders();
    } catch {
      Alert.alert('Error', 'Unable to update order status');
    }
  };

  const handleAddMenuItem = async () => {
    const price = Number(newPrice);
    if (!newName.trim() || isNaN(price) || price <= 0) {
      Alert.alert('Validation Error', 'Enter a valid item name and positive price.');
      return;
    }
    try {
      await apiService.addFoodCourtMenuItem({
        name: newName.trim(),
        price,
        category: newCategory.trim() || 'Snacks',
      });
      setNewName('');
      setNewPrice('');
      setAddModalVisible(false);
      await refetchMenu();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail || 'Unable to add menu item');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Campus Food Court"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />
      <SideDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      {/* Tabs */}
      <View style={[styles.tabsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {(['menu', 'orders'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[
              styles.tabItem,
              activeTab === tab && { borderBottomWidth: 2, borderBottomColor: colors.primary },
            ]}
          >
            <Text style={{ color: activeTab === tab ? colors.primary : colors.textSecondary, fontWeight: '600' }}>
              {tab === 'menu' ? `Menu (${menuData.menu.length})` : `Orders (${orders.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'menu' ? (
        <>
          <View style={[styles.filterBar, { backgroundColor: colors.surface }]}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TextInput
                style={[styles.searchInput, { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Search food items..."
                placeholderTextColor={colors.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {canManage && (
                <TouchableOpacity
                  onPress={() => setAddModalVisible(true)}
                  style={[styles.smallBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 12 }}>+ Add Item</Text>
                </TouchableOpacity>
              )}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: selectedCategory === cat ? colors.primary : colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: selectedCategory === cat ? '#FFFFFF' : colors.textPrimary, fontSize: 12, fontWeight: '600' }}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          <ScrollView
            style={styles.content}
            refreshControl={<RefreshControl refreshing={menuLoading} onRefresh={refetchMenu} colors={[colors.primary]} />}
          >
            {menuLoading && filteredMenu.length === 0 ? (
              <View style={styles.centerBox}><ActivityIndicator size="large" color={colors.primary} /></View>
            ) : menuError ? (
              <View style={styles.centerBox}><Text style={{ color: '#EF4444' }}>{menuError}</Text></View>
            ) : filteredMenu.length === 0 ? (
              <View style={styles.centerBox}><Text style={{ color: colors.textSecondary }}>No menu items found</Text></View>
            ) : (
              filteredMenu.map((item: any) => {
                const inCart = cart.find((c) => c.item.id === item.id);
                return (
                  <View
                    key={item.id}
                    style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                          {item.image || '🍽️'} {item.name}
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                          {item.category} • {item.calories || 250} kcal • ⭐ {item.rating || 4.5}
                        </Text>
                      </View>
                      <Text style={[styles.priceText, { color: colors.primary }]}>₹{item.price}</Text>
                    </View>
                    <View style={[styles.rowBetween, { marginTop: 10 }]}>
                      <Text style={{ fontSize: 12, color: (item.is_available !== false && item.available !== false) ? '#10B981' : '#EF4444' }}>
                        {(item.is_available !== false && item.available !== false) ? 'In Stock' : 'Sold Out'}
                      </Text>
                      {inCart ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <TouchableOpacity
                            onPress={() => updateCartQty(item.id, -1)}
                            style={[styles.qtyBtn, { borderColor: colors.border }]}
                          >
                            <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>-</Text>
                          </TouchableOpacity>
                          <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{inCart.quantity}</Text>
                          <TouchableOpacity
                            onPress={() => updateCartQty(item.id, 1)}
                            style={[styles.qtyBtn, { borderColor: colors.border }]}
                          >
                            <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>+</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          disabled={item.is_available === false || item.available === false}
                          onPress={() => addToCart(item)}
                          style={[
                            styles.smallBtn,
                            { backgroundColor: (item.is_available !== false && item.available !== false) ? colors.primary : colors.border },
                          ]}
                        >
                          <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 12 }}>Add to Tray</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          {cart.length > 0 && (
            <View style={[styles.checkoutBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
              <View>
                <Text style={{ color: colors.textPrimary, fontWeight: 'bold', fontSize: 15 }}>
                  {cart.reduce((s, c) => s + c.quantity, 0)} items • ₹{cartTotal}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Pay via Campus Wallet</Text>
              </View>
              <TouchableOpacity
                disabled={placingOrder}
                onPress={handleCheckout}
                style={[styles.smallBtn, { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 12 }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>
                  {placingOrder ? 'Placing...' : 'Place Order'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      ) : (
        <ScrollView
          style={styles.content}
          refreshControl={<RefreshControl refreshing={ordersLoading} onRefresh={refetchOrders} colors={[colors.primary]} />}
        >
          {ordersLoading && orders.length === 0 ? (
            <View style={styles.centerBox}><ActivityIndicator size="large" color={colors.primary} /></View>
          ) : ordersError ? (
            <View style={styles.centerBox}><Text style={{ color: '#EF4444' }}>{ordersError}</Text></View>
          ) : orders.length === 0 ? (
            <View style={styles.centerBox}><Text style={{ color: colors.textSecondary }}>No food court orders yet</Text></View>
          ) : (
            orders.map((order: any) => (
              <View
                key={order.id}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>Order #{order.id}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          order.status === 'Delivered'
                            ? '#10B98120'
                            : order.status === 'Ready'
                              ? '#2196F320'
                              : '#FF980020',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color:
                          order.status === 'Delivered'
                            ? '#10B981'
                            : order.status === 'Ready'
                              ? '#2196F3'
                              : '#E65100',
                      }}
                    >
                      {order.status}
                    </Text>
                  </View>
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 6 }}>
                  {Array.isArray(order.items)
                    ? order.items.map((it: any) => `${it.name} x${it.quantity || it.qty || 1}`).join(', ')
                    : 'Cafeteria order'}
                </Text>
                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>Total: ₹{order.total}</Text>
                  {canManage && order.status !== 'Delivered' && (
                    <TouchableOpacity
                      onPress={() => handleAdvanceOrderStatus(order)}
                      style={[styles.smallBtn, { backgroundColor: colors.primary }]}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                        {order.status === 'Preparing' ? 'Mark Ready' : 'Mark Delivered'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={addModalVisible} transparent animationType="slide" onRequestClose={() => setAddModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.itemTitle, { color: colors.textPrimary, marginBottom: 12 }]}>Add Menu Item</Text>
            <TextInput
              style={[styles.searchInput, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Item Name"
              placeholderTextColor={colors.textSecondary}
              value={newName}
              onChangeText={setNewName}
            />
            <TextInput
              style={[styles.searchInput, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Price (₹)"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
              value={newPrice}
              onChangeText={setNewPrice}
            />
            <TextInput
              style={[styles.searchInput, { marginBottom: 16, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Category (Snacks, Meals, Beverages...)"
              placeholderTextColor={colors.textSecondary}
              value={newCategory}
              onChangeText={setNewCategory}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => setAddModalVisible(false)}
                style={[styles.smallBtn, { flex: 1, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }]}
              >
                <Text style={{ color: colors.textPrimary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAddMenuItem}
                style={[styles.smallBtn, { flex: 1, backgroundColor: colors.primary, alignItems: 'center' }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Save Item</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabsRow: { flexDirection: 'row', borderBottomWidth: 1 },
  tabItem: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  filterBar: { padding: 14 },
  searchInput: { height: 42, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 14 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  content: { flex: 1, padding: 16 },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: 16, fontWeight: 'bold' },
  priceText: { fontSize: 16, fontWeight: 'bold' },
  smallBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  qtyBtn: { width: 28, height: 28, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  checkoutBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderTopWidth: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  centerBox: { paddingVertical: 48, alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 16, padding: 20 },
});
