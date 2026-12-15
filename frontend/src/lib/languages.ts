import type { Language } from '../types';

export interface LanguageMeta {
  id: Language;
  label: string;
  ext: string;
  monaco: string;
  color: string;
  testFramework: string;
  docFormat: string;
}

export const LANGUAGES: LanguageMeta[] = [
  { id: 'python', label: 'Python', ext: 'py', monaco: 'python', color: '#4B8BBE', testFramework: 'pytest', docFormat: 'Google docstrings' },
  { id: 'javascript', label: 'JavaScript', ext: 'js', monaco: 'javascript', color: '#E8C547', testFramework: 'Jest', docFormat: 'JSDoc' },
  { id: 'typescript', label: 'TypeScript', ext: 'ts', monaco: 'typescript', color: '#3D7BC7', testFramework: 'Vitest', docFormat: 'TSDoc' },
  { id: 'go', label: 'Go', ext: 'go', monaco: 'go', color: '#3FB6D3', testFramework: 'testing', docFormat: 'GoDoc' },
  { id: 'java', label: 'Java', ext: 'java', monaco: 'java', color: '#C7772F', testFramework: 'JUnit 5', docFormat: 'Javadoc' },
  { id: 'rust', label: 'Rust', ext: 'rs', monaco: 'rust', color: '#D3896B', testFramework: 'cargo test', docFormat: '/// doc comments' },
  { id: 'cpp', label: 'C++', ext: 'cpp', monaco: 'cpp', color: '#D2557B', testFramework: 'GoogleTest', docFormat: 'Doxygen' },
];

export function getLangMeta(language: Language): LanguageMeta {
  return LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0];
}

export function testFileName(title: string, language: Language): string {
  const base = title.replace(/\.[a-z0-9]+$/i, '');
  const ext = getLangMeta(language).ext;
  switch (language) {
    case 'python': return `test_${base}.py`;
    case 'go': return `${base}_test.go`;
    case 'java': return `${base.charAt(0).toUpperCase()}${base.slice(1)}Test.java`;
    case 'rust': return `${base}_tests.rs`;
    case 'cpp': return `${base}_test.cpp`;
    default: return `${base}.test.${ext}`;
  }
}

export const STARTER_CODE = `def find_duplicates(items):
    seen = []
    dupes = []
    for i in range(len(items)):
        if items[i] in seen:
            dupes.append(items[i])
        seen.append(items[i])
    return dupes


def average(values):
    return sum(values) / len(values)
`;
