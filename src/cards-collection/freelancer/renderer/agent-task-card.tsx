import React from 'react'
import { suiteAccent, suiteIcon, suiteShortName } from '../../../shared/suites'
import type { A2ATaskEvent, A2AResultEvent } from '../../../renderer/src/lib/a2a-bus'

interface A2ADispatchCardProps {
  task: A2ATaskEvent
}

export const A2ADispatchCard: React.FC<A2ADispatchCardProps> = ({ task }) => {
  const platColor =
    suiteAccent(task.toAgent)
  const platIcon =
    suiteIcon(task.toAgent)
  const agentTitle = `${suiteShortName(task.toAgent)} Agent`

  return (
    <div
      style={{
        marginTop: 8,
        marginBottom: 8,
        padding: '10px 14px',
        borderRadius: 8,
        background: 'var(--surface-2)',
        border: `1px solid ${platColor}44`,
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>📤</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: platColor, textTransform: 'uppercase' }}>
            A2A Delegation · Sent to {agentTitle}
          </span>
        </div>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: 4,
            background: `${platColor}22`,
            color: platColor,
            border: `1px solid ${platColor}55`
          }}
        >
          {platIcon} {task.toAgent.toUpperCase()}
        </span>
      </div>

      <div style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.4 }}>
        <span style={{ color: 'var(--text-muted)' }}>Target:</span>{' '}
        <strong style={{ color: 'var(--info)' }}>#{task.channel || 'general'}</strong> ·{' '}
        <span style={{ color: 'var(--text-muted)' }}>Command:</span>{' '}
        <code style={{ background: 'var(--surface-2)', padding: '1px 5px', borderRadius: 4, color: 'var(--warning)' }}>
          /{task.command}
        </code>
      </div>

      {task.text ? (
        <div
          style={{
            fontSize: 11.5,
            color: 'var(--text-secondary)',
            background: 'var(--surface-2)',
            padding: '6px 10px',
            borderRadius: 6,
            borderLeft: `3px solid ${platColor}`,
            fontStyle: 'italic'
          }}
        >
          "{task.text}"
        </div>
      ) : null}

      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
        Awaiting autonomous execution by {agentTitle}…
      </div>
    </div>
  )
}

interface A2AReceivedTaskCardProps {
  task: A2ATaskEvent
}

export const A2AReceivedTaskCard: React.FC<A2AReceivedTaskCardProps> = ({ task }) => {
  return (
    <div
      style={{
        marginTop: 8,
        marginBottom: 8,
        padding: '10px 14px',
        borderRadius: 8,
        background: 'var(--surface-2)',
        border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>📥</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-text)', textTransform: 'uppercase' }}>
            Task from Parent Xomni Supervisor
          </span>
        </div>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: 4,
            background: 'var(--accent-soft)',
            color: 'var(--accent-text)',
            border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)'
          }}
        >
          CREWAI MASTER
        </span>
      </div>

      <div style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.4 }}>
        <span style={{ color: 'var(--text-muted)' }}>Channel:</span>{' '}
        <strong style={{ color: 'var(--info)' }}>#{task.channel || 'general'}</strong> ·{' '}
        <span style={{ color: 'var(--text-muted)' }}>Task:</span>{' '}
        <code style={{ background: 'var(--surface-2)', padding: '1px 5px', borderRadius: 4, color: 'var(--warning)' }}>
          /{task.command}
        </code>
      </div>

      {task.text ? (
        <div
          style={{
            fontSize: 11.5,
            color: 'var(--text-secondary)',
            background: 'var(--surface-2)',
            padding: '6px 10px',
            borderRadius: 6,
            borderLeft: '3px solid var(--accent)',
            fontStyle: 'italic'
          }}
        >
          "{task.text}"
        </div>
      ) : null}

      <div style={{ fontSize: 10, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
        <span>⚡</span> Executing task and reporting result to Xomni…
      </div>
    </div>
  )
}

interface A2AResultCardProps {
  result: A2AResultEvent
}

export const A2AResultCard: React.FC<A2AResultCardProps> = ({ result }) => {
  const isOk = result.ok
  const platColor =
    suiteAccent(result.fromAgent)
  const agentTitle = `${suiteShortName(result.fromAgent)} Agent`

  return (
    <div
      style={{
        marginTop: 8,
        marginBottom: 8,
        padding: '10px 14px',
        borderRadius: 8,
        background: isOk ? 'color-mix(in srgb, var(--success) 16%, transparent)' : 'color-mix(in srgb, var(--danger) 16%, transparent)',
        border: isOk ? '1px solid color-mix(in srgb, var(--success) 35%, transparent)' : '1px solid color-mix(in srgb, var(--danger) 35%, transparent)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>{isOk ? '✅' : '⚠️'}</span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: isOk ? 'var(--success)' : 'var(--danger)',
              textTransform: 'uppercase'
            }}
          >
            A2A Result · {agentTitle}
          </span>
        </div>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: 4,
            background: `${platColor}22`,
            color: platColor,
            border: `1px solid ${platColor}55`
          }}
        >
          {isOk ? 'COMPLETED' : 'FAILED'}
        </span>
      </div>

      <div style={{ fontSize: 12, color: isOk ? 'var(--text)' : 'var(--danger)' }}>
        {result.summary}
      </div>

      {result.detail ? (
        <div
          style={{
            fontSize: 11,
            color: 'var(--text-secondary)',
            background: 'var(--surface-2)',
            padding: '6px 10px',
            borderRadius: 6,
            borderLeft: `3px solid ${platColor}`
          }}
        >
          {result.detail}
        </div>
      ) : null}

      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
        Finished at {new Date(result.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </div>
    </div>
  )
}
