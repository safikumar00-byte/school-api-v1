import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  useWindowDimensions,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import {
  useFeeDashboardAnalytics,
  useExpenditureSummary,
  useIncomeRecords,
} from '@/hooks/useApi';
import { apiService } from '@/api/apiService';
import { PieChart } from 'react-native-chart-kit';
import * as FileSystem from 'expo-file-system'; // Assuming this is needed for image handling in inventory


// Hash color helper for PieChart slices
const getRandomColor = (key: string | number): string => {
  // Simple hash function to generate color based on key
  let hash = 0;
  const strKey = String(key);
  for (let i = 0; i < strKey.length; i++) {
    hash = strKey.charCodeAt(i) + ((hash << 5) - hash);
  }
  const color = ((hash & 0x00FFFFFF) | 0x1000000).toString(16).substring(1);
  return `#${color}`;
};

export default function IncomeDashboardScreen() {
  const { colors, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const chartConfig = useMemo(
    () => ({
      backgroundGradientFrom: colors.surface,
      backgroundGradientFromOpacity: 0,
      backgroundGradientTo: colors.surface,
      backgroundGradientToOpacity: 0,
      color: (opacity = 1) =>
        isDark ? `rgba(249, 250, 251, ${opacity})` : `rgba(17, 24, 39, ${opacity})`,
      strokeWidth: 2,
      barPercentage: 0.5,
      useShadowColorFromDataset: false,
    }),
    [colors.surface, isDark]
  );
  const router = useRouter();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [activeChart, setActiveChart] = useState<'monthly' | 'standards' | 'feeTypes'>('monthly');

  // Filter states
  const {
    selectedBranch,
    selectedAcademicYear,
    setSelectedBranch,
    setSelectedAcademicYear,
    branches,
    academicYears,
  } = useGlobalFilters();

  // Fetch data
  const analyticsParams = useMemo(() => ({
    branch: selectedBranch,
    academic_year: selectedAcademicYear,
  }), [selectedBranch, selectedAcademicYear]);

  const { data: feeAnalytics, loading: feeLoading, refetch: refetchFee } = useFeeDashboardAnalytics(analyticsParams);
  const { data: expenseSummary, loading: expenseLoading, refetch: refetchExpenses } = useExpenditureSummary(selectedBranch || 1, selectedAcademicYear || 1);
  const { data: incomeRecords, loading: incomeLoading, refetch: refetchIncome } = useIncomeRecords();

  const [recordIncomeModalVisible, setRecordIncomeModalVisible] = useState(false);
  const [isSubmittingIncome, setIsSubmittingIncome] = useState(false);
  const [newIncome, setNewIncome] = useState({
    title: '',
    category: 'Other',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
  });

  const otherIncomeTotal = useMemo(() => {
    if (!incomeRecords || !Array.isArray(incomeRecords)) return 0;
    return incomeRecords.reduce((sum: number, r: any) => sum + (parseFloat(r.amount) || 0), 0);
  }, [incomeRecords]);

  const loading = feeLoading || expenseLoading || incomeLoading;

  const handleCreateIncome = async () => {
    if (!newIncome.title || !newIncome.amount) {
      Alert.alert('Validation Error', 'Please enter title and amount.');
      return;
    }
    const amt = parseFloat(newIncome.amount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }

    try {
      setIsSubmittingIncome(true);
      await apiService.createIncomeRecord({
        title: newIncome.title,
        category: newIncome.category,
        amount: amt,
        date: newIncome.date,
        description: newIncome.description,
      });

      await Promise.all([refetchIncome(), refetchFee()]);
      setRecordIncomeModalVisible(false);
      setNewIncome({
        title: '',
        category: 'Other',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        description: '',
      });
      Alert.alert('Success', 'Income recorded successfully.');
    } catch (err: any) {
      console.error('Error creating income record:', err);
      Alert.alert('Error', err.message || 'Failed to record income.');
    } finally {
      setIsSubmittingIncome(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getGrowthColor = (percent: number) => {
    if (percent > 0) return '#10B981'; // Green for positive
    if (percent < 0) return '#EF4444'; // Red for negative
    return colors.textSecondary; // Neutral for no change
  };

  const getCollectionColor = (index: number) => {
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];
    return colors[index % colors.length];
  };

  const calculateNetProfit = () => {
    if (!feeAnalytics || !expenseSummary) return 0;
    return (feeAnalytics.total_payments + otherIncomeTotal) - expenseSummary.total;
  };

  const renderFilters = () => (
    <View style={[styles.filtersContainer, { backgroundColor: colors.surface }]}>
      <TouchableOpacity
        style={styles.filtersHeader}
        onPress={() => setFiltersVisible(!filtersVisible)}
      >
        <Text style={[styles.filtersTitle, { color: colors.textPrimary }]}>
          Filters
        </Text>
        <Text style={[styles.expandIcon, { color: colors.textSecondary }]}>
          {filtersVisible ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>

      {filtersVisible && (
        <View style={styles.filtersContent}>
          <View style={styles.filterRow}>
            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Branch</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {branches?.map((branch: any) => (
                  <TouchableOpacity
                    key={branch.id}
                    style={[
                      styles.filterChip,
                      {
                        borderColor: colors.border,
                        backgroundColor: selectedBranch === branch.id ? colors.primary : 'transparent'
                      }
                    ]}
                    onPress={() => setSelectedBranch(branch.id)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      { color: selectedBranch === branch.id ? '#FFFFFF' : colors.textPrimary }
                    ]}>
                      {branch.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Academic Year</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {academicYears?.map((year: any) => (
                  <TouchableOpacity
                    key={year.id}
                    style={[
                      styles.filterChip,
                      {
                        borderColor: colors.border,
                        backgroundColor: selectedAcademicYear === year.id ? colors.primary : 'transparent'
                      }
                    ]}
                    onPress={() => setSelectedAcademicYear(year.id)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      { color: selectedAcademicYear === year.id ? '#FFFFFF' : colors.textPrimary }
                    ]}>
                      {year.year}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </View>
      )}
    </View>
  );

  const renderSummaryCards = () => {
    if (!feeAnalytics || !expenseSummary) return null;

    const netProfit = calculateNetProfit();
    const totalIncome = (feeAnalytics.total_payments || 0) + otherIncomeTotal;
    const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    const cards = [
      {
        title: 'Total Income',
        value: formatCurrency(totalIncome),
        change: feeAnalytics.time_collections?.growth?.monthly ?? 0,
        subtitle: `Fees: ${formatCurrency(feeAnalytics.total_payments || 0)}`
      },
      {
        title: 'Other Revenue',
        value: formatCurrency(otherIncomeTotal),
        change: 0,
        subtitle: `${incomeRecords?.length || 0} miscellaneous stream(s)`
      },
      {
        title: 'Total Expenses',
        value: formatCurrency(expenseSummary.total),
        change: expenseSummary.monthly_comparison_percent,
        subtitle: 'All expenditures'
      },
      {
        title: 'Net Profit',
        value: formatCurrency(netProfit),
        change: profitMargin,
        subtitle: `${profitMargin.toFixed(1)}% net margin`
      },
      {
        title: 'Due Fees',
        value: formatCurrency(feeAnalytics.total_pending),
        change: 0,
        subtitle: 'Pending collections'
      },
    ];

    return (
      <View style={styles.summaryCardsContainer}>
        {cards.map((card, index) => (
          <View
            key={index}
            style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>
              {card.title}
            </Text>
            <Text style={[styles.cardValue, { color: colors.textPrimary }]}>
              {card.value}
            </Text>
            {card.change !== 0 && (
              <Text style={[styles.cardChange, { color: getGrowthColor(card.change) }]}>
                {card.change > 0 ? '+' : ''}{card.change.toFixed(1)}%
              </Text>
            )}
            <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
              {card.subtitle}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  const renderOtherIncomeList = () => {
    return (
      <View style={[styles.chartContainer, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 16 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={[styles.chartTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
            Miscellaneous Revenue Streams
          </Text>
          <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#10B981' }}>
            Total: {formatCurrency(otherIncomeTotal)}
          </Text>
        </View>

        {!incomeRecords || incomeRecords.length === 0 ? (
          <Text style={{ color: colors.textSecondary, fontSize: 13, fontStyle: 'italic', paddingVertical: 8 }}>
            No miscellaneous revenue recorded yet.
          </Text>
        ) : (
          incomeRecords.map((item: any) => (
            <View
              key={item.id}
              style={{
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}>
                  {item.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                  {item.category} • {item.date}
                </Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#10B981' }}>
                +{formatCurrency(parseFloat(item.amount) || 0)}
              </Text>
            </View>
          ))
        )}
      </View>
    );
  };

  const renderChartSelector = () => (
    <View style={[styles.chartSelector, { backgroundColor: colors.surface }]}>
      {[
        { key: 'monthly', label: 'Monthly Collection' },
        { key: 'standards', label: 'By Standards' },
        { key: 'feeTypes', label: 'By Fee Types' }
      ].map((option) => (
        <TouchableOpacity
          key={option.key}
          style={[
            styles.chartSelectorButton,
            {
              backgroundColor: activeChart === option.key ? colors.primary : 'transparent',
              borderColor: colors.border,
            }
          ]}
          onPress={() => setActiveChart(option.key as any)}
        >
          <Text style={[
            styles.chartSelectorText,
            { color: activeChart === option.key ? '#FFFFFF' : colors.textPrimary }
          ]}>
            {option.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderMonthlyChart = () => {
    if (!feeAnalytics?.monthly_collections || !Array.isArray(feeAnalytics.monthly_collections)) return null;

    const maxAmount = Math.max(...feeAnalytics.monthly_collections.map((item: any) => Math.max(item.collected, item.expected)));

    return (
      <View style={[styles.chartContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>
          Monthly Fee Collection (Expected vs Collected)
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.barChart}>
            {feeAnalytics.monthly_collections.slice(-6).map((item: any, index: number) => {
              const expectedHeight = (item.expected / maxAmount) * 150;
              const collectedHeight = (item.collected / maxAmount) * 150;

              return (
                <View key={index} style={styles.barContainer}>
                  <View style={styles.barWrapper}>
                    <View
                      style={[
                        styles.bar,
                        styles.expectedBar,
                        {
                          height: expectedHeight,
                          backgroundColor: colors.border,
                        }
                      ]}
                    />
                    <View
                      style={[
                        styles.bar,
                        styles.collectedBar,
                        {
                          height: collectedHeight,
                          backgroundColor: colors.primary,
                        }
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, { color: colors.textSecondary }]}>
                    {item.month}
                  </Text>
                  <Text style={[styles.barValue, { color: colors.textPrimary }]}>
                    {formatCurrency(item.collected)}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.chartLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: colors.primary }]} />
            <Text style={[styles.legendText, { color: colors.textPrimary }]}>Collected</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: colors.border }]} />
            <Text style={[styles.legendText, { color: colors.textPrimary }]}>Expected</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderStandardsChart = () => {
    if (!feeAnalytics?.standard_collections || !Array.isArray(feeAnalytics.standard_collections)) return null;

    const validStandards = feeAnalytics.standard_collections.filter((item: any) => item && item.expected > 0);
    if (validStandards.length === 0) return null;
    const maxAmount = Math.max(...validStandards.map((item: any) => item.expected), 1);

    return (
      <View style={[styles.chartContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>
          Fee Collection by Standards
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.barChart}>
            {validStandards.slice(0, 8).map((item: any, index: number) => {
              const expectedHeight = (item.expected / maxAmount) * 150;
              const collectedHeight = (item.collected / maxAmount) * 150;
              const collectionRate = item.expected > 0 ? (item.collected / item.expected) * 100 : 0;

              return (
                <View key={index} style={styles.barContainer}>
                  <View style={styles.barWrapper}>
                    <View
                      style={[
                        styles.bar,
                        styles.expectedBar,
                        {
                          height: expectedHeight,
                          backgroundColor: colors.border,
                        }
                      ]}
                    />
                    <View
                      style={[
                        styles.bar,
                        styles.collectedBar,
                        {
                          height: collectedHeight,
                          backgroundColor: getCollectionColor(index),
                        }
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, { color: colors.textSecondary }]} numberOfLines={2}>
                    {item.standard}
                  </Text>
                  <Text style={[styles.barValue, { color: colors.textPrimary }]}>
                    {collectionRate.toFixed(0)}%
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderFeeTypesChart = () => {
    if (!feeAnalytics?.fee_type_analytics || !Array.isArray(feeAnalytics.fee_type_analytics)) return null;

    const topFeeTypes = feeAnalytics.fee_type_analytics
      .filter((item: any) => item && item.expected > 0)
      .sort((a: any, b: any) => b.expected - a.expected)
      .slice(0, 6);

    return (
      <View style={[styles.chartContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>
          Fee Overview by Type
        </Text>

        <View style={styles.feeTypesList}>
          {topFeeTypes.map((item: any, index: number) => {
            const collectionRate = item.expected > 0 ? (item.collected / item.expected) * 100 : 0;
            const isOverCollected = item.collected > item.expected;

            return (
              <View key={index} style={styles.feeTypeItem}>
                <View style={styles.feeTypeHeader}>
                  <Text style={[styles.feeTypeName, { color: colors.textPrimary }]}>
                    {item.fee_type_name}
                  </Text>
                  <Text style={[
                    styles.feeTypeRate,
                    { color: isOverCollected ? '#10B981' : collectionRate > 75 ? '#F59E0B' : '#EF4444' }
                  ]}>
                    {collectionRate.toFixed(0)}%
                  </Text>
                </View>

                <View style={styles.feeTypeProgress}>
                  <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(collectionRate, 100)}%`,
                          backgroundColor: isOverCollected ? '#10B981' : colors.primary,
                        }
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.feeTypeAmounts}>
                  <Text style={[styles.feeTypeAmount, { color: colors.textSecondary }]}>
                    Collected: {formatCurrency(item.collected)}
                  </Text>
                  <Text style={[styles.feeTypeAmount, { color: colors.textSecondary }]}>
                    Expected: {formatCurrency(item.expected)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const renderTimeBasedSummary = () => {
    if (!feeAnalytics?.time_collections?.growth) return null;

    const timeData = feeAnalytics.time_collections;

    return (
      <View style={[styles.chartContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>
          Time-based Collection Summary
        </Text>

        <View style={styles.timeGrid}>
          <View style={styles.timeCard}>
            <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>Today</Text>
            <Text style={[styles.timeValue, { color: colors.textPrimary }]}>
              {formatCurrency(timeData.today.collected)}
            </Text>
            <Text style={[styles.timeGrowth, { color: getGrowthColor(timeData.growth.daily) }]}>
              {timeData.growth.daily > 0 ? '+' : ''}{timeData.growth.daily}%
            </Text>
          </View>

          <View style={styles.timeCard}>
            <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>This Week</Text>
            <Text style={[styles.timeValue, { color: colors.textPrimary }]}>
              {formatCurrency(timeData.this_week.collected)}
            </Text>
            <Text style={[styles.timeGrowth, { color: getGrowthColor(timeData.growth.weekly) }]}>
              {timeData.growth.weekly > 0 ? '+' : ''}{timeData.growth.weekly}%
            </Text>
          </View>

          <View style={styles.timeCard}>
            <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>This Month</Text>
            <Text style={[styles.timeValue, { color: colors.textPrimary }]}>
              {formatCurrency(timeData.this_month.collected)}
            </Text>
            <Text style={[styles.timeGrowth, { color: getGrowthColor(timeData.growth.monthly) }]}>
              {timeData.growth.monthly > 0 ? '+' : ''}{timeData.growth.monthly}%
            </Text>
          </View>

          <View style={styles.timeCard}>
            <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>This Year</Text>
            <Text style={[styles.timeValue, { color: colors.textPrimary }]}>
              {formatCurrency(timeData.this_year.collected)}
            </Text>
            <Text style={[styles.timeSubtext, { color: colors.textSecondary }]}>
              of {formatCurrency(timeData.this_year.expected)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  // New function to render Pie Chart (corrected version)
  const renderPieChart = (data: any[], title: string) => {
    if (!data || data.length === 0) {
      return (
        <View style={styles.emptyChart}>
          <Text style={[styles.emptyChartText, { color: colors.textSecondary }]}>
            No data available for {title}
          </Text>
        </View>
      );
    }

    const chartData = data.map((item, index) => {
      const value = item.collected || item.total || item.value || item.amount || 0;
      const name = item.name || item.category || `Item ${index + 1}`;

      return {
        name: name,
        population: Math.max(value, 0), // Ensure non-negative values
        color: getRandomColor(name),
        legendFontColor: colors.textPrimary,
        legendFontSize: 12,
      };
    }).filter(item => item.population > 0); // Filter out zero values

    if (chartData.length === 0) {
      return (
        <View style={styles.emptyChart}>
          <Text style={[styles.emptyChartText, { color: colors.textSecondary }]}>
            No data available for {title}
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.chartWrapper}>
        <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>{title}</Text>
        <View style={styles.chartContainer}>
          <PieChart
            data={chartData}
            width={Math.min(screenWidth - 64, 520)}
            height={200}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="0"
            center={[10, 10]}
            absolute
          />
        </View>
        {/* Legend */}
        <View style={styles.legendContainer}>
          {chartData.map((item, index) => (
            <View key={index} style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: item.color }]} />
              <Text style={[styles.legendText, { color: colors.textPrimary }]}>
                {item.name}: {formatCurrency(item.population)}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (loading && !feeAnalytics) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <TopBar
          title="Income Dashboard"
          showBack={true}
          fallbackUrl="/finance/expenses-dashboard"
          onMenuPress={() => setDrawerVisible(true)}
          onNotificationsPress={() => router.push('/(tabs)/notifications')}
          onSettingsPress={() => router.push('/(tabs)/settings')}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading income data...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="💵 Income Dashboard"
        showBack={true}
        fallbackUrl="/finance/expenses-dashboard"
        onMenuPress={() => setDrawerVisible(true)}
        onNotificationsPress={() => router.push('/(tabs)/notifications')}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {renderFilters()}

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              refetchFee();
              refetchExpenses();
              refetchIncome();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginTop: 12, marginBottom: 8 }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary }}>Revenue Overview</Text>
          <TouchableOpacity
            style={{ backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 }}
            onPress={() => setRecordIncomeModalVisible(true)}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 }}>+ Record Income</Text>
          </TouchableOpacity>
        </View>

        {renderSummaryCards()}
        {renderOtherIncomeList()}
        {renderTimeBasedSummary()}
        {renderChartSelector()}
        {activeChart === 'monthly' && renderMonthlyChart()}
        {activeChart === 'standards' && renderStandardsChart()}
        {activeChart === 'feeTypes' && renderFeeTypesChart()}
      </ScrollView>

      {/* Record Income Modal */}
      <Modal
        visible={recordIncomeModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => !isSubmittingIncome && setRecordIncomeModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Record Revenue / Income</Text>
              <TouchableOpacity
                disabled={isSubmittingIncome}
                onPress={() => setRecordIncomeModalVisible(false)}
              >
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textPrimary }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ padding: 16 }}>
              <Text style={[styles.modalInputLabel, { color: colors.textPrimary }]}>Revenue Title *</Text>
              <TextInput
                style={[styles.modalTextInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="e.g. Science Fair Registration, Cafeteria Lease"
                placeholderTextColor={colors.textSecondary}
                value={newIncome.title}
                editable={!isSubmittingIncome}
                onChangeText={(text) => setNewIncome(prev => ({ ...prev, title: text }))}
              />

              <Text style={[styles.modalInputLabel, { color: colors.textPrimary }]}>Amount (₹) *</Text>
              <TextInput
                style={[styles.modalTextInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="0.00"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={newIncome.amount}
                editable={!isSubmittingIncome}
                onChangeText={(text) => setNewIncome(prev => ({ ...prev, amount: text }))}
              />

              <Text style={[styles.modalInputLabel, { color: colors.textPrimary }]}>Category</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {['Donation', 'Sponsorship', 'Uniforms', 'Books', 'Events', 'Other'].map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: newIncome.category === cat ? colors.primary : colors.border,
                      backgroundColor: newIncome.category === cat ? colors.primary : 'transparent',
                    }}
                    onPress={() => setNewIncome(prev => ({ ...prev, category: cat }))}
                  >
                    <Text style={{ fontSize: 12, color: newIncome.category === cat ? '#FFFFFF' : colors.textPrimary, fontWeight: '500' }}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.modalInputLabel, { color: colors.textPrimary }]}>Date</Text>
              <TextInput
                style={[styles.modalTextInput, { borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textSecondary}
                value={newIncome.date}
                editable={!isSubmittingIncome}
                onChangeText={(text) => setNewIncome(prev => ({ ...prev, date: text }))}
              />

              <Text style={[styles.modalInputLabel, { color: colors.textPrimary }]}>Description (Optional)</Text>
              <TextInput
                style={[styles.modalTextInput, { height: 70, textAlignVertical: 'top', borderColor: colors.border, color: colors.textPrimary, backgroundColor: colors.background }]}
                placeholder="Additional notes..."
                placeholderTextColor={colors.textSecondary}
                multiline
                value={newIncome.description}
                editable={!isSubmittingIncome}
                onChangeText={(text) => setNewIncome(prev => ({ ...prev, description: text }))}
              />

              <TouchableOpacity
                style={{
                  backgroundColor: colors.primary,
                  paddingVertical: 14,
                  borderRadius: 8,
                  alignItems: 'center',
                  marginTop: 10,
                  marginBottom: 20,
                  opacity: isSubmittingIncome ? 0.7 : 1,
                }}
                disabled={isSubmittingIncome}
                onPress={handleCreateIncome}
              >
                {isSubmittingIncome ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>Record Income</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  filtersContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  filtersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  filtersTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  expandIcon: {
    fontSize: 12,
  },
  filtersContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  filterRow: {
    gap: 12,
  },
  filterGroup: {
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 16,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    marginTop: 16,
  },
  summaryCardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  summaryCard: {
    width: '48%',
    minWidth: 145,
    flexGrow: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardChange: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 10,
  },
  chartSelector: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 8,
    borderRadius: 12,
    gap: 8,
  },
  chartSelectorButton: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
  },
  chartSelectorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chartContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 200,
    paddingHorizontal: 8,
    gap: 8,
  },
  barContainer: {
    alignItems: 'center',
    minWidth: 60,
  },
  barWrapper: {
    height: 150,
    justifyContent: 'flex-end',
    marginBottom: 8,
    position: 'relative',
  },
  bar: {
    width: 25,
    borderRadius: 4,
    position: 'absolute',
    bottom: 0,
  },
  expectedBar: {
    opacity: 0.3,
  },
  collectedBar: {
    zIndex: 1,
  },
  barLabel: {
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 4,
    width: 50,
  },
  barValue: {
    fontSize: 10,
    textAlign: 'center',
    fontWeight: '600',
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
  },
  feeTypesList: {
    gap: 16,
  },
  feeTypeItem: {
    gap: 8,
  },
  feeTypeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feeTypeName: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  feeTypeRate: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  feeTypeProgress: {
    height: 8,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  feeTypeAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  feeTypeAmount: {
    fontSize: 12,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  timeCard: {
    width: '47%',
    minWidth: 140,
    flexGrow: 1,
    alignItems: 'center',
    padding: 12,
  },
  timeLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  timeGrowth: {
    fontSize: 12,
    fontWeight: '600',
  },
  timeSubtext: {
    fontSize: 10,
  },
  // Styles for Pie Chart
  emptyChart: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 200,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB', // Example border color
  },
  emptyChartText: {
    fontSize: 14,
    textAlign: 'center',
  },
  chartWrapper: {
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  // chartTitle is already defined above
  // chartContainer is already defined above
  legendContainer: {
    paddingHorizontal: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '85%',
    borderRadius: 12,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalInputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  modalTextInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
});