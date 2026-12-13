import { TONE_LESSON_BY_ID } from '../data/toneLessons'
import type { AnyLesson } from '../progress'
import { Letter, ThaiText } from './common'
import { VowelFormText } from './VowelCard'

/** The letters / vowel forms a lesson teaches, drawn the usual way. */
export function LessonItems({ lesson, size = '1.7rem' }: { lesson: AnyLesson; size?: string }) {
  if (lesson.family === 'syllable' || lesson.family === 'tone') {
    const words = lesson.family === 'tone' ? TONE_LESSON_BY_ID.get(lesson.id)!.preview : lesson.id === 'ld-2' ? 'ปลา · สัตว์ · ทราย · อยู่' : 'ตา · จะ · ปาก · กิน'
    // Whole words are wider than single letters, so they are drawn a little smaller.
    return (
      <span style={{ fontSize: '1.15rem' }}>
        <ThaiText text={words} />
      </span>
    )
  }
  return (
    <span className="row" style={{ flexWrap: 'wrap', gap: lesson.family === 'vowel' ? '0 14px' : '0 4px', fontSize: size }}>
      {lesson.items.map((item) => (lesson.family === 'consonant' ? <Letter key={item} char={item} /> : <VowelFormText key={item} id={item} />))}
    </span>
  )
}
