import type React from 'react'
import { useMemo } from 'react'
import AccordionSidebar, { SidebarSection } from './AccordionSection'
import type { CardRightSidebar } from './card-view'
import { FreelancerRightControls } from './FreelancerRightControls'

interface RightSidebarProps {
  data: CardRightSidebar
  projectId: string
  projectName?: string
  cardType?: string
  onSectionChange?: (section: number | null) => void
  onWidthChange?: (width: number) => void
  onCollapseChange?: (collapsed: boolean) => void
}

const formatDate = (iso?: string): string => (!iso ? '—' : (() => { try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return iso } })())
const formatDateTime = (iso?: string): string => (!iso ? '—' : (() => { try { return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch { return iso } })())
const formatTimeAgo = (iso?: string): string => {
  if (!iso) return 'never'
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  return hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`
}
const getMoodClass = (mood: string): string => (mood === 'good' ? 'is-good' : mood === 'tense' ? 'is-danger' : 'is-neutral')
const getMoodLabel = (mood: string): string => (mood === 'good' ? 'Good' : mood === 'tense' ? 'Tense' : 'Neutral')
const getUrgencyClass = (urgency: string): string => (urgency === 'high' ? 'is-danger' : urgency === 'low' ? 'is-neutral' : 'dash-sb-chip-accent')

export default function RightSidebar({
  data,
  projectId,
  projectName,
  cardType,
  onSectionChange,
  onWidthChange,
  onCollapseChange
}: RightSidebarProps): React.ReactElement {
  const sections = useMemo<SidebarSection[]>(() => [
    {
      number: 1,
      title: 'Needs Reply & Open Questions',
      hint: data.needsReplyOpenQuestions.needsReply
        ? `Needs reply (${data.needsReplyOpenQuestions.urgency} urgency), ${data.needsReplyOpenQuestions.openQuestions.length} open question${data.needsReplyOpenQuestions.openQuestions.length !== 1 ? 's' : ''}`
        : data.needsReplyOpenQuestions.openQuestions.length > 0
        ? `${data.needsReplyOpenQuestions.openQuestions.length} open question${data.needsReplyOpenQuestions.openQuestions.length !== 1 ? 's' : ''}`
        : 'No reply needed, no open questions',
      content: (
        <div className="dash-sb-stack-lg">
          {data.needsReplyOpenQuestions.needsReply ? (
            <div className="dash-sb-alert-bad">
              <span className={`dash-chip ${getUrgencyClass(data.needsReplyOpenQuestions.urgency)}`}>
                Needs my reply
              </span>
              <span className="dash-sb-muted">{data.needsReplyOpenQuestions.urgency} urgency</span>
            </div>
          ) : (
            <p className="dash-sb-alert-ok">✓ No reply needed from you</p>
          )}

          {data.needsReplyOpenQuestions.lastClientMessage && (
            <div className="dash-sb-divider dash-sb-stack-sm">
              <span className="dash-sb-sublabel">Last Client Message</span>
              <div className="dash-sb-card dash-sb-stack-sm">
                <p className="dash-sb-text">"{data.needsReplyOpenQuestions.lastClientMessage.quote}"</p>
                <div className="dash-sb-meta">
                  <span>from {data.needsReplyOpenQuestions.lastClientMessage.who}</span>
                  <span>{formatDateTime(data.needsReplyOpenQuestions.lastClientMessage.whenIso)}</span>
                </div>
              </div>
            </div>
          )}

          {data.needsReplyOpenQuestions.openQuestions.length > 0 ? (
            <div className="dash-sb-divider dash-sb-stack-sm">
              <span className="dash-sb-sublabel">Open Questions</span>
              <ul className="dash-sb-list dash-sb-stack-sm">
                {data.needsReplyOpenQuestions.openQuestions.map((q, i) => (
                  <li key={i} className="dash-sb-row-start">
                    <span className="dash-sb-glyph-warn">?</span>
                    <span className="dash-sb-flex1 dash-sb-text">{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="dash-sb-empty dash-sb-divider">No open questions</p>
          )}
        </div>
      ),
      isEmpty: !data.needsReplyOpenQuestions.needsReply && data.needsReplyOpenQuestions.openQuestions.length === 0
    },
    {
      number: 2,
      title: 'Blockers',
      hint: data.blockers.length > 0
        ? `${data.blockers.length} blocker${data.blockers.length !== 1 ? 's' : ''}`
        : 'No blockers',
      content: (
        <div className="dash-sb-stack-md">
          {data.blockers.length > 0 ? (
            <ul className="dash-sb-list dash-sb-stack-md">
              {data.blockers.map((b, i) => (
                <li key={i} className="dash-sb-card dash-sb-card-blocker dash-sb-stack-xs">
                  <p className="dash-sb-text">{b.what}</p>
                  <div className="dash-sb-meta">
                    {b.owner && <span>owner: {b.owner}</span>}
                    {b.sinceIso && <span>since {formatDate(b.sinceIso)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-sb-empty">No blockers — work can proceed</p>
          )}
        </div>
      ),
      isEmpty: data.blockers.length === 0
    },
    {
      number: 3,
      title: 'Risks',
      hint: data.risks.length > 0
        ? `${data.risks.length} risk${data.risks.length !== 1 ? 's' : ''}`
        : 'No risks identified',
      content: (
        <div className="dash-sb-stack-md">
          {data.risks.length > 0 ? (
            <ul className="dash-sb-list dash-sb-stack-sm">
              {data.risks.map((r, i) => (
                <li key={i} className="dash-sb-row-start">
                  <span className="dash-sb-glyph-bad">⚠</span>
                  <span className="dash-sb-flex1 dash-sb-text">{r}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-sb-empty">No risks identified in chat</p>
          )}
        </div>
      ),
      isEmpty: data.risks.length === 0
    },
    {
      number: 4,
      title: 'Next Steps',
      hint: data.nextSteps.length > 0
        ? `${data.nextSteps.length} step${data.nextSteps.length !== 1 ? 's' : ''}`
        : 'No next steps defined',
      content: (
        <div className="dash-sb-stack-md">
          {data.nextSteps.length > 0 ? (
            <ul className="dash-sb-list dash-sb-stack-sm">
              {data.nextSteps.map((step, i) => (
                <li key={i} className="dash-sb-row-start">
                  <span className="dash-sb-glyph-accent">→</span>
                  <span className="dash-sb-flex1 dash-sb-text">{step}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-sb-empty">No next steps — add one in the centre panel</p>
          )}
        </div>
      ),
      isEmpty: data.nextSteps.length === 0
    },
    {
      number: 5,
      title: 'Client Mood & Signals',
      hint: `Mood: ${getMoodLabel(data.moodSignals.mood)} — ${data.moodSignals.moodReason || 'no signal'}`,
      content: (
        <div className="dash-sb-stack-lg">
          <div className="dash-sb-card dash-sb-stack-sm">
            <span className={`dash-chip ${getMoodClass(data.moodSignals.mood)}`}>
              {getMoodLabel(data.moodSignals.mood)}
            </span>
            <p className="dash-sb-text">{data.moodSignals.moodReason || 'No mood signal detected'}</p>
          </div>
          {data.moodSignals.moodQuote && (
            <div className="dash-sb-divider dash-sb-stack-sm">
              <span className="dash-sb-sublabel">Client Quote</span>
              <blockquote className="dash-sb-quote">"{data.moodSignals.moodQuote}"</blockquote>
            </div>
          )}
        </div>
      ),
      isEmpty: false
    },
    {
      number: 6,
      title: 'Activity',
      hint: `24h: ${data.activity.messages24h}, 7d: ${data.activity.messages7d}, last client ${data.activity.lastClientMessage ? formatTimeAgo(data.activity.lastClientMessage.whenIso) : 'never'}, my reply ${data.activity.myLastReply ? formatTimeAgo(data.activity.myLastReply.whenIso) : 'never'}`,
      content: (
        <div className="dash-sb-stack-lg">
          <div className="dash-sb-stats-grid">
            <div className="dash-sb-stat-box">
              <span className="dash-sb-sublabel">Messages (24h)</span>
              <span className="dash-sb-stat-num">{data.activity.messages24h}</span>
            </div>
            <div className="dash-sb-stat-box">
              <span className="dash-sb-sublabel">Messages (7d)</span>
              <span className="dash-sb-stat-num">{data.activity.messages7d}</span>
            </div>
            <div className="dash-sb-stat-box">
              <span className="dash-sb-sublabel">Last Client Msg</span>
              <span className="dash-sb-stat-val">
                {data.activity.lastClientMessage ? formatTimeAgo(data.activity.lastClientMessage.whenIso) : 'never'}
              </span>
            </div>
            <div className="dash-sb-stat-box">
              <span className="dash-sb-sublabel">My Last Reply</span>
              <span className="dash-sb-stat-val">
                {data.activity.myLastReply ? formatTimeAgo(data.activity.myLastReply.whenIso) : 'never'}
              </span>
            </div>
          </div>

          {data.activity.lastClientMessage && (
            <div className="dash-sb-divider dash-sb-stack-sm">
              <span className="dash-sb-sublabel">Last Client Message</span>
              <div className="dash-sb-card dash-sb-stack-sm">
                <p className="dash-sb-text">"{data.activity.lastClientMessage.quote}"</p>
                <div className="dash-sb-meta">
                  <span>from {data.activity.lastClientMessage.who}</span>
                  <span>{formatDateTime(data.activity.lastClientMessage.whenIso)}</span>
                </div>
              </div>
            </div>
          )}

          {data.activity.myLastReply && (
            <div className="dash-sb-divider dash-sb-stack-sm">
              <span className="dash-sb-sublabel">My Last Reply</span>
              <div className="dash-sb-card dash-sb-stack-sm">
                <p className="dash-sb-text">"{data.activity.myLastReply.quote}"</p>
                <div className="dash-sb-meta">
                  <span>from {data.activity.myLastReply.who}</span>
                  <span>{formatDateTime(data.activity.myLastReply.whenIso)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      ),
      isEmpty: false
    },
    {
      number: 7,
      title: 'History',
      hint: data.history.length > 0
        ? `${data.history.length} status change${data.history.length !== 1 ? 's' : ''}`
        : 'No status history yet',
      content: (
        <div className="dash-sb-stack-md">
          {data.history.length > 0 ? (
            <ul className="dash-sb-list dash-sb-stack-md">
              {data.history.map((h, i) => (
                <li key={i} className="dash-sb-card dash-sb-stack-xs">
                  <div className="dash-sb-meta">
                    <span>{h.from}</span>
                    <span className="dash-sb-glyph-accent">→</span>
                    <span className="dash-sb-text">{h.to}</span>
                  </div>
                  <div className="dash-sb-meta">
                    <span>{formatDateTime(h.dateIso)}</span>
                    <span>+{h.msgCount} msgs</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-sb-empty">No status changes recorded yet — history builds as insights refresh</p>
          )}
        </div>
      ),
      isEmpty: data.history.length === 0
    }
  ], [data])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <FreelancerRightControls projectId={projectId} projectName={projectName} cardType={cardType} />
      <AccordionSidebar
        sections={sections}
        sidebarId="right"
        projectId={projectId}
        onSectionChange={onSectionChange}
        onWidthChange={onWidthChange}
        onCollapseChange={onCollapseChange}
      />
    </div>
  )
}
