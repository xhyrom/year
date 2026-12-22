import { formatCount } from '../../../domain/format'
import type { RankedEmoji } from '../../../domain/rewind'
import { RankedTable } from '../../retro/RankedTable'
import { SectionHead } from '../../retro/SectionHead'
import { number } from '../charts/chartUtils'
import { shareOfTop } from './rankedShare'
import type { SectionProps } from './sectionProps'

const perMessage = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function EmojiColumn({ caption, items, total, empty }: { caption: string; items: RankedEmoji[]; total: string; empty: string }) {
  if (!items.length) return <p className="report-quiet">{empty}</p>
  return (
    <div className="emoji-column">
      <RankedTable caption={caption} columns={['Emoji', 'Times']} expandable
        rows={items.map(({ label, count }) => ({ label, value: number.format(count), share: shareOfTop(count, items) }))} />
      <p>{total}</p>
    </div>
  )
}

export function EmojiSection({ section, stats }: SectionProps) {
  const reactions = stats.activity?.reactions ?? null
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={reactions ? 'typed by you, and added to messages' : 'typed in your own messages'} />
      <div className="report-grid report-grid-even">
        <EmojiColumn caption="In your messages" items={stats.topEmojis} empty="No emoji in your messages this year."
          total={`${number.format(stats.emojiCount)} emoji overall · ${perMessage.format(stats.emojiPerMessage)} per message`} />
        {reactions && <EmojiColumn caption="Reactions you added" items={reactions.top} empty="No reactions added this year."
          total={`${formatCount(reactions.count, 'reaction')} overall`} />}
      </div>
    </>
  )
}
