const STORAGE_KEY = "preepx_company_solved";
const BOOKMARK_KEY = "preepx_company_bookmarks";

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

export function getSolvedIds(slug) {
  const map = readStorage(STORAGE_KEY);
  return Array.isArray(map[slug]) ? map[slug].map(String) : [];
}

export function isQuestionSolved(slug, questionId) {
  return getSolvedIds(slug).includes(String(questionId));
}

export function markQuestionSolved(slug, questionId) {
  const map = readStorage(STORAGE_KEY);
  const current = new Set((map[slug] || []).map(String));
  current.add(String(questionId));
  map[slug] = [...current];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  return map[slug];
}

export function markQuestionsSolvedBatch(slug, questionIds = []) {
  const map = readStorage(STORAGE_KEY);
  const current = new Set((map[slug] || []).map(String));
  questionIds.forEach((id) => {
    if (id != null) current.add(String(id));
  });
  map[slug] = [...current];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  return map[slug];
}

export function getBookmarkedIds(slug) {
  const map = readStorage(BOOKMARK_KEY);
  return Array.isArray(map[slug]) ? map[slug].map(String) : [];
}

export function toggleBookmarkQuestion(slug, questionId) {
  const map = readStorage(BOOKMARK_KEY);
  const current = new Set((map[slug] || []).map(String));
  const id = String(questionId);
  if (current.has(id)) {
    current.delete(id);
  } else {
    current.add(id);
  }
  map[slug] = [...current];
  localStorage.setItem(BOOKMARK_KEY, JSON.stringify(map));
  return map[slug];
}

export function computeBankStats(questions = [], solvedIds = []) {
  if (!Array.isArray(questions)) questions = [];
  const solvedSet = new Set(solvedIds.map(String));
  const byDiff = { Easy: 0, Medium: 0, Hard: 0 };
  const byType = { coding: 0, mcq: 0, theory: 0 };
  const solvedByType = { coding: 0, mcq: 0, theory: 0 };
  let solved = 0;

  for (const q of questions) {
    if (!q) continue;
    const diff = q.difficulty || "Easy";
    if (byDiff[diff] != null) byDiff[diff] += 1;
    if (byType[q.type] != null) byType[q.type] += 1;
    const qId = q.id || q._id;
    if (solvedSet.has(String(qId))) {
      solved += 1;
      if (solvedByType[q.type] != null) solvedByType[q.type] += 1;
    }
  }

  const total = questions.length;
  const progress = total ? Math.round((solved / total) * 100) : 0;
  return { total, solved, progress, byDiff, byType, solvedByType };
}
