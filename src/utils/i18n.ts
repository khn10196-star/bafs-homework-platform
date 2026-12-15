import { AppLang, Assignment, SubjectCategory } from '../types';

export const LANG_STORAGE_KEY = 'bafs_hw_ui_lang_v1';

export function getInitialLang(): AppLang {
  try {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (param === 'en' || param === 'zh') return param;
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // Ignore storage/URL errors
  }
  return 'zh';
}

export function saveLang(lang: AppLang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export const ANIMAL_ALIASES = [
  { emoji: '🐻', zh: '熊熊', en: 'Bear' },
  { emoji: '🐶', zh: '狗狗', en: 'Puppy' },
  { emoji: '🦈', zh: '鯊鯊', en: 'Shark' },
  { emoji: '🐱', zh: '貓貓', en: 'Kitty' },
  { emoji: '🐰', zh: '兔兔', en: 'Bunny' },
  { emoji: '🦊', zh: '狐狐', en: 'Fox' },
  { emoji: '🐯', zh: '虎虎', en: 'Tiger' },
  { emoji: '🦁', zh: '獅獅', en: 'Lion' },
  { emoji: '🦆', zh: '鴨鴨', en: 'Duck' },
  { emoji: '🐸', zh: '蛙蛙', en: 'Frog' },
  { emoji: '🐢', zh: '龜龜', en: 'Turtle' },
  { emoji: '🐳', zh: '鯨鯨', en: 'Whale' },
  { emoji: '🐬', zh: '豚豚', en: 'Dolphin' },
  { emoji: '🦌', zh: '鹿鹿', en: 'Deer' },
  { emoji: '🐑', zh: '羊羊', en: 'Sheep' },
  { emoji: '🐺', zh: '狼狼', en: 'Wolf' },
  { emoji: '🐘', zh: '象象', en: 'Elephant' },
  { emoji: '🐝', zh: '蜂蜂', en: 'Bee' },
  { emoji: '🦅', zh: '鷹鷹', en: 'Eagle' },
  { emoji: '🐲', zh: '龍龍', en: 'Dragon' },
] as const;

export function formatStudentAlias(storedAlias: string, lang: AppLang): string {
  const match = ANIMAL_ALIASES.find(
    (a) => a.zh === storedAlias || a.en === storedAlias
  );
  if (!match) return storedAlias;
  return lang === 'en' ? match.en : match.zh;
}

export function getAssignmentTitle(asg: Assignment, lang: AppLang): string {
  return lang === 'en' && asg.titleEn ? asg.titleEn : asg.title;
}

export function getAssignmentSummary(asg: Assignment, lang: AppLang): string {
  return lang === 'en' && asg.questionSummaryEn
    ? asg.questionSummaryEn
    : asg.questionSummary;
}

export function getCategoryLabel(category: SubjectCategory, lang: AppLang): string {
  if (category === 'accounting') {
    return lang === 'en' ? 'Accounting' : '基本會計';
  }
  if (category === 'management') {
    return lang === 'en' ? 'Business Management' : '商業管理短答';
  }
  return lang === 'en' ? 'Mixed' : '綜合練習';
}
