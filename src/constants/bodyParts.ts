export const BODY_PARTS = ['胸', '背', '肩', '腿', '手臂', '核心', '臀'] as const

export type BodyPart = (typeof BODY_PARTS)[number]

export const MUSCLE_GROUPS = [
  '胸大肌', '胸小肌',
  '背阔肌', '斜方肌', '菱形肌', '竖脊肌',
  '三角肌前束', '三角肌中束', '三角肌后束',
  '肱二头肌', '肱三头肌', '肱桡肌',
  '股四头肌', '腘绳肌', '腓肠肌', '比目鱼肌',
  '臀大肌', '臀中肌', '臀小肌',
  '腹直肌', '腹斜肌', '核心深层肌群',
  '前锯肌', '冈下肌', '旋转袖肌群',
] as const

// Muscle groups categorized by body part
export const MUSCLE_BY_BODY_PART: Record<string, string[]> = {
  '胸': ['胸大肌', '胸小肌', '前锯肌'],
  '背': ['背阔肌', '斜方肌', '菱形肌', '竖脊肌'],
  '肩': ['三角肌前束', '三角肌中束', '三角肌后束', '冈下肌', '旋转袖肌群'],
  '腿': ['股四头肌', '腘绳肌', '腓肠肌', '比目鱼肌'],
  '手臂': ['肱二头肌', '肱三头肌', '肱桡肌'],
  '核心': ['腹直肌', '腹斜肌', '核心深层肌群'],
  '臀': ['臀大肌', '臀中肌', '臀小肌'],
}

// Simple keyword-based muscle recommendation from exercise name
export function recommendMuscles(name: string, bodyParts: string[]): string[] {
  const recommended: Set<string> = new Set()

  // Add all muscles from selected body parts
  for (const bp of bodyParts) {
    const muscles = MUSCLE_BY_BODY_PART[bp]
    if (muscles) muscles.forEach(m => recommended.add(m))
  }

  // Keyword-based additions
  const n = name.toLowerCase()
  const keywords: Record<string, string[]> = {
    '飞鸟': ['胸大肌', '三角肌前束'],
    '卧推': ['胸大肌', '胸小肌', '肱三头肌', '三角肌前束'],
    '俯卧撑': ['胸大肌', '肱三头肌', '三角肌前束'],
    '划船': ['背阔肌', '菱形肌', '肱二头肌'],
    '引体': ['背阔肌', '肱二头肌', '菱形肌'],
    '硬拉': ['竖脊肌', '臀大肌', '腘绳肌', '斜方肌'],
    '深蹲': ['股四头肌', '臀大肌', '腘绳肌'],
    '腿举': ['股四头肌', '臀大肌'],
    '弯举': ['肱二头肌', '肱桡肌'],
    '臂屈伸': ['肱三头肌'],
    '推举': ['三角肌前束', '三角肌中束', '肱三头肌'],
    '侧平举': ['三角肌中束'],
    '面拉': ['三角肌后束', '旋转袖肌群'],
    '卷腹': ['腹直肌'],
    '平板支撑': ['核心深层肌群', '腹直肌'],
    '臀桥': ['臀大肌', '臀中肌', '腘绳肌'],
    '提踵': ['腓肠肌', '比目鱼肌'],
    '耸肩': ['斜方肌'],
  }
  for (const [kw, muscles] of Object.entries(keywords)) {
    if (n.includes(kw)) muscles.forEach(m => recommended.add(m))
  }

  return Array.from(recommended)
}

export const BODY_PART_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  '胸': { bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.3)', text: '#FCA5A5' },
  '背': { bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.3)', text: '#93C5FD' },
  '肩': { bg: 'rgba(168,85,247,0.12)', border: 'rgba(168,85,247,0.3)', text: '#D8B4FE' },
  '腿': { bg: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.3)', text: '#86EFAC' },
  '手臂': { bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.3)', text: '#FED7AA' },
  '核心': { bg: 'rgba(234,179,8,0.12)', border: 'rgba(234,179,8,0.3)', text: '#FDE68A' },
  '臀': { bg: 'rgba(236,72,153,0.12)', border: 'rgba(236,72,153,0.3)', text: '#FBCFE8' },
}
