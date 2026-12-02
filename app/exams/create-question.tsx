import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { TopBar } from '@/components/TopBar';
import { SideDrawer } from '@/components/SideDrawer';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuestions } from '@/hooks/useApi';
import { useGlobalFilters } from '@/contexts/GlobalFiltersContext';
import { apiService } from '@/api/apiService';
import { EmptyState } from '@/components/EmptyState';

interface Question {
  id: string;
  type: 'mcq' | 'subjective' | 'true-false';
  subject: string;
  chapter: string;
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  options?: string[];
  correctAnswer: string;
  marks: number;
  createdBy: string;
  createdAt: string;
}

const SUBJECT_OPTIONS = ['Mathematics', 'Physics', 'Chemistry', 'English Literature', 'Computer Science'];

export default function CreateQuestionScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { selectedBranch } = useGlobalFilters();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'create' | 'bank'>('create');
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterType, setFilterType] = useState<string>('All');
  const [isSaving, setIsSaving] = useState(false);

  const [newQuestion, setNewQuestion] = useState({
    type: 'mcq' as 'mcq' | 'subjective' | 'true-false',
    subject: 'Mathematics',
    chapter: '',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard',
    question: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    marks: '2',
  });

  const qParams = useMemo(() => ({ branch: selectedBranch }), [selectedBranch]);
  const { data: questions, loading, refetch } = useQuestions(qParams);

  const handleAddOption = () => {
    if (newQuestion.options.length < 6) {
      setNewQuestion({ ...newQuestion, options: [...newQuestion.options, ''] });
    }
  };

  const handleRemoveOption = (index: number) => {
    if (newQuestion.options.length > 2) {
      const removed = newQuestion.options[index];
      const updatedOptions = newQuestion.options.filter((_, i) => i !== index);
      setNewQuestion({
        ...newQuestion,
        options: updatedOptions,
        correctAnswer: newQuestion.correctAnswer === removed ? '' : newQuestion.correctAnswer,
      });
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const prevVal = newQuestion.options[index];
    const updatedOptions = [...newQuestion.options];
    updatedOptions[index] = value;
    setNewQuestion({
      ...newQuestion,
      options: updatedOptions,
      correctAnswer: newQuestion.correctAnswer === prevVal ? value : newQuestion.correctAnswer,
    });
  };

  const handleSaveQuestion = async () => {
    if (!newQuestion.question.trim()) {
      Alert.alert('Validation Error', 'Please enter question text.');
      return;
    }

    const parsedMarks = parseFloat(newQuestion.marks);
    if (isNaN(parsedMarks) || parsedMarks <= 0) {
      Alert.alert('Validation Error', 'Marks must be greater than zero.');
      return;
    }

    if (newQuestion.type === 'mcq') {
      const nonEmpty = newQuestion.options.map((o) => o.trim()).filter(Boolean);
      if (nonEmpty.length < 2) {
        Alert.alert('Validation Error', 'MCQ questions require at least 2 non-empty options.');
        return;
      }
      if (!newQuestion.correctAnswer.trim() || !nonEmpty.includes(newQuestion.correctAnswer.trim())) {
        Alert.alert('Validation Error', 'Please mark a valid non-empty option as the correct answer (✓).');
        return;
      }
    } else if (!newQuestion.correctAnswer.trim()) {
      Alert.alert('Validation Error', newQuestion.type === 'true-false' ? 'Please choose True or False.' : 'Please enter a model answer.');
      return;
    }

    try {
      setIsSaving(true);
      await apiService.createQuestion({
        ...newQuestion,
        marks: parsedMarks,
        branch: selectedBranch || 1,
      });

      await refetch();
      setNewQuestion({
        type: 'mcq',
        subject: newQuestion.subject,
        chapter: '',
        difficulty: 'medium',
        question: '',
        options: ['', '', '', ''],
        correctAnswer: '',
        marks: '2',
      });
      setActiveTab('bank');
      Alert.alert('Success', 'Question saved to Question Bank.');
    } catch (err: any) {
      Alert.alert('Save Failed', err.response?.data?.detail || err.message || 'Could not save question.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    Alert.alert('Delete Question', 'Remove this question from bank?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiService.deleteQuestion(id);
            await refetch();
          } catch (err) {
            Alert.alert('Error', 'Failed to delete question.');
          }
        },
      },
    ]);
  };

  const filteredQuestions = useMemo(() => {
    return questions.filter((q: Question) => {
      const matchSub = filterSubject === 'All' || q.subject === filterSubject;
      const matchType = filterType === 'All' || q.type === filterType;
      return matchSub && matchType;
    });
  }, [questions, filterSubject, filterType]);

  const renderQuestionItem = ({ item }: { item: Question }) => (
    <View style={[styles.questionItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.questionHeader}>
        <View style={[styles.typeBadge, {
          backgroundColor: item.type === 'mcq' ? '#2196F3' : item.type === 'subjective' ? '#FF9800' : '#4CAF50'
        }]}>
          <Text style={styles.typeText}>
            {item.type === 'mcq' ? 'MCQ' : item.type === 'subjective' ? 'SUB' : 'T/F'}
          </Text>
        </View>
        <View style={[styles.difficultyBadge, {
          backgroundColor: item.difficulty === 'easy' ? '#10B981' : item.difficulty === 'medium' ? '#F59E0B' : '#EF4444'
        }]}>
          <Text style={styles.difficultyText}>{item.difficulty.toUpperCase()}</Text>
        </View>
        <Text style={[styles.marks, { color: colors.primary }]}>{item.marks} marks</Text>
        <TouchableOpacity onPress={() => handleDeleteQuestion(item.id)}>
          <Text style={{ color: '#EF4444', fontWeight: 'bold', marginLeft: 8 }}>🗑️</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.questionText, { color: colors.textPrimary }]}>{item.question}</Text>

      {item.options && (
        <View style={styles.optionsContainer}>
          {item.options.map((option, index) => (
            <Text key={index} style={[
              styles.optionText,
              { color: option === item.correctAnswer ? '#10B981' : colors.textSecondary, fontWeight: option === item.correctAnswer ? 'bold' : 'normal' }
            ]}>
              {String.fromCharCode(65 + index)}. {option} {option === item.correctAnswer ? '✓' : ''}
            </Text>
          ))}
        </View>
      )}

      {item.type === 'subjective' && (
        <Text style={{ fontSize: 12, color: '#10B981', marginBottom: 8 }}>
          Model Answer: {item.correctAnswer}
        </Text>
      )}

      <View style={styles.questionFooter}>
        <Text style={[styles.subjectInfo, { color: colors.textSecondary }]}>
          {item.subject} • {item.chapter || 'General'}
        </Text>
        <Text style={[styles.createdInfo, { color: colors.textSecondary }]}>
          By {item.createdBy} • {item.createdAt}
        </Text>
      </View>
    </View>
  );

  const renderCreateContent = () => (
    <ScrollView style={styles.content}>
      <View style={[styles.formContainer, { backgroundColor: colors.surface }]}>
        <Text style={[styles.formTitle, { color: colors.textPrimary }]}>Create New Question</Text>

        {/* Question Type */}
        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Question Type</Text>
          <View style={styles.typeButtons}>
            {['mcq', 'subjective', 'true-false'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeButton,
                  newQuestion.type === type && { backgroundColor: colors.primary, borderColor: colors.primary }
                ]}
                onPress={() => setNewQuestion({
                  ...newQuestion,
                  type: type as any,
                  correctAnswer: type === 'true-false' ? 'True' : '',
                })}
              >
                <Text style={[styles.typeButtonText, { color: newQuestion.type === type ? '#FFFFFF' : colors.textPrimary }]}>
                  {type === 'mcq' ? 'MCQ' : type === 'subjective' ? 'Subjective' : 'True/False'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Subject Selector */}
        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Subject</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {SUBJECT_OPTIONS.map((subj) => (
              <TouchableOpacity
                key={subj}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: newQuestion.subject === subj ? colors.primary : colors.border,
                  backgroundColor: newQuestion.subject === subj ? colors.primary : colors.background,
                  marginRight: 8,
                }}
                onPress={() => setNewQuestion({ ...newQuestion, subject: subj })}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: newQuestion.subject === subj ? '#FFF' : colors.textPrimary }}>
                  {subj}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.rowFields}>
          <View style={[styles.formField, { flex: 1, marginRight: 8 }]}>
            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Chapter</Text>
            <TextInput
              style={[styles.textInput, { borderColor: colors.border, color: colors.textPrimary }]}
              value={newQuestion.chapter}
              onChangeText={(text) => setNewQuestion({ ...newQuestion, chapter: text })}
              placeholder="e.g. Calculus"
              placeholderTextColor={colors.textSecondary}
            />
          </View>
          <View style={[styles.formField, { flex: 1, marginLeft: 8 }]}>
            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Marks *</Text>
            <TextInput
              style={[styles.textInput, { borderColor: colors.border, color: colors.textPrimary }]}
              value={newQuestion.marks}
              onChangeText={(text) => setNewQuestion({ ...newQuestion, marks: text })}
              keyboardType="numeric"
              placeholder="2"
              placeholderTextColor={colors.textSecondary}
            />
          </View>
        </View>

        {/* Difficulty */}
        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Difficulty</Text>
          <View style={styles.difficultyButtons}>
            {['easy', 'medium', 'hard'].map((difficulty) => (
              <TouchableOpacity
                key={difficulty}
                style={[
                  styles.difficultyButton,
                  newQuestion.difficulty === difficulty && { backgroundColor: colors.primary, borderColor: colors.primary }
                ]}
                onPress={() => setNewQuestion({ ...newQuestion, difficulty: difficulty as any })}
              >
                <Text style={[styles.difficultyButtonText, { color: newQuestion.difficulty === difficulty ? '#FFFFFF' : colors.textPrimary }]}>
                  {difficulty.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Question */}
        <View style={styles.formField}>
          <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Question Text *</Text>
          <TextInput
            style={[styles.textArea, { borderColor: colors.border, color: colors.textPrimary }]}
            value={newQuestion.question}
            onChangeText={(text) => setNewQuestion({ ...newQuestion, question: text })}
            placeholder="Enter your question here..."
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Options for MCQ */}
        {newQuestion.type === 'mcq' && (
          <View style={styles.formField}>
            <View style={styles.optionsHeader}>
              <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Options (tap ✓ to mark correct) *</Text>
              <TouchableOpacity onPress={handleAddOption}>
                <Text style={[styles.addOptionButton, { color: colors.primary }]}>+ Add Option</Text>
              </TouchableOpacity>
            </View>
            {newQuestion.options.map((option, index) => (
              <View key={index} style={styles.optionRow}>
                <TextInput
                  style={[styles.optionInput, { borderColor: colors.border, color: colors.textPrimary }]}
                  value={option}
                  onChangeText={(text) => handleOptionChange(index, text)}
                  placeholder={`Option ${String.fromCharCode(65 + index)}`}
                  placeholderTextColor={colors.textSecondary}
                />
                <TouchableOpacity
                  style={[
                    styles.correctButton,
                    Boolean(option.trim()) && newQuestion.correctAnswer === option && { backgroundColor: '#10B981', borderColor: '#10B981' }
                  ]}
                  onPress={() => {
                    if (!option.trim()) return;
                    setNewQuestion({ ...newQuestion, correctAnswer: option });
                  }}
                >
                  <Text style={[styles.correctButtonText, { color: Boolean(option.trim()) && newQuestion.correctAnswer === option ? '#FFFFFF' : colors.textSecondary }]}>
                    ✓
                  </Text>
                </TouchableOpacity>
                {newQuestion.options.length > 2 && (
                  <TouchableOpacity onPress={() => handleRemoveOption(index)}>
                    <Text style={[styles.removeButton, { color: '#EF4444' }]}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {/* True / False Answer */}
        {newQuestion.type === 'true-false' && (
          <View style={styles.formField}>
            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Correct Answer *</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {['True', 'False'].map((val) => (
                <TouchableOpacity
                  key={val}
                  style={[
                    styles.typeButton,
                    newQuestion.correctAnswer === val && { backgroundColor: '#10B981', borderColor: '#10B981' },
                  ]}
                  onPress={() => setNewQuestion({ ...newQuestion, correctAnswer: val })}
                >
                  <Text style={{ fontWeight: 'bold', color: newQuestion.correctAnswer === val ? '#FFF' : colors.textPrimary }}>
                    {val}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Model Answer for Subjective */}
        {newQuestion.type === 'subjective' && (
          <View style={styles.formField}>
            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Model Answer *</Text>
            <TextInput
              style={[styles.textArea, { borderColor: colors.border, color: colors.textPrimary }]}
              value={newQuestion.correctAnswer}
              onChangeText={(text) => setNewQuestion({ ...newQuestion, correctAnswer: text })}
              placeholder="Enter model answer or grading rubric..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={3}
            />
          </View>
        )}

        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: colors.primary }, isSaving && { opacity: 0.7 }]}
          disabled={isSaving}
          onPress={handleSaveQuestion}
        >
          {isSaving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveButtonText}>Save Question</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderBankContent = () => (
    <View style={styles.content}>
      <View style={{ padding: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {['All', ...SUBJECT_OPTIONS].map((sub) => (
            <TouchableOpacity
              key={sub}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: filterSubject === sub ? colors.primary : colors.border,
                backgroundColor: filterSubject === sub ? colors.primary : 'transparent',
                marginRight: 8,
              }}
              onPress={() => setFilterSubject(sub)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: filterSubject === sub ? '#FFF' : colors.textPrimary }}>{sub}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'All', label: 'All Types' },
            { key: 'mcq', label: 'MCQ' },
            { key: 'subjective', label: 'Subjective' },
            { key: 'true-false', label: 'True/False' },
          ].map((t) => (
            <TouchableOpacity
              key={t.key}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: filterType === t.key ? colors.primary : colors.border,
                backgroundColor: filterType === t.key ? colors.primary : 'transparent',
                marginRight: 8,
              }}
              onPress={() => setFilterType(t.key)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: filterType === t.key ? '#FFF' : colors.textPrimary }}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && questions.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredQuestions}
          renderItem={renderQuestionItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.questionsList}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} colors={[colors.primary]} />}
          ListEmptyComponent={
            <EmptyState
              icon="❓"
              title="No Questions Found"
              description="No questions match the selected filters."
              actionText="Reset Filters"
              onAction={() => {
                setFilterSubject('All');
                setFilterType('All');
              }}
            />
          }
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar
        title="Question Bank"
        showBack={true}
        fallbackUrl="/exams/schedule-exam"
        onMenuPress={() => setDrawerVisible(true)}
        onSettingsPress={() => router.push('/(tabs)/settings')}
      />

      <SideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <View style={[styles.tabContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'create' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          onPress={() => setActiveTab('create')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'create' ? colors.primary : colors.textSecondary }]}>
            Create Question
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'bank' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          onPress={() => setActiveTab('bank')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'bank' ? colors.primary : colors.textSecondary }]}>
            Question Bank ({questions.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'create' ? renderCreateContent() : renderBankContent()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabContainer: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { fontSize: 15, fontWeight: '600' },
  content: { flex: 1 },
  formContainer: { margin: 16, padding: 18, borderRadius: 12 },
  formTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  formField: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  typeButtons: { flexDirection: 'row', gap: 8 },
  typeButton: { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E0E0E0', alignItems: 'center' },
  typeButtonText: { fontSize: 13, fontWeight: '600' },
  rowFields: { flexDirection: 'row' },
  textInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 },
  textArea: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, textAlignVertical: 'top' },
  difficultyButtons: { flexDirection: 'row', gap: 8 },
  difficultyButton: { flex: 1, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: '#E0E0E0', alignItems: 'center' },
  difficultyButtonText: { fontSize: 12, fontWeight: '600' },
  optionsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  addOptionButton: { fontSize: 13, fontWeight: '600' },
  optionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  optionInput: { flex: 1, borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14 },
  correctButton: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E0E0E0' },
  correctButtonText: { fontSize: 14, fontWeight: 'bold' },
  removeButton: { fontSize: 16, fontWeight: 'bold', paddingHorizontal: 6 },
  saveButton: { paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  saveButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  questionsList: { padding: 16, paddingBottom: 40 },
  questionItem: { padding: 14, borderRadius: 12, marginBottom: 12, borderWidth: 1 },
  questionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  typeText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  difficultyBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  difficultyText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold' },
  marks: { fontSize: 12, fontWeight: '600', marginLeft: 'auto' },
  questionText: { fontSize: 15, lineHeight: 22, marginBottom: 10 },
  optionsContainer: { marginBottom: 10 },
  optionText: { fontSize: 13, marginBottom: 3 },
  questionFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subjectInfo: { fontSize: 12 },
  createdInfo: { fontSize: 12 },
});
