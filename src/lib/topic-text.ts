// The words a topic's pages say about it: the facts line under its heading, and
// its name inside a sentence. Shared by the topic pages, the visitors guide's
// page and the lesson pages.
import { loadLessonForArticle, type NavCategory, type PlannedArticle } from './content';
import { t } from './i18n';

/**
 * One line of facts a picker needs: how many lessons are readable, how long
 * they take together, how many are still being written.
 */
export function topicFacts(articles: PlannedArticle[]): string[] {
  const lessons = articles.flatMap((a) => (a.published ? (loadLessonForArticle(a) ?? []) : []));
  const soon = articles.length - lessons.length;
  return [
    t('list.lessonCount', { count: lessons.length }),
    lessons.length > 0
      ? t('list.totalMinutes', { n: lessons.reduce((n, l) => n + l.length_min, 0) })
      : '',
    soon > 0 ? t('list.comingSoonCount', { count: soon }) : '',
  ].filter(Boolean);
}

/**
 * The topic's name as it reads inside a sentence ("All lessons in …"). Every
 * title does as it is but the guide's, "For visitors to India".
 */
export function topicInSentence(c: NavCategory): string {
  return c.group === 'visitors' ? t('visitors.inSentence') : c.title;
}
