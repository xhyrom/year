import type { SceneProps } from '../recapScenes'

const number = new Intl.NumberFormat('en-GB')
const lengthLabels = ['1 word', '2–5', '6–20', '21–50', '51+']

export function HabitsScene({ stats }: SceneProps) {
  const { habits, messageCount } = stats
  const share = (count: number) => messageCount ? count / messageCount : 0
  const rows = [
    { label: 'Questions', note: 'messages with a question mark', count: habits.questionMessages },
    { label: 'Laughter', note: 'haha, lol, xd and friends', count: habits.laughMessages },
    { label: 'Caps lock', note: 'messages written in capitals', count: habits.capsMessages },
    { label: 'Links', note: 'messages with a link', count: habits.linkMessages },
    { label: 'GIFs', note: 'Tenor, Giphy or .gif links', count: habits.gifMessages },
  ]
  const maxBucket = Math.max(1, ...habits.lengthBuckets)
  const domains = habits.topDomains

  return (
    <div className="scene habits-scene" data-testid="scene-habits">
      <div className="scene-heading"><p className="scene-index">How you write</p><h2>Your habits on the line</h2><p>Counted from your own sent messages; nothing is read back to you.</p></div>
      <div className="habit-ledger">
        {rows.map((row) => <div className="habit-row" key={row.label}><div><strong>{row.label}</strong><small>{row.note}</small></div><i><b style={{ width: `${share(row.count) * 100}%` }} /></i><span>{number.format(row.count)}</span><small>{Math.round(share(row.count) * 100)}%</small></div>)}
        <p className="habit-mentions">{number.format(habits.mentionCount)} {habits.mentionCount === 1 ? 'mention' : 'mentions'} of people · {number.format(habits.everyoneMentions)} × @everyone or @here{habits.mostMentioned && <> · Most mentioned: {habits.mostMentioned.label} ({number.format(habits.mostMentioned.count)} {habits.mostMentioned.count === 1 ? 'mention' : 'mentions'})</>}</p>
      </div>
      <div className="habit-length">
        <h3>Message length</h3>
        <div className="length-chart" aria-label="Messages by length in words">{habits.lengthBuckets.map((count, index) => <div key={lengthLabels[index]}><span style={{ height: `${count / maxBucket * 100}%` }} title={`${lengthLabels[index]}: ${count}`} /><small>{lengthLabels[index]}</small></div>)}</div>
        <p className="habit-longest"><strong>{number.format(habits.longestMessageWords)}</strong> words in your longest message</p>
        {domains.length > 0 && <p className="habit-domains">Most linked: {domains.map((domain) => `${domain.domain} (${number.format(domain.count)})`).join(' · ')}</p>}
      </div>
    </div>
  )
}
