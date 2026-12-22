import { useId } from 'react'
import { formatPercent } from '../../../domain/format'
import type { ConversationSplit } from '../../../domain/rewind'

/** One strip divided between servers, direct messages and group chats; nothing for a split without any share. */
export function KindSplit({ label, split }: { label: string; split: ConversationSplit | null }) {
  const labelId = useId()
  if (!split || split.servers + split.dms + split.groups <= 0) return null
  const parts = [
    { key: 'servers', name: 'servers', share: split.servers },
    { key: 'dms', name: 'direct messages', share: split.dms },
    { key: 'groups', name: 'group chats', share: split.groups },
  ]
  return (
    <div className="kind-split" role="group" aria-labelledby={labelId}>
      <h3 id={labelId}>{label}</h3>
      <div className="kind-split-bar" aria-hidden="true">
        {parts.filter(({ share }) => share > 0).map(({ key, share }) => <i key={key} className={`kind-${key}`} style={{ flexGrow: share }} />)}
      </div>
      <p className="tabular-nums">
        {parts.map(({ key, name, share }) => <span key={key}><i className={`kind-${key}`} aria-hidden="true" />{formatPercent(share)} {name}</span>)}
      </p>
    </div>
  )
}
